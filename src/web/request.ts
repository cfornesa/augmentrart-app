export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly field?: string) { super(code); }
}

export function apiFetch(path: string, token?: string, method = 'GET', body?: unknown): Promise<Response> {
  return fetch(path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export async function requestJson<T>(path: string, token?: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await apiFetch(path, token, method, body);
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => ({})) as T & { error?: string; field?: string };
  if (!response.ok) throw new ApiError(response.status, result.error ?? 'request_failed', result.field);
  return result;
}
