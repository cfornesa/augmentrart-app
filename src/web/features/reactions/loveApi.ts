export type LoveTarget = 'pieces' | 'posts';
export type Love = { loved: boolean; loveCount: number };

import { ApiError, requestJson } from '../../request.js';
export class LoveApiError extends Error {
  constructor(readonly code: string) { super(code); }
}
async function request<T>(path: string, token?: string, method = 'GET'): Promise<T> {
  try { return await requestJson<T>(`/api${path}`, token, method); }
  catch (error) {
    if (error instanceof ApiError) throw new LoveApiError(error.code);
    throw error;
  }
}

const own = (target: LoveTarget, slug: string) => `/${target}/${encodeURIComponent(slug)}`;

async function fetchLoveCount(target: LoveTarget, slug: string): Promise<number> {
  const result = await request<{ piece?: { loveCount: number }; post?: { loveCount: number } }>(own(target, slug));
  return (result.piece ?? result.post)!.loveCount;
}

function fetchOwnLove(token: string, target: LoveTarget, slug: string): Promise<Love> {
  return request<Love>(`${own(target, slug)}/love`, token);
}

function setLove(token: string, target: LoveTarget, slug: string, loved: boolean): Promise<Love> {
  return request<Love>(`${own(target, slug)}/love`, token, loved ? 'POST' : 'DELETE');
}

export const loveApi = { fetchLoveCount, fetchOwnLove, setLove };
