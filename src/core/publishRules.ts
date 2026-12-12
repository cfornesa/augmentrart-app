import type { PieceStatus } from './piece.js';

export function isAllowedStatusMove(from: PieceStatus, to: unknown): to is PieceStatus {
  return (from === 'draft' && (to === 'active' || to === 'archived'))
    || (from === 'active' && (to === 'draft' || to === 'archived'))
    || (from === 'archived' && to === 'draft');
}

export function canPublish(currentVersionId: number | null): boolean {
  return currentVersionId !== null;
}

export function isValidDescription(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 1000;
}
