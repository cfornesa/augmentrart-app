import type { Pool } from 'pg';

export type DownloadCandidate = { slug: string; title: string; status: 'draft' | 'active' | 'archived'; artistId: number };
export type DownloadStore = { listCandidates(ownerId: number, collection?: boolean): Promise<DownloadCandidate[]> };

export class PostgresDownloadStore implements DownloadStore {
  constructor(private readonly pool: Pool) {}
  async listCandidates(ownerId: number, collection = false): Promise<DownloadCandidate[]> {
    // Other artists contribute public titles only; their code is never read.
    const result = await this.pool.query<{ slug: string; title: string; status: DownloadCandidate['status']; artistId: number }>(
      `SELECT p.slug, p.title, p.status, p.artist_id AS "artistId"
       FROM pieces p JOIN artists a ON a.id=p.artist_id
       WHERE (p.artist_id=$1 OR ($2::boolean AND p.status='active')) AND p.deleted_at IS NULL AND a.deleted_at IS NULL
       ORDER BY p.updated_at DESC, p.slug ASC`, [ownerId, collection]);
    return result.rows;
  }
}
