import type { ReferenceImage } from '../../../core/aiRules.js';
import type { MediaRef } from '../../../core/mediaRules.js';
import { fetchPickerPage, type PickerQuery } from '../../components/MediaPicker.js';
import { ApiError as CreateApiError, apiFetch } from '../../request.js';
export { CreateApiError };

type Answer = { configured?: boolean; remainingToday?: number; piece?: { slug: string }; error?: string };

// `connection` means no answer of ours arrived, so a run may still finish and save.
async function request(token: string, path: string, prompt?: string, mediaRefs?: MediaRef[], image?: ReferenceImage): Promise<Answer> {
  let response: Response;
  try { response = await apiFetch(`/api/ai/${path}`, token, prompt === undefined ? 'GET' : 'POST', prompt === undefined ? undefined : { prompt, mediaRefs, image }); }
  catch { throw new CreateApiError(0, 'connection'); }
  const result = await response.json().catch(() => null) as Answer | null;
  if (!response.ok) throw new CreateApiError(response.status, result?.error ?? (response.status >= 502 ? 'connection' : 'request_failed'));
  if (!result) throw new CreateApiError(response.status, 'connection');
  return result;
}

export async function fetchAiStatus(token: string): Promise<{ configured: boolean; remainingToday: number }> {
  const { configured, remainingToday } = await request(token, 'status');
  if (typeof configured !== 'boolean' || typeof remainingToday !== 'number') throw new CreateApiError(200, 'request_failed');
  return { configured, remainingToday };
}

export async function createAiPiece(token: string, prompt: string, mediaRefs?: MediaRef[], image?: ReferenceImage): Promise<{ slug: string }> {
  const result = await request(token, 'pieces', prompt, mediaRefs, image);
  if (!result.piece?.slug) throw new CreateApiError(201, 'request_failed');
  return result.piece;
}

export async function fetchCreateMedia(token: string, query: PickerQuery) {
  return fetchPickerPage(token, query);
}
