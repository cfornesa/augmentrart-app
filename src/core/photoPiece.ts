import type { VersionCode } from './versionRules.js';
import type { MediaRef } from './mediaRules.js';

export function photoPiece(fileId: string, altText: string): { code: VersionCode; mediaRefs: MediaRef[] } {
  if (!/^[a-f0-9]{32}$/.test(fileId)) throw new Error('invalid_file_id');
  const alt = altText.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    code: {
      htmlCode: `<div hidden id="augmentrart-settings" data-piece-type="photo" data-drawing="off"></div>
<img id="photo-piece" src="/files/${fileId}" alt="${alt}" style="position:fixed;inset:0;width:100%;height:100%;object-fit:contain">`,
      cssCode: '', generatedCode: '',
    },
    mediaRefs: [{ fileId, intent: '', sortOrder: 0 }],
  };
}

export function changePiecePhoto(code: VersionCode, oldId: string, fileId: string, altText: string): VersionCode {
  const replacement = photoPiece(fileId, altText).code.htmlCode.split('\n')[1]!;
  if (!/^[a-f0-9]{32}$/.test(oldId)) throw new Error('invalid_file_id');
  const pattern = /<img\b[^>]*\bid="photo-piece"[^>]*>/;
  if (!pattern.test(code.htmlCode) || !code.htmlCode.match(pattern)?.[0].includes('/files/' + oldId)) throw new Error('invalid_photo');
  return { ...code, htmlCode: code.htmlCode.replace(pattern, () => replacement) };
}
