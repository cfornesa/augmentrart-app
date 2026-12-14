export type UploadedFile = {
  id: string;
  name: string;
  role: 'image' | 'model';
  contentType: string;
  sizeBytes: number;
  createdAt: string;
  access: string;
};

export class UploadsApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

export async function fetchUploads(token: string): Promise<UploadedFile[]> {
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
