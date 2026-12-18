import { Router } from 'express';
import {
  invalidArtistProfileField, makeArtistSlug, normalizeArtistName,
  type ArtistProfile,
} from '../../../core/artistProfile.js';
import type { IdentityArtist, IdentityStore } from '../../db/identityStore.js';
import { isArtistAccent } from '../../../core/artistAccent.js';

export type IdentityReaders = {
  readUserId(request: unknown): Promise<string | null> | string | null;
  readClerkProfile(userId: string): Promise<{ fullName?: string | null; username?: string | null; hasImage?: boolean; imageUrl?: string | null }>;
};

const responseProfile = (profile: ArtistProfile) => ({
  slug: profile.slug, name: profile.name, bio: profile.bio, directoryListed: profile.directoryListed ?? false,
  photoUrl: 'photoUrl' in profile ? profile.photoUrl : null,
  photoPublic: 'photoPublic' in profile ? profile.photoPublic : false,
  accent: 'accent' in profile ? profile.accent : null,
});

export function createIdentityRoutes(store: IdentityStore, readers: IdentityReaders, configured: boolean): Router {
  const router = Router();

  async function getOrCreate(userId: string, refreshPhoto = false): Promise<IdentityArtist | 'slug_taken' | 'account_deleted'> {
    const existing = await store.findByClerkUserId(userId);
    if (existing) {
      if (existing.deleted) return 'account_deleted';
      if (!refreshPhoto) return existing;
      const clerkProfile = await readers.readClerkProfile(userId);
      const photoUrl = clerkProfile.hasImage ? clerkProfile.imageUrl || null : null;
      await store.refreshPhoto(userId, photoUrl);
      return { ...existing, photoUrl };
    }
    const clerkProfile = await readers.readClerkProfile(userId);
    const name = normalizeArtistName(clerkProfile.fullName || clerkProfile.username || 'New artist');
    const baseSlug = makeArtistSlug(name);
    for (let suffix = 0; suffix < 1000; suffix++) {
      const ending = suffix ? `-${suffix + 1}` : '';
      const slug = `${baseSlug.slice(0, 40 - ending.length).replace(/-$/g, '')}${ending}`;
      const created = await store.createForClerkUserId(userId, { slug, name, bio: '' });
      if (created !== 'slug_taken') {
        const result = created ?? await store.findByClerkUserId(userId);
        if (result?.deleted) return 'account_deleted';
        if (result) {
          const photoUrl = clerkProfile.hasImage ? clerkProfile.imageUrl || null : null;
          await store.refreshPhoto(userId, photoUrl);
          return { ...result, photoUrl };
        }
        return 'slug_taken';
      }
    }
    return 'slug_taken';
  }

  async function requireUser(request: unknown, response: import('express').Response): Promise<string | null> {
    if (!configured) {
      response.status(503).json({ error: 'auth_not_configured' });
      return null;
    }
    const userId = await readers.readUserId(request);
    if (!userId) {
      response.status(401).json({ error: 'unauthorized' });
      return null;
    }
    return userId;
  }

  router.get('/me/room-notice', async (request, response) => {
    try {
      const userId = await requireUser(request, response);
      if (!userId) return;
      const artist = await store.findByClerkUserId(userId);
      response.json({ existingArtist: Boolean(artist && !artist.deleted) });
    } catch { response.status(500).json({ error: 'server_error' }); }
  });

  router.get('/me', async (request, response) => {
    try {
      const userId = await requireUser(request, response);
      if (!userId) return;
      const profile = await getOrCreate(userId, true);
      if (profile === 'account_deleted') return response.status(410).json({ error: 'account_deleted' });
      if (profile === 'slug_taken') return response.status(409).json({ error: 'slug_taken' });
      response.json({ artist: responseProfile(profile) });
    } catch (error) {
      console.error('GET /me failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.patch('/me', async (request, response) => {
    try {
      const userId = await requireUser(request, response);
      if (!userId) return;
      const current = await getOrCreate(userId);
      if (current === 'account_deleted') return response.status(410).json({ error: 'account_deleted' });
      if (current === 'slug_taken') return response.status(409).json({ error: 'slug_taken' });
      const invalidField = invalidArtistProfileField(request.body);
      if (invalidField) return response.status(400).json({ error: 'invalid', field: invalidField });
      if (request.body.photoPublic !== undefined && typeof request.body.photoPublic !== 'boolean') return response.status(400).json({ error: 'invalid', field: 'photoPublic' });
      if (request.body.accent !== undefined && request.body.accent !== null && !isArtistAccent(request.body.accent)) return response.status(400).json({ error: 'invalid', field: 'accent' });
      const profile = request.body as ArtistProfile & { photoPublic?: boolean; accent?: string | null };
      const updated = await store.updateByClerkUserId(userId, {
        ...profile, name: normalizeArtistName(profile.name),
        directoryListed: profile.directoryListed ?? current.directoryListed,
        photoPublic: request.body.photoPublic ?? current.photoPublic,
        accent: profile.accent === undefined ? current.accent : profile.accent,
      });
      if (updated === 'slug_taken') return response.status(409).json({ error: 'slug_taken' });
      if (!updated) return response.status(404).json({ error: 'not_found' });
      response.json({ artist: responseProfile(updated) });
    } catch (error) {
      console.error('PATCH /me failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.delete('/me', async (request, response) => {
    try {
      const userId = await requireUser(request, response);
      if (!userId) return;
      const current = await getOrCreate(userId);
      if (current === 'account_deleted') return response.status(410).json({ error: 'account_deleted' });
      if (current === 'slug_taken') return response.status(409).json({ error: 'slug_taken' });
      const deleted = await store.softDeleteByClerkUserId(userId);
      if (!deleted) return response.status(410).json({ error: 'account_deleted' });
      response.status(204).end();
    } catch (error) {
      console.error('DELETE /me failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });
  return router;
}
