import { inspectUploadBytes } from '../../../core/uploadRules.js';
import { incompatibleMedia, parseMediaRefs, mediaOutputValid, preservesFileAddresses, type PromptMedia } from '../../../core/mediaRules.js';
import { Router } from 'express';
import { Script } from 'node:vm';
import { normalizePieceTitle } from '../../../core/pieceRules.js';
import { codeIsWithinEditLimit, isAiTarget, validatePrompt, REFERENCE_IMAGE_LIMIT, type ReferenceImage } from '../../../core/aiRules.js';
import { CLICK_REPAIR_PROMPT, CLICK_REPAIR_REQUEST } from '../../../core/aiInstructions.js';
import { isAiSettingChangeAllowed, hasClickHelper, hasValidSetting, isSettingOnlyChange, readSetting, sameSettingValues, writeSetting } from '../../../core/pieceRegistry.js';
import { applyAiEdit } from '../../../core/aiEdit.js';
import { invalidVersionField } from '../../../core/versionRules.js';
import type { AiGenerator, AiResult } from '../../ai/generate.js';
import type { AiStore, Reservation } from '../../db/aiStore.js';
import type { WorkspaceStore } from '../../db/workspaceStore.js';
import { VersionCodeLimitError, type EditorStore } from '../../db/editorStore.js';
import { artistIdOrRespond, requireArtist, type ArtistReaders } from '../../requireArtist.js';

export type AiRouteDependencies = {
  readers: ArtistReaders;
  aiStore: AiStore;
  workspaceStore: WorkspaceStore;
  editorStore?: EditorStore;
  generator: AiGenerator;
  provider: string;
  model: string;
  configured: boolean;
  stub: boolean;
};

