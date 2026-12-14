// Plain functions that add one of the artist's files to a piece's code.
type PieceCode = { htmlCode: string; cssCode: string; generatedCode: string };

// Over the middle of the piece, so it shows even above a full-screen template.
const PICTURE_STYLE = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);max-width:60%;max-height:60%;z-index:10';
// Fills the piece, above a full-screen template and below an added picture.
const MODEL_STYLE = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:9';
// The element comes from this app, never from a CDN.
const MODEL_SCRIPT = '<script src="/vendor/model-viewer.min.js"></script>';

// A file name is data: it must not be able to close the attribute or the tag.
function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function insertPicture<T extends PieceCode>(state: T, file: { id: string; name: string }): T {
  const picture = `<img src="/files/${file.id}" alt="${escapeAttribute(file.name)}" style="${PICTURE_STYLE}">`;
  return appendHtml(state, picture);
}

export function insertModel<T extends PieceCode>(state: T, file: { id: string; name: string }): T {
  const model = `<model-viewer src="/files/${file.id}" alt="${escapeAttribute(file.name)}" camera-controls auto-rotate style="${MODEL_STYLE}"></model-viewer>`;
  return appendHtml(state, state.htmlCode.includes(MODEL_SCRIPT) ? model : `${MODEL_SCRIPT}\n${model}`);
}

function appendHtml<T extends PieceCode>(state: T, html: string): T {
  return { ...state, htmlCode: state.htmlCode ? `${state.htmlCode}\n${html}` : html };
}
