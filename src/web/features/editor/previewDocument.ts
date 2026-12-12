import { buildPieceDocument } from '../../../core/pieceDocument';
type EditorState = { htmlCode: string; cssCode: string; generatedCode: string };

export function previewDocument(state: EditorState, title: string): string {
  return buildPieceDocument({ title, version: state });
}