export function createAiRoutes(dependencies: AiRouteDependencies): Router {
  const router = Router();
  const { readers, aiStore, workspaceStore, generator } = dependencies;

  const artistId = (request: import('express').Request, response: import('express').Response) => artistIdOrRespond(request, response, readers);

  async function finishRun(...args: Parameters<AiStore['finish']>): Promise<void> {
    try { await aiStore.finish(...args); }
    catch (error) { console.error('Could not finish AI run', error); }
  }

  // History deliberately gives the same response for missing identities and foreign runs.
  async function historyOwner(request: import('express').Request, response: import('express').Response): Promise<number | null> {
    const result = await requireArtist(request, readers);
    if ('artistId' in result) return result.artistId;
    response.status(404).json({ error: 'not_found' });
    return null;
  }

  router.get('/ai/runs', async (request, response) => {
    const id = await historyOwner(request, response);
    if (id === null) return;
    if (!aiStore.listReferences) return response.status(500).json({ error: 'server_error' });
    response.set('Cache-Control', 'private, no-store').json({ runs: await aiStore.listReferences(id) });
  });

  router.get('/ai/runs/:id', async (request, response) => {
    const owner = await historyOwner(request, response);
    if (owner === null) return;
    const id = Number(request.params.id);
    const run = Number.isSafeInteger(id) && id > 0 && id <= 2147483647 ? await aiStore.readReference?.(owner, id) : null;
    if (!run) return response.status(404).json({ error: 'not_found' });
    response.set('Cache-Control', 'private, no-store').json({ run });
  });

  router.get('/ai/runs/:id/picture', async (request, response) => {
    const owner = await historyOwner(request, response);
    if (owner === null) return;
    const id = Number(request.params.id);
    const picture = Number.isSafeInteger(id) && id > 0 && id <= 2147483647 ? await aiStore.readPicture?.(owner, id) : null;
    if (!picture) return response.status(404).json({ error: 'not_found' });
    response.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': picture.type }).send(picture.bytes);
  });

  router.delete('/ai/runs/:id', async (request, response) => {
    const owner = await historyOwner(request, response);
    if (owner === null) return;
    const id = Number(request.params.id);
    const deleted = Number.isSafeInteger(id) && id > 0 && id <= 2147483647 && await aiStore.deleteReference?.(owner, id);
    if (!deleted) return response.status(404).json({ error: 'not_found' });
    response.status(204).end();
  });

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
    let usage: { inputTokens?: number | null; outputTokens?: number | null } = {};
    try {
      const id = await artistId(request, response);
      if (id === null) return;

      const reference = readReference(request.body?.image);
      if (typeof reference === 'string') return response.status(400).json({ error: reference, field: 'image' });
      const prompt = request.body?.prompt;
      const invalid = validatePrompt(prompt);
      if (invalid) return response.status(400).json({ error: 'invalid', field: invalid });
      const refs = parseMediaRefs(request.body?.mediaRefs === undefined ? [] : request.body.mediaRefs);
      if (!refs) return response.status(400).json({ error: 'invalid', field: 'mediaRefs' });
      const media = refs.length ? await workspaceStore.resolveMedia?.(id, refs) : [];
      if (!media || media.length !== refs.length) return response.status(400).json({ error: 'invalid', field: 'mediaRefs' });
      const empty = { htmlCode: '', cssCode: '', generatedCode: '' };
      const problem = incompatibleMedia(empty, empty, media);
      if (problem) return response.status(422).json({ error: 'media_incompatible', ...problem });
      if (!dependencies.configured) return response.status(503).json({ error: 'ai_not_configured' });

      const reserved = await aiStore.reserve(id, 'create', dependencies.model, reference ? { prompt: prompt as string, image: reference } : undefined);
      if (!reserved.ok) return sendReservationError(response, reserved);
      reservation = reserved;

      const generated = await generator.create(prompt as string, media, reference);
      usage = generated;
      if (!generated.ok) {
        await finishRun(reservation.id, generated.reachedProvider ? 'failed' : 'not_sent', generated.error,
          generated.inputTokens ?? null, generated.outputTokens ?? null);
        return sendAiError(response, generated);
      }

      const field = invalidVersionField(generated.value);
      if (field || containsReference(generated.value, reference) || !scriptsValid(generated.value, request.get('host')) || !mediaOutputValid(generated.value, media) || (!media.length && !preservesFileAddresses(generated.value, empty))) {
        await finishRun(reservation.id, 'failed', 'ai_bad_output', generated.inputTokens, generated.outputTokens);
        return response.status(502).json({ error: 'ai_bad_output' });
      }

      const title = normalizePieceTitle(generated.value.title.slice(0, 80));
      if (title === null) {
        await finishRun(reservation.id, 'failed', 'ai_bad_output', generated.inputTokens, generated.outputTokens);
        return response.status(502).json({ error: 'ai_bad_output' });
      }

      const piece = await workspaceStore.createDraft(id, title, undefined, {
        code: {
          htmlCode: stripAiRegistrySettings(generated.value.htmlCode),
          cssCode: generated.value.cssCode,
          generatedCode: generated.value.generatedCode,
        },
        ...(refs.length ? { mediaRefs: refs } : {}),
        provenance: { prompt, vendor: dependencies.provider, model: dependencies.model,
          completedRun: { id: reservation.id, inputTokens: generated.inputTokens, outputTokens: generated.outputTokens } },
      });
      response.status(201).json({ piece });
    } catch (error) {
      if (error instanceof VersionCodeLimitError) {
        if (reservation) await finishRun(reservation.id, 'failed', 'ai_bad_output', usage.inputTokens ?? null, usage.outputTokens ?? null);
        return response.status(413).json({ error: 'piece_too_large' });
      }
      console.error('POST /ai/pieces failed', error);
      if (reservation) {
        try { await finishRun(reservation.id, 'failed', 'ai_unavailable', usage.inputTokens ?? null, usage.outputTokens ?? null); } catch (finishError) {
          console.error('POST /ai/pieces could not finish run', finishError);
        }
      }
      response.status(500).json({ error: 'server_error' });
    }
  });

  router.post(['/ai/pieces/:slug/edits', '/ai/pieces/:slug/repairs/click-placement'], async (request, response) => {
    let reservation: Extract<Reservation, { ok: true }> | undefined;
    let usage: { inputTokens?: number | null; outputTokens?: number | null } = {};
    try {
      const editorStore = dependencies.editorStore;
      const id = await artistId(request, response);
      if (id === null) return;

      const slug = request.params.slug;
      if (typeof slug !== 'string') return response.status(400).json({ error: 'invalid' });
      const repair = request.path.endsWith('/repairs/click-placement');
      if (repair && request.body?.image !== undefined) return response.status(400).json({ error: 'invalid', field: 'image' });
      const reference = readReference(request.body?.image);
      if (typeof reference === 'string') return response.status(400).json({ error: reference, field: 'image' });
      const prompt = repair ? CLICK_REPAIR_REQUEST : request.body?.prompt;
      const target = repair ? 'js' : request.body?.target;
      const baseVersionId = request.body?.baseVersionId;
      const promptError = validatePrompt(prompt);
      if (promptError) return response.status(400).json({ error: 'invalid', field: promptError });
      if (!isAiTarget(target)) return response.status(400).json({ error: 'invalid', field: 'target' });
      if (!Number.isInteger(baseVersionId) || baseVersionId < 1) return response.status(400).json({ error: 'invalid', field: 'baseVersionId' });
      if (!editorStore) return response.status(500).json({ error: 'server_error' });

      const current = await editorStore.read(id, slug);
      if (!current) return response.status(404).json({ error: 'not_found' });
      if (current.version.id !== baseVersionId) return response.status(409).json({ error: 'stale' });
      if (!codeIsWithinEditLimit(current.version)) return response.status(413).json({ error: 'piece_too_large' });
      const refs = parseMediaRefs(current.version.mediaRefs ?? []);
      if (!refs) return response.status(400).json({ error: 'invalid', field: 'mediaRefs' });
      const media: PromptMedia[] = refs.length ? (await workspaceStore.resolveMedia?.(id, refs) ?? []) : [];
      const problem = incompatibleMedia(current.version, current.version, media);
      if (problem) return response.status(422).json({ error: 'media_incompatible', ...problem });
      if (!dependencies.configured) return response.status(503).json({ error: 'ai_not_configured' });

      const reserved = await aiStore.reserve(id, 'edit', dependencies.model, reference ? { prompt: prompt as string, image: reference } : undefined);
      if (!reserved.ok) return sendReservationError(response, reserved);
      reservation = reserved;

      const baseCode = {
        htmlCode: current.version.htmlCode,
        cssCode: current.version.cssCode,
        generatedCode: current.version.generatedCode,
      };
      if (target === 'settings' && ! /\b(camera|instrument|piano|theremin|octave|octaves|hand|piece kind|2d|3d|immersive|download|room|audio|sound)\b/i.test(prompt) && !hasClickHelper(baseCode.generatedCode)) {
        await finishRun(reservation.id, 'not_sent', 'needs_click_repair');
        return response.status(422).json({ error: 'needs_click_repair' });
      }
      if (target === 'settings') baseCode.htmlCode = writeSetting(baseCode.htmlCode, readSetting(baseCode.htmlCode));
      const generated = await generator.edit({ ...baseCode, title: current.piece.title }, target, prompt as string, media, reference);
      usage = generated;
      if (!generated.ok) {
        await finishRun(reservation.id, generated.reachedProvider ? 'failed' : 'not_sent', generated.error,
          generated.inputTokens ?? null, generated.outputTokens ?? null);
        return sendAiError(response, generated);
      }

      const applied = applyAiEdit(baseCode, target, generated.value.edits);
      if (!applied.ok) {
        await finishRun(reservation.id, 'failed', 'ai_no_change', generated.inputTokens, generated.outputTokens);
        return response.status(422).json({ error: 'ai_no_change' });
      }
      if (repair && !hasClickHelper(applied.code.generatedCode)) {
        await finishRun(reservation.id, 'failed', 'ai_no_change', generated.inputTokens, generated.outputTokens);
        return response.status(422).json({ error: 'ai_no_change' });
      }
      if (target === 'settings' && (!isAiSettingChangeAllowed(baseCode.htmlCode, applied.code.htmlCode) || applied.code.cssCode !== baseCode.cssCode ||
          applied.code.generatedCode !== baseCode.generatedCode || !isSettingOnlyChange(baseCode.htmlCode, applied.code.htmlCode))) {
        await finishRun(reservation.id, 'failed', 'ai_no_change', generated.inputTokens, generated.outputTokens);
        return response.status(422).json({ error: 'ai_no_change' });
      }
      if (target !== 'settings' && !sameSettingValues(baseCode.htmlCode, applied.code.htmlCode)) {
        await finishRun(reservation.id, 'failed', 'ai_no_change', generated.inputTokens, generated.outputTokens);
        return response.status(422).json({ error: 'ai_no_change' });
      }
      if (repair && !hasValidSetting(applied.code.htmlCode)) applied.code.htmlCode = writeSetting(applied.code.htmlCode, 'exact');
      const field = invalidVersionField(applied.code);
      if (field || containsReference(applied.code, reference) || !scriptsValid(applied.code, request.get('host')) || !mediaOutputValid(applied.code, media) || !preservesFileAddresses(baseCode, applied.code, repair ? undefined : media.map(ref => '/files/' + ref.fileId))) {
        await finishRun(reservation.id, 'failed', 'ai_bad_output', generated.inputTokens, generated.outputTokens);
        return response.status(502).json({ error: 'ai_bad_output' });
      }

      const saved = await editorStore.save(id, slug, baseVersionId, applied.code,
        { prompt: repair ? CLICK_REPAIR_PROMPT : prompt, vendor: dependencies.provider, model: dependencies.model,
          completedRun: { id: reservation.id, inputTokens: generated.inputTokens, outputTokens: generated.outputTokens } });
      if (saved === 'not_found') {
        await finishRun(reservation.id, 'failed', 'not_found', generated.inputTokens, generated.outputTokens);
        return response.status(404).json({ error: 'not_found' });
      }
      if (saved === 'stale') {
        await finishRun(reservation.id, 'failed', 'stale', generated.inputTokens, generated.outputTokens);
        return response.status(409).json({ error: 'stale' });
      }
      return response.status(201).json(saved);
    } catch (error) {
      if (error instanceof VersionCodeLimitError) {
        if (reservation) await finishRun(reservation.id, 'failed', 'ai_bad_output', usage.inputTokens ?? null, usage.outputTokens ?? null);
        return response.status(413).json({ error: 'piece_too_large' });
      }
      console.error('POST /ai/pieces/:slug/edits failed', error);
      if (reservation) {
        try { await finishRun(reservation.id, 'failed', 'ai_unavailable', usage.inputTokens ?? null, usage.outputTokens ?? null); } catch (finishError) {
          console.error('POST /ai/pieces/:slug/edits could not finish run', finishError);
        }
      }
      return response.status(500).json({ error: 'server_error' });
    }
  });

  return router;
}

