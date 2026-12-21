export type ExhibitPosition = { x: number; z: number };
export type ExhibitSlot = ExhibitPosition & { id: string };

export function exhibitSlots(pieces: readonly ExhibitSlot[], viewerPosition: ExhibitPosition, width: number) {
  const budget = width < 768 ? 1 : width < 1200 ? 2 : 3;
  const distance = (p: ExhibitSlot) => (p.x - viewerPosition.x) ** 2 + (p.z - viewerPosition.z) ** 2;
  const ranked = pieces.map((piece, order) => ({ piece, order, distance: distance(piece) }))
    .sort((a, b) => a.distance - b.distance || a.order - b.order);
  const live = ranked.slice(0, budget).map(({ piece }) => piece.id);
  const selected = new Set(live);
  return { live, resting: pieces.filter(piece => !selected.has(piece.id)).map(piece => piece.id) };
}

// Distance in room CSS pixels, measured from the visitor to the wall slot.
export const APPROACH_DISTANCE = 800;
export function withinApproach(slot: ExhibitPosition, visitor: ExhibitPosition) {
  return (slot.x - visitor.x) ** 2 + (slot.z - visitor.z) ** 2 <= APPROACH_DISTANCE ** 2;
}
