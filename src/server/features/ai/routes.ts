import { Router } from 'express';
import { normalizePieceTitle } from '../../../core/pieceRules.js';
import { validatePrompt } from '../../../core/aiRules.js';
import { invalidVersionField } from '../../../core/versionRules.js';
import type { AiGenerator, AiResult } from '../../ai/generate.js';
import type { AiStore, Reservation } from '../../db/aiStore.js';
import type { WorkspaceStore } from '../../db/workspaceStore.js';
import { requireArtist, type ArtistReaders } from '../../requireArtist.js';

export type AiRouteDependencies = {
  readers: ArtistReaders;
  aiStore: AiStore;
  workspaceStore: WorkspaceStore;
  generator: AiGenerator;
  provider: string;
  model: string;
  configured: boolean;
  stub: boolean;
};

export function createAiRoutes(dependencies: AiRouteDependencies): Router {
  const router = Router();
  const { readers, aiStore, workspaceStore, generator } = dependencies;

  async function artistId(request: import('express').Request, response: import('express').Response): Promise<number | null> {
    const result = await requireArtist(request, readers);
    if ('artistId' in result) return result.artistId;
    response.status(result.status).json({ error: result.error });
    return null;
  }

  router.get('/ai/status', async (request, response) => {
    try {
      const id = await artistId(request, response);
      if (id === null) return;
      const remaining = await aiStore.remaining(id);
      response.json({ configured: dependencies.configured, stub: dependencies.stub, remainingToday: remaining.artist });
    } catch (error) {
      console.error('GET /ai/status failed', error);
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.post('/ai/pieces', async (request, response) => {
    let reservation: Extract<Reservation, { ok: true }> | undefined;
    try {
      const id = await artistId(request, response);
      if (id === null) return;

      const prompt = request.body?.prompt;
      const invalid = validatePrompt(prompt);
      if (invalid) return response.status(400).json({ error: 'invalid', field: invalid });
      if (!dependencies.configured) return response.status(503).json({ error: 'ai_not_configured' });

      const reserved = await aiStore.reserve(id, 'create', dependencies.model);
      if (!reserved.ok) return sendReservationError(response, reserved);
      reservation = reserved;

      const generated = await generator.create(prompt as string);
      if (!generated.ok) {
        await aiStore.finish(reservation.id, generated.reachedProvider ? 'failed' : 'not_sent', generated.error,
          generated.inputTokens ?? null, generated.outputTokens ?? null);
        return sendAiError(response, generated);
      }

      const field = invalidVersionField(generated.value);
      if (field) {
        await aiStore.finish(reservation.id, 'failed', 'ai_bad_output', generated.inputTokens, generated.outputTokens);
        return response.status(502).json({ error: 'ai_bad_output' });
      }

      const title = normalizePieceTitle(generated.value.title.slice(0, 80));
      if (title === null) {
        await aiStore.finish(reservation.id, 'failed', 'ai_bad_output', generated.inputTokens, generated.outputTokens);
        return response.status(502).json({ error: 'ai_bad_output' });
      }

      const piece = await workspaceStore.createDraft(id, title, undefined, {
        code: {
          htmlCode: generated.value.htmlCode,
          cssCode: generated.value.cssCode,
          generatedCode: generated.value.generatedCode,
        },
        provenance: { prompt, vendor: dependencies.provider, model: dependencies.model },
      });
      await aiStore.finish(reservation.id, 'done', undefined, generated.inputTokens, generated.outputTokens);
      response.status(201).json({ piece });
    } catch (error) {
      console.error('POST /ai/pieces failed', error);
      if (reservation) {
        try { await aiStore.finish(reservation.id, 'failed', 'ai_unavailable'); } catch (finishError) {
          console.error('POST /ai/pieces could not finish run', finishError);
        }
      }
      response.status(500).json({ error: 'server_error' });
    }
  });

  return router;
}

function sendReservationError(response: import('express').Response, reservation: Extract<Reservation, { ok: false }>): void {
  if (reservation.reason === 'artist_in_flight') response.status(409).json({ error: 'run_in_progress' });
  else if (reservation.reason === 'daily_limit') response.status(429).json({ error: 'daily_limit' });
  else if (reservation.reason === 'app_limit') response.status(429).json({ error: 'app_limit' });
  else response.status(429).json({ error: 'busy' });
}

function sendAiError(response: import('express').Response, result: Extract<AiResult<unknown>, { ok: false }>): void {
  if (result.error === 'ai_not_configured') response.status(503).json({ error: 'ai_not_configured' });
  else if (result.error === 'ai_refused') response.status(422).json({ error: 'ai_refused' });
  else if (result.error === 'ai_empty') response.status(502).json({ error: 'ai_empty' });
  else if (result.error === 'ai_too_long') response.status(502).json({ error: 'ai_too_long' });
  else if (result.error === 'ai_bad_output') response.status(502).json({ error: 'ai_bad_output' });
  else if (result.error === 'invalid') response.status(400).json({ error: 'invalid', field: 'prompt' });
  else if (result.error === 'ai_timeout') response.status(504).json({ error: 'ai_timeout' });
  else response.status(502).json({ error: 'ai_unavailable' });
}
