import { Router } from 'express';
import { photoPiece, changePiecePhoto } from '../../../core/photoPiece.js';
import { readSetting, writeSetting } from '../../../core/pieceRegistry.js';
import { isPieceSlug, normalizePieceTitle } from '../../../core/pieceRules.js';
import { artistIdOrRespond, type ArtistReaders } from '../../requireArtist.js';
import type { FileStore } from '../../db/fileStore.js';
import type { WorkspaceStore } from '../../db/workspaceStore.js';
import type { EditorStore } from '../../db/editorStore.js';
import { DuplicatePieceTitleError, PieceSlugTakenError } from '../../db/workspaceStore.js';

export function createPhotoRoutes(deps: { files: Pick<FileStore, 'findLiveForLiveArtist'>; workspace: WorkspaceStore; editor?: EditorStore }, readers: ArtistReaders) {
  const router = Router();
  async function photo(id: unknown, artistId: number) {
    if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) return null;
    const file = await deps.files.findLiveForLiveArtist(id);
    return file && file.artistId === artistId && file.role === 'image' && file.confirmedAt && file.altText
      ? file : null;
  }
  router.post('/photo/pieces', async (req, res) => {
    try {
      const artist = await artistIdOrRespond(req, res, readers); if (artist === null) return;
      const file = await photo(req.body?.fileId, artist);
      if (!file) return res.status(400).json({ error: 'invalid_photo' });
      const title = normalizePieceTitle(req.body?.title ?? 'Photo piece');
      if (!title) return res.status(400).json({ error: 'invalid', field: 'title' });
      const slug = req.body?.slug;
      if (slug !== undefined && !isPieceSlug(slug)) return res.status(400).json({ error: 'invalid', field: 'slug' });
      const content = photoPiece(file.id, file.altText!);
      return res.status(201).json({ piece: await deps.workspace.createDraft(artist, title, 'blank', content, Boolean(req.body?.title), slug) });
    } catch (error) {
      if (error instanceof PieceSlugTakenError) return res.status(409).json({ error: 'slug_taken' });
      if (error instanceof DuplicatePieceTitleError) return res.status(409).json({ error: 'duplicate_title' });
      return res.status(500).json({ error: 'server_error' });
    }
  });
  router.post('/photo/pieces/:slug/change', async (req, res) => {
    try {
      const artist = await artistIdOrRespond(req, res, readers); if (artist === null) return;
      if (!deps.editor) return res.status(503).json({ error: 'storage_unavailable' });
      const current = await deps.editor.read(artist, req.params.slug!);
      if (!current || readSetting(current.version.htmlCode, 'piece-type') !== 'photo') return res.status(404).json({ error: 'not_found' });
      const file = await photo(req.body?.fileId, artist);
      if (!file) return res.status(400).json({ error: 'invalid_photo' });
      if (req.body?.baseVersionId !== current.version.id) return res.status(409).json({ error: 'stale' });
      const refs = current.version.mediaRefs ?? [];
      const old = refs[0];
      if (!old) return res.status(400).json({ error: 'invalid_photo' });
      const code = changePiecePhoto(current.version, old.fileId, file.id, file.altText!);
      const result = await deps.editor.save(artist, req.params.slug!, current.version.id, code, undefined,
        [{ fileId: file.id, intent: '', sortOrder: 0 }, ...refs.slice(1).filter(ref => ref.fileId !== file.id)]);
      if (result === 'stale') return res.status(409).json({ error: 'stale' });
      if (result === 'not_found') return res.status(404).json({ error: 'not_found' });
      if (typeof result === 'string') return res.status(400).json({ error: result });
      return res.json(result);
    } catch { return res.status(500).json({ error: 'server_error' }); }
  });
  return router;
}
