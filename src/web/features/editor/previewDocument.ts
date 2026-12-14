import { addFileAccess } from '../../../core/fileAccess';
import { buildPieceDocument } from '../../../core/pieceDocument';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };

// `access` maps each of the owner's file ids to that file's own token. The tokens
// exist only in this preview text: the state, and so every save, never holds one.
export function previewDocument(state: EditorState, title: string, access: Record<string, string> = {}): string {
  return buildPieceDocument({ title, version: {
    htmlCode: addFileAccess(state.htmlCode, access),
    cssCode: addFileAccess(state.cssCode, access),
    generatedCode: addFileAccess(state.generatedCode, access),
  } });
}
