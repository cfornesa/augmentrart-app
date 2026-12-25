import { createElement, useRef, useState, type ChangeEvent } from 'react';
import { REFERENCE_IMAGE_LIMIT, type ReferenceImage } from '../core/aiRules.js';

export const AI_SENTENCES: Record<string, string> = {
  reference_too_large: 'That picture is over 2 MB. Choose a smaller one.',
  reference_not_picture: 'That file is not a picture. Use PNG, JPEG, WebP or GIF.',
  ai_not_configured: 'Making with AI is not available right now.',
  daily_limit: 'You have used your runs in the last 24 hours. Try again when earlier runs expire.',
  app_limit: "AugmentrART has used its AI runs for the last 24 hours. Try again when earlier runs expire.",
  busy: 'The AI is busy. Try again in a minute.',
  run_in_progress: 'You already have a run going. Wait for it to finish.',
  invalid: 'Keep your description under 1,000 characters.',
  ai_refused: 'The AI would not make that. Try describing it another way.',
  ai_unavailable: 'We could not reach the AI. Nothing was saved. Try again.',
  ai_timeout: 'That took too long, so nothing was saved. Try something simpler.',
  ai_bad_output: 'The AI did not send back a piece. Nothing was saved. Try again.',
  ai_empty: 'The AI did not send back a piece. Nothing was saved. Try again.',
  piece_too_large: 'This piece is too large for that change. Try something smaller.',
  ai_too_long: 'That came out too big to finish. Ask for something smaller.',
  connection: 'We lost the connection. Check your workspace before trying again.',
};

function pictureType(bytes: Uint8Array): ReferenceImage['contentType'] | undefined {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(ascii(0, 6))) return 'image/gif';
  if (bytes.length >= 16 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(ascii(12, 16))) return 'image/webp';
  return undefined;
}

export function ReferencePicture({ image, onChange, disabled, id }: {
  image?: ReferenceImage; onChange: (image?: ReferenceImage) => void; disabled: boolean; id: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const selection = useRef(0);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  async function choose(file?: File) {
    const current = ++selection.current;
    if (!file) return;
    onChange(undefined); setName(''); setError('');
    if (file.size > REFERENCE_IMAGE_LIMIT) { setError(AI_SENTENCES.reference_too_large!); return; }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (current !== selection.current) return;
      const contentType = pictureType(bytes);
      if (!contentType) { setError(AI_SENTENCES.reference_not_picture!); return; }
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 32768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
      onChange({ contentType, base64: btoa(binary) }); setName(file.name);
    } catch {
      if (current === selection.current) setError(AI_SENTENCES.reference_not_picture!);
    }
  }
  return createElement('div', { className: 'reference-picture' },
    createElement('input', { ref: input, type: 'file', hidden: true, accept: 'image/png,image/jpeg,image/webp,image/gif',
      onChange: (event: ChangeEvent<HTMLInputElement>) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void choose(file); } }),
    createElement('button', { type: 'button', className: 'button--secondary', disabled, 'aria-describedby': error ? id + '-error' : undefined,
      onClick: () => input.current?.click() }, 'Add a picture for reference'),
    image && createElement('span', null, name),
    image && createElement('button', { type: 'button', className: 'button--secondary', disabled,
      onClick: () => { ++selection.current; onChange(undefined); setName(''); setError(''); } }, 'Remove picture'),
    error && createElement('p', { id: id + '-error', role: 'alert' }, error));
}
