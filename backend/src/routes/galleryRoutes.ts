import { Router } from 'express';
import multer from 'multer';
import { getEventAlbum, addPhotoToAlbum, publishAlbum, requireGalleryManager, setAlbumDriveLink } from '../controllers/galleryController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';

const router = Router();

const photoUpload = multer({ limits: { fileSize: 10 * 1024 * 1024, files: 5, fields: 2 } }).array('photo', 5);
const manageGallery = [authenticate, authorize('organizer', 'admin'), requireGalleryManager];

router.get('/event/:eventId', optionalAuth, getEventAlbum);
router.post(
  '/event/:eventId/photos',
  ...manageGallery,
  (req, res, next) => photoUpload(req, res, (error) => {
    if (!error) return next();
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'Each photo must be 10 MB or smaller.' : 'Upload up to five photos at a time.';
    res.status(400).json({ success: false, message });
  }),
  addPhotoToAlbum
);
router.put('/event/:eventId/drive-link', ...manageGallery, setAlbumDriveLink);
router.post('/event/:eventId/publish', ...manageGallery, publishAlbum);

export default router;
