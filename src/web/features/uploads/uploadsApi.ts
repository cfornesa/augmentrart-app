export type UploadedFile = {
  id: string;
  name: string;
  role: 'image' | 'model' | 'audio';
  contentType: string;
  sizeBytes: number;
  createdAt: string;
  access: string;
  title: string | null;
  description: string;
  altText: string | null;
  state: 'draft' | 'ready';
  usedIn: { slug: string; title: string; status: 'draft' | 'active' | 'archived' }[];
  hasPrevious: boolean;
};

import { ApiError as UploadsApiError, requestJson } from '../../request.js';
export { UploadsApiError };

export type LibraryOptions = {
  kind?: 'image' | 'model' | 'audio';
  state?: 'draft' | 'ready';
  q?: string;
  sort?: 'date' | 'name' | 'size';
  offset: number;
};
export const LIBRARY_PAGE_SIZE = 24;

export async function fetchLibrary(token: string, options: LibraryOptions): Promise<{ files: UploadedFile[]; total: number; maxBytes: number }> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) if (value !== undefined && value !== '') params.set(key, String(value));
  const result = await requestJson<{ files: UploadedFile[]; total: number; maxBytes: number }>(`/api/uploads?${params}`, token);
  if (!Array.isArray(result.files) || !Number.isSafeInteger(result.total) || result.total < 0) throw new UploadsApiError(200, 'invalid_response');
  return result;
}

// With `deleteId`, deletes that file instead of listing, as the profile call does for the account.
export async function fetchUploads(token: string, deleteId?: string): Promise<UploadedFile[] | void> {
  if (deleteId) {
    await requestJson(`/api/uploads/${encodeURIComponent(deleteId)}`, token, 'DELETE');
    return;
  }
  return (await fetchLibrary(token, { offset: 0 })).files;
}

export async function uploadFile(token: string, file: File, role: 'image' | 'model' | 'audio', again = false): Promise<void> {
  const query = new URLSearchParams({ role, name: file.name, ...(again ? { again: '1' } : {}) });
  const response = await fetch(`/api/uploads?${query}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' },
    body: file,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string };
    throw new UploadsApiError(response.status, result.error ?? 'request_failed');
  }
}

export async function confirmUpload(token: string, id: string, title: string, altText: string): Promise<void> {
  await requestJson(`/api/uploads/${encodeURIComponent(id)}/confirm`, token, 'POST', { title, altText });
}

export async function updateFileDetails(token: string, id: string, title: string, description: string, altText: string | null): Promise<void> {
  await requestJson(`/api/uploads/${encodeURIComponent(id)}/details`, token, 'POST', { title, description, altText });
}

export async function replaceUploadContent(token: string, id: string, file: File): Promise<void> {
  const query = new URLSearchParams({ name: file.name });
  const response = await fetch(`/api/uploads/${encodeURIComponent(id)}/content?${query}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' }, body: file });
  if (!response.ok) { const result = await response.json().catch(() => ({})) as { error?: string }; throw new UploadsApiError(response.status, result.error ?? 'request_failed'); }
}

export async function restoreUpload(token: string, id: string): Promise<void> {
  await requestJson(`/api/uploads/${encodeURIComponent(id)}/restore`, token, 'POST');
}
