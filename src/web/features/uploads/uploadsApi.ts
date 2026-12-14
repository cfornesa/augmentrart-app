export type UploadedFile = {
  id: string;
  name: string;
  role: 'image' | 'model';
  contentType: string;
  sizeBytes: number;
  createdAt: string;
  access: string;
  usedIn: { slug: string; title: string; status: 'draft' | 'active' | 'archived' }[];
};

export class UploadsApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

// With `deleteId`, deletes that file instead of listing, as the profile call does for the account.
export async function fetchUploads(token: string, deleteId?: string): Promise<UploadedFile[] | void> {
  if (deleteId) {
    const deleted = await fetch(`/api/uploads/${encodeURIComponent(deleteId)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    if (deleted.ok) return;
    const failure = await deleted.json().catch(() => ({})) as { error?: string };
    throw new UploadsApiError(deleted.status, failure.error ?? 'request_failed');
  }
  const response = await fetch('/api/uploads', { headers: { Authorization: `Bearer ${token}` } });
  const result = await response.json().catch(() => ({})) as { files?: UploadedFile[]; error?: string };
  if (!response.ok) throw new UploadsApiError(response.status, result.error ?? 'request_failed');
  if (!Array.isArray(result.files)) throw new UploadsApiError(response.status, 'invalid_response');
  return result.files;
}

export async function uploadFile(token: string, file: File, role: 'image' | 'model'): Promise<void> {
  const query = new URLSearchParams({ role, name: file.name });
  const response = await fetch(`/api/uploads?${query}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string };
    throw new UploadsApiError(response.status, result.error ?? 'request_failed');
  }
}
