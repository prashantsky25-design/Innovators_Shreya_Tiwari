import { useEffect, useState, type FormEvent } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api.js';
import type { PhotoAlbumItem } from '../../types/index.js';

export function GalleryManagerPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const [album, setAlbum] = useState<PhotoAlbumItem>();
  const [driveInput, setDriveInput] = useState('');
  const [source, setSource] = useState<'files' | 'url'>('files');
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    setAlbum(undefined);
    setError('');
    setStatus('');
    api.getGallery(eventId).then(({ album }) => {
      if (active) {
        setAlbum(album);
        setDriveInput(album.driveUrl ?? '');
      }
    }).catch((error: Error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [eventId]);

  async function update(action: () => Promise<{ album: PhotoAlbumItem }>, message: string) {
    setPending(true);
    setError('');
    setStatus('');
    try {
      const result = await action();
      setAlbum(result.album);
      setStatus(message);
      return result.album;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not update the gallery.');
    } finally {
      setPending(false);
    }
  }

  async function addPhotos(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eventId) return;
    const form = event.currentTarget;
    const result = await update(() => api.uploadGalleryPhoto(eventId, new FormData(form)), 'Photos added to the gallery.');
    if (result) form.reset();
  }

  async function saveDriveLink(url: string) {
    if (!eventId) return;
    const result = await update(() => api.saveGalleryDriveLink(eventId, url), url ? 'Google Drive link saved.' : 'Google Drive link removed.');
    if (result) setDriveInput(result.driveUrl ?? '');
  }

  return (
    <div className="civic-container civic-workspace">
      <Link to="/organizer/dashboard" className="civic-text-link">
        <ArrowLeft size={16} aria-hidden="true" /> Back to Dashboard
      </Link>
      <div className="page-heading">
        <div>
          <h1>Event photos</h1>
          <p>Build the gallery, then publish it and notify verified attendees.</p>
        </div>
        {album && eventId && (
          <button type="button" className="civic-button civic-button-primary"
            disabled={pending || (!album.photos.length && !album.driveUrl)}
            onClick={() => void update(() => api.publishAlbum(eventId), 'Gallery published. Verified attendees were notified.')}>
            {album.isPublished ? 'Republish and notify attendees' : 'Publish gallery to attendees'}
          </button>
        )}
      </div>
      {error && <p className="civic-status" role="alert">{error}</p>}
      {status && <p className="civic-status" role="status">{status}</p>}
      {!album && !error && <p role="status">Loading gallery…</p>}
      {album && <>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={addPhotos} className="civic-submission civic-form">
            <h2>Add photos</h2>
            <fieldset className="civic-form" disabled={pending}>
              <legend className="sr-only">Photo source</legend>
              <div className="civic-actions" role="group" aria-label="Photo source">
                <button type="button" className={`civic-button ${source === 'files' ? 'civic-button-primary' : ''}`}
                  aria-pressed={source === 'files'} onClick={() => setSource('files')}>Upload files</button>
                <button type="button" className={`civic-button ${source === 'url' ? 'civic-button-primary' : ''}`}
                  aria-pressed={source === 'url'} onClick={() => setSource('url')}>Use image URL</button>
              </div>
              {source === 'files' ? (
                <label className="civic-field"><span>Photo files</span>
                  <input key="files" name="photo" type="file" accept="image/jpeg,image/png,image/webp" multiple required />
                  <small>Choose up to five JPG, PNG or WebP files, up to 10 MB each.</small>
                </label>
              ) : (
                <label className="civic-field"><span>Photo image URL</span>
                  <input key="url" name="url" type="url" placeholder="https://example.com/photo.jpg" required />
                </label>
              )}
              <label className="civic-field"><span>{source === 'files' ? 'Caption for this batch' : 'Photo caption'} (optional)</span>
                <input name="caption" maxLength={500} />
              </label>
              <button className="civic-button" type="submit">Add to album</button>
            </fieldset>
          </form>
          <form className="civic-submission civic-form" onSubmit={(event) => {
            event.preventDefault();
            void saveDriveLink(driveInput.trim());
          }}>
            <h2>Google Drive</h2>
            <label className="civic-field"><span>Folder or file share link</span>
              <input type="url" value={driveInput} onChange={(event) => setDriveInput(event.target.value)}
                placeholder="https://drive.google.com/drive/folders/…" disabled={pending} required />
              <small>Give your attendees access in Google Drive so they can open the link from the gallery.</small>
            </label>
            <div className="civic-actions">
              <button className="civic-button" type="submit" disabled={pending || !driveInput.trim()}>Save Drive link</button>
              {album.driveUrl && (
                <>
                  <a className="civic-text-link" href={album.driveUrl} target="_blank" rel="noopener noreferrer">
                    Preview in Drive <ExternalLink size={15} aria-hidden="true" />
                  </a>
                  <button className="civic-button" type="button" disabled={pending} onClick={() => void saveDriveLink('')}>Remove link</button>
                </>
              )}
            </div>
          </form>
        </div>
        <section className="space-y-3">
          <div className="civic-actions justify-between">
            <h2>Album</h2>
            <span>{album.isPublished ? 'Published' : 'Draft'}</span>
          </div>
          {album.photos.length === 0 && <p className="civic-status">{album.driveUrl ? 'This album uses a Google Drive link.' : 'Add photos or a Google Drive link to get started.'}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {album.photos.map((photo) => (
              <figure key={photo._id ?? photo.url} className="relative aspect-square rounded overflow-hidden bg-[var(--surface-tinted)] border border-[var(--border)]">
                <img src={resolveAssetUrl(photo.url)} alt={photo.caption || 'Event photo'} loading="lazy" className="w-full h-full object-cover" />
                {photo.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-black/80 text-white px-2 py-1 text-sm truncate">{photo.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      </>}
    </div>
  );
}
