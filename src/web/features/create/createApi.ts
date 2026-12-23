import type { MediaRef } from '../../../core/mediaRules.js';
import type { PickerFile } from '../../components/MediaPicker.js';
import { ApiError as CreateApiError, requestJson, apiFetch } from '../../request.js';
export { CreateApiError };

type Answer = { configured?: boolean; remainingToday?: number; piece?: { slug: string }; error?: string };

// `connection` means no answer of ours arrived, so a run may still finish and save.
async function request(token: string, path: string, prompt?: string, mediaRefs?: MediaRef[]): Promise<Answer> {
  let response: Response;
  try { response = await apiFetch(`/api/ai/${path}`, token, prompt === undefined ? 'GET' : 'POST', prompt === undefined ? undefined : { prompt, mediaRefs }); }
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

export async function createAiPiece(token: string, prompt: string, mediaRefs?: MediaRef[]): Promise<{ slug: string }> {
  const result = await request(token, 'pieces', prompt, mediaRefs);
  if (!result.piece?.slug) throw new CreateApiError(201, 'request_failed');
  return result.piece;
}

export async function fetchCreateMedia(token: string): Promise<PickerFile[]> {
  const result = await requestJson<{ files: PickerFile[] }>('/api/uploads', token);
  if (!Array.isArray(result.files)) throw new CreateApiError(200, 'invalid_response');
  return result.files;
}
