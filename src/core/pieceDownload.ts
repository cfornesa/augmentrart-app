// Plain function that puts a piece's media inside its code, for the downloaded copy only.
type PieceCode = { htmlCode: string; cssCode: string; generatedCode: string };
export type InlineFile = { contentType: string; base64: string };

// Only app-relative addresses: the look-behind leaves `https://elsewhere/files/<id>` as written.
// A query string goes with the address, because it cannot follow a data address.
const FILE_ADDRESS = /(?<![A-Za-z0-9._~:\/-])\/files\/([a-f0-9]{32})(?![0-9a-fA-F\/])(?:\?[^\s"'`()<>\\]*)?/g;
const MODEL_SCRIPT_TAG = /<script\b[^>]*?\ssrc\s*=\s*(["'])\/vendor\/model-viewer\.min\.js\1[^>]*>\s*<\/script>/gi;

export function referencedFileIds(code: PieceCode): Set<string> {
  const all = [code.htmlCode, code.cssCode, code.generatedCode].join('\n');
  return new Set(Array.from(all.matchAll(FILE_ADDRESS), (match) => match[1]!));
}

export function usesModelScript(code: PieceCode): boolean {
  return code.htmlCode.search(MODEL_SCRIPT_TAG) !== -1;
}

// `files` must hold only the owner's own live files; any other address stays as written.
export function inlinePieceMedia<T extends PieceCode>(code: T, files: ReadonlyMap<string, InlineFile>, modelScript?: string): T {
  const fill = (text: string) => text.replace(FILE_ADDRESS, (address, id: string) => {
    const file = files.get(id);
    return file ? `data:${file.contentType};base64,${file.base64}` : address;
  });
  let htmlCode = fill(code.htmlCode);
  if (modelScript !== undefined) {
    const inline = `<script>${modelScript.replace(/<\/script/gi, '<\\/script')}</script>`;
    htmlCode = htmlCode.replace(MODEL_SCRIPT_TAG, () => inline);
  }
  return { ...code, htmlCode, cssCode: fill(code.cssCode), generatedCode: fill(code.generatedCode) };
}
