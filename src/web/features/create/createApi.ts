export class CreateApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(code);
  }
}

type Answer = { configured?: boolean; remainingToday?: number; piece?: { slug: string }; error?: string };

// `connection` means no answer of ours arrived, so a run may still finish and save.
async function request(token: string, path: string, prompt?: string): Promise<Answer> {
  let response: Response;
  try {
    response = await fetch(`/api/ai/${path}`, {
      method: prompt === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${token}`, ...(prompt === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(prompt === undefined ? {} : { body: JSON.stringify({ prompt }) }),
    });
  } catch {
    throw new CreateApiError(0, 'connection');
  }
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

export async function createAiPiece(token: string, prompt: string): Promise<{ slug: string }> {
  const result = await request(token, 'pieces', prompt);
  if (!result.piece?.slug) throw new CreateApiError(201, 'request_failed');
  return result.piece;
}
