export const PIECE_STATUSES = ['draft', 'active', 'archived'] as const;

export type PieceStatus = (typeof PIECE_STATUSES)[number];

export interface Artist {
  slug: string;
  name: string;
  bio: string;
  deletedAt?: string | null;
}

export interface PieceVersion {
  versionNumber: number;
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
}

export interface Piece {
  slug: string;
  title: string;
  description: string;
  artist: Artist;
  status: PieceStatus;
  currentVersion: PieceVersion | null;
  deletedAt?: string | null;
}

export function isPublicPiece(piece: Piece): boolean {
  return piece.status === 'active' && piece.currentVersion !== null
    && !piece.deletedAt && !piece.artist.deletedAt;
}
