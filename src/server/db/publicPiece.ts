// The caller supplies the aliases used for the piece and its artist.
export function publicPieceSql(piece = 'p', artist = 'a', status = "'active'"): string {
  return `${piece}.status = ${status} AND ${piece}.deleted_at IS NULL AND ${artist}.deleted_at IS NULL`;
}