function readReference(value: unknown): ReferenceImage | undefined | string {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || !('base64' in value) || !('contentType' in value) ||
      typeof value.base64 !== 'string' || typeof value.contentType !== 'string') return 'reference_not_picture';
  const base64 = value.base64;
  if (base64.length > Math.ceil(REFERENCE_IMAGE_LIMIT / 3) * 4) return 'reference_too_large';
  if (!base64 || base64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return 'reference_not_picture';
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length > REFERENCE_IMAGE_LIMIT) return 'reference_too_large';
  if (bytes.toString('base64') !== base64) return 'reference_not_picture';
  const inspected = inspectUploadBytes(bytes);
  if ('error' in inspected || inspected.file.role !== 'image' || inspected.file.contentType !== value.contentType) return 'reference_not_picture';
  return { contentType: inspected.file.contentType as ReferenceImage['contentType'], base64 };
}

function containsReference(code: { htmlCode: string; cssCode: string; generatedCode: string }, image?: ReferenceImage): boolean {
  return Boolean(image && [code.htmlCode, code.cssCode, code.generatedCode].some(field => field.includes(image.base64)));
}

function scriptsValid(code: { htmlCode: string; generatedCode: string }, host: string | undefined): boolean {
  // Body markup can contain inline scripts as well as the media helper's script tag.
  const scripts = [code.generatedCode];
  for (const match of code.htmlCode.matchAll(/<!--[\s\S]*?-->|<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    if (match[1] !== undefined) scripts.push(match[1]);
  }
  for (const script of scripts) {
    try { new Script(script); }
    catch { return false; }

    // Tokenize only enough to recognize literal dynamic imports outside strings and comments.
    const tokens = script.match(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`|[\w$]+|[^\s]/g) ?? [];
    const significant = tokens.filter(token => !token.startsWith('//') && !token.startsWith('/*'));
    for (let i = 0; i < significant.length; i++) {
      if (significant[i] !== 'import' || significant[i - 1] === '.' || significant[i + 1] !== '(') continue;
      const literal = significant[i + 2];
      if (!literal || (literal[0] !== '"' && literal[0] !== "'")) continue;
      if (significant[i + 3] !== ')' && significant[i + 3] !== ',') continue;
      const target = literal.slice(1, -1).replace(/\\(?:x([\da-f]{2})|u([\da-f]{4})|([\s\S]))/gi, (_, hex: string | undefined, unicode: string | undefined, escaped: string) =>
        hex || unicode ? String.fromCharCode(parseInt(hex ?? unicode!, 16)) : ({ n: '\n', r: '\r', t: '\t', '\n': '', '\r': '' }[escaped] ?? escaped));
      if (target.startsWith('./') || target.startsWith('../') || (target.startsWith('/') && !target.startsWith('//'))) return false;
      try {
        const address = new URL(target, 'http://' + (host ?? 'invalid.local'));
        if ((target.startsWith('//') || /^https?:\/\//i.test(target)) && host && address.host.toLowerCase() === host.toLowerCase()) return false;
      } catch { /* A non-URL literal is outside the local target rule. */ }
    }
  }
  return true;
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

function stripAiRegistrySettings(html: string): string {
  return html.replace(/\sdata-(?:piece-type|drawing|visitor-editing|visitor-download|forking)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}
