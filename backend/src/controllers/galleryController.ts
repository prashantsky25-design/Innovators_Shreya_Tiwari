import { NextFunction, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { isValidObjectId } from 'mongoose';
import { PhotoAlbum } from '../models/PhotoAlbum.js';
import { Event, IEvent } from '../models/Event.js';
import { Attendance } from '../models/Attendance.js';
import { Notification } from '../models/Notification.js';
import { AuthRequest } from '../middleware/auth.js';
import { enqueueJob } from '../config/queue.js';
import { config } from '../config/env.js';

const canManage = (req: AuthRequest, event: IEvent) =>
  req.user?.role === 'admin' || Boolean(req.user && event.organizerId.equals(req.user._id));

export async function requireGalleryManager(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const event = isValidObjectId(req.params.eventId) ? await Event.findById(req.params.eventId) : null;
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (!canManage(req, event)) return res.status(403).json({ success: false, message: 'Forbidden.' });
    res.locals.galleryEvent = event;
    next();
  } catch (error) {
    next(error);
  }
}

export const getEventAlbum = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { eventId } = req.params;
    const event = isValidObjectId(eventId) ? await Event.findById(eventId).select('organizerId') : null;
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

    const album = await PhotoAlbum.findOne(canManage(req, event) ? { eventId } : { eventId, isPublished: true })
      .populate('eventId', 'title slug startDate venueName');
    res.set('Cache-Control', 'private, no-store');
    res.json({ success: true, album: album ?? { eventId, photos: [], isPublished: false } });
  } catch (error) {
    next(error);
  }
};

function httpUrl(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) return;
  try {
    const url = new URL(value.trim());
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url;
  } catch {
    return;
  }
}

const albumDefaults = (event: IEvent) => ({
  organizerId: event.organizerId,
  title: `${event.title} — Official Gallery`,
});

export const setAlbumDriveLink = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const event: IEvent = res.locals.galleryEvent;
    const value = req.body?.url;
    if (value === '') {
      const album = await PhotoAlbum.findOneAndUpdate({ eventId: event._id }, { $unset: { driveUrl: 1 } }, { new: true });
      return res.json({ success: true, album: album ?? { eventId: event._id, photos: [], isPublished: false } });
    }
    const url = httpUrl(value);
    const drivePath = /^\/(?:drive\/(?:u\/\d+\/)?folders|file\/d)\/[\w-]+(?:\/view|\/preview)?\/?$/;
    if (!url || url.origin !== 'https://drive.google.com' ||
        !(drivePath.test(url.pathname) || (url.pathname === '/open' && /^[\w-]+$/.test(url.searchParams.get('id') ?? '')))) {
      return res.status(400).json({ success: false, message: 'Enter a Google Drive share link for a folder or file.' });
    }
    const album = await PhotoAlbum.findOneAndUpdate({ eventId: event._id }, {
      $setOnInsert: albumDefaults(event),
      $set: { driveUrl: url.href },
    }, { upsert: true, new: true });
    res.json({ success: true, album });
  } catch (error) {
    next(error);
  }
};

function photoExtension(data: Buffer) {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return '.jpg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  return undefined;
}

export const addPhotoToAlbum = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const written: string[] = [];
  try {
    const event: IEvent = res.locals.galleryEvent;
    const caption = req.body?.caption ?? '';
    if (typeof caption !== 'string' || caption.length > 500) {
      return res.status(400).json({ success: false, message: 'Keep the caption to 500 characters or fewer.' });
    }
    const images = ((req.files ?? []) as Express.Multer.File[]).map(({ buffer }) => ({ buffer, extension: photoExtension(buffer) }));
    if (images.some(({ extension }) => !extension)) {
      return res.status(400).json({ success: false, message: 'Upload JPG, PNG or WebP photos.' });
    }
    const url = httpUrl(req.body?.url);
    if (!images.length && !url) {
      return res.status(400).json({ success: false, message: 'Choose a photo file or enter a valid photo URL.' });
    }

    const urls = [];
    const photoDirectory = path.join(config.uploadDir, 'photos');
    if (images.length) await mkdir(photoDirectory, { recursive: true });
    for (const { buffer, extension } of images) {
      const filename = `${randomUUID()}${extension}`;
      const destination = path.join(photoDirectory, filename);
      written.push(destination);
      await writeFile(destination, buffer, { flag: 'wx' });
      urls.push(`/uploads/photos/${filename}`);
    }
    if (!urls.length && url) urls.push(url.href);
    const photos = urls.map((url) => ({ url, caption: caption.trim(), uploadedAt: new Date(), uploadedBy: req.user!._id }));
    const album = await PhotoAlbum.findOneAndUpdate({ eventId: event._id }, {
      $setOnInsert: albumDefaults(event),
      $push: { photos: { $each: photos } },
    }, { upsert: true, new: true });
    res.status(201).json({ success: true, message: 'Photos added to album', album });
  } catch (error) {
    await Promise.allSettled(written.map((file) => unlink(file)));
    next(error);
  }
};

export const publishAlbum = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const event: IEvent = res.locals.galleryEvent;
    const eventId = event._id;
    const album = await PhotoAlbum.findOneAndUpdate({
      eventId, $or: [{ 'photos.0': { $exists: true } }, { driveUrl: { $exists: true, $ne: '' } }],
    }, { $set: { isPublished: true, publishedAt: new Date() } }, { new: true });
    if (!album) {
      res.status(400).json({ success: false, message: 'Add photos or a Drive link before publishing.' });
      return;
    }

    // Notify all verified attendees that photographs are published on the website
    const attendances = await Attendance.find({ eventId }).populate('userId', 'email name');
    for (const att of attendances) {
      const user = att.userId as any;
      if (user?._id) {
        await Notification.create({
          userId: user._id,
          title: '📸 New Event Photos Published!',
          message: `Official photos for "${event.title}" are now available in your event portfolio gallery.`,
          type: 'gallery',
          link: `/events/${event.slug}/gallery`,
        });

        if (user.email) {
          await enqueueJob('SEND_GALLERY_NOTIFICATION', {
            type: 'SEND_GALLERY_NOTIFICATION',
            data: {
              to: user.email,
              subject: `Photos Published: ${event.title}`,
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
                  <h2>Official Photos Published</h2>
                  <p>Hi ${user.name},</p>
                  <p>The event organizer has published official photos for <strong>${event.title}</strong>.</p>
                  <p>Access the high-resolution photo gallery directly on EventSphere:</p>
                  <p><a href="${config.frontendUrl}/events/${event.slug}/gallery" style="background: #4f46e5; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none;">View Gallery on EventSphere</a></p>
                </div>
              `,
            },
          });
        }
      }
    }

    res.json({ success: true, message: 'Photo album published! Attendees notified.', album });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};
