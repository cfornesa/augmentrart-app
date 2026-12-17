export type PieceStatus = 'draft' | 'active' | 'archived';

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
