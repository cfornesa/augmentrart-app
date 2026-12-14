// Plain functions that add one of the artist's files to a piece's code.
type PieceCode = { htmlCode: string; cssCode: string; generatedCode: string };

// Over the middle of the piece, so it shows even above a full-screen template.
const PICTURE_STYLE = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);max-width:60%;max-height:60%;z-index:10';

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
  return { ...state, htmlCode: state.htmlCode ? `${state.htmlCode}\n${picture}` : picture };
}
