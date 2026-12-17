import type { PieceVersion } from './piece.js';
import { CLICK_HELPER_SCRIPT } from './clickHelper.js';
import { THUMBNAIL_CAPTURE_SCRIPT } from './thumbnailCapture.js';

export interface PieceDocumentInput {
  title: string;
  thumbnailCapture?: boolean;
  version: Pick<PieceVersion, 'htmlCode' | 'cssCode' | 'generatedCode'>;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function neutralizeClosingTag(code: string, tagName: 'script' | 'style'): string {
  return code.replace(new RegExp(`</${tagName}`, 'gi'), `<\\/${tagName}`);
}

const errorReporter = `
<script>
  window.addEventListener('error', function () {
    window.parent.postMessage({ type: 'augmentrart:piece-error' }, '*');
  });
  window.addEventListener('unhandledrejection', function () {
    window.parent.postMessage({ type: 'augmentrart:piece-error' }, '*');
  });
</script>`;

export function buildPieceDocument({ title, version, thumbnailCapture }: PieceDocumentInput): string {
  const cssCode = neutralizeClosingTag(version.cssCode, 'style');
  const generatedCode = neutralizeClosingTag(version.generatedCode, 'script');

  return `<!doctype html>
<html lang="en">
<head>${thumbnailCapture ? `
  <script>${THUMBNAIL_CAPTURE_SCRIPT}</script>` : ''}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>html,body{margin:0;min-height:100%;}*{box-sizing:border-box;}${cssCode}</style>
</head>
<body>
${version.htmlCode}
${errorReporter}<script>${CLICK_HELPER_SCRIPT}</script>
<script>${generatedCode}</script>
</body>
</html>`;
}
