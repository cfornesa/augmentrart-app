import { issueFileToken } from '../fileToken.js';
import { isGalleryAtmosphere, type GalleryAtmosphere } from '../../core/galleryAtmosphere.js';
import { readSetting } from '../../core/pieceRegistry.js';
import { publicPieceSql } from './publicPiece.js';
import { roomIncluded } from '../../core/roomInclusion.js';
import { storePool } from './pool.js';
import { Pool } from 'pg';
import { loveCountSql } from './reactionStore.js';
import type { Artist, Piece, PieceVersion } from '../../core/piece.js';

export interface PieceListItem {
  slug: string;
  title: string;
  description: string;
  artist: Pick<Artist, 'slug' | 'name'>;
  updatedAt: string;
  loveCount?: number;
  thumbnailUrl: string | null;
}

export interface PiecePage {
  slug: string;
  title: string;
  description: string;
  artist: Pick<Artist, 'slug' | 'name'>;
  version: PieceVersion & { prompt?: string };
  loveCount?: number;
  forkSource?: { title: string; slug: string | null };
}

export interface ArtistPage {
  artist: Artist & { photoUrl: string | null; accent: string | null; atmosphere?: GalleryAtmosphere | null; atmosphereUrl?: string | null };
  pieces: PieceListItem[];
  hasMore?: boolean;
}

export interface PieceList {
  pieces: PieceListItem[];
  total: number;
}

export interface Store {
  getOwnedAtmosphere?(artistId: number, slug: string): Promise<{ atmosphere: GalleryAtmosphere | null } | null>;
  setOwnedAtmosphere?(artistId: number, slug: string, value: GalleryAtmosphere | null): Promise<boolean>;
  listPublicPieces(limit: number, offset: number, platformRoom?: boolean): Promise<PieceList>;
  getPublicPieceBySlug(slug: string): Promise<PiecePage | null>;
  getArtistWithPublicPieces(slug: string, limit?: number, offset?: number): Promise<ArtistPage | null>;
}

type PieceRow = {
  slug: string; title: string; description: string; artist_slug: string; artist_name: string;
  fork_source_title: string | null; fork_source_slug: string | null; source_live_slug: string | null;
  version_id: number; love_count: number; updated_at: Date; version_number: number; html_code: string; css_code: string; generated_code: string; thumbnail_file_id: string | null;
};

const PUBLIC_PIECE = `
  SELECT p.slug, p.title, p.description, p.updated_at, p.fork_source_title, p.fork_source_slug,
         (SELECT s.slug FROM pieces s JOIN artists sa ON sa.id=s.artist_id
          WHERE s.id=p.fork_source_id AND s.status='active' AND s.deleted_at IS NULL AND sa.deleted_at IS NULL) AS source_live_slug, ${loveCountSql('piece')} AS love_count,
         a.slug AS artist_slug, a.name AS artist_name,
         v.id AS version_id, v.version_number, v.html_code, v.css_code, v.generated_code, v.thumbnail_file_id
  FROM pieces p
  JOIN artists a ON a.id = p.artist_id
  JOIN piece_versions v ON v.id = p.current_version_id
  WHERE ${publicPieceSql()}`;

function toListItem(row: PieceRow): PieceListItem {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    artist: { slug: row.artist_slug, name: row.artist_name },
    updatedAt: row.updated_at.toISOString(),
    loveCount: row.love_count,
    thumbnailUrl: row.thumbnail_file_id ? `/files/${row.thumbnail_file_id}` : null,
  };
}

function toPiecePage(row: PieceRow): PiecePage {
  return {
    ...toListItem(row),
    ...(row.fork_source_title ? {forkSource:{title:row.fork_source_title,slug:row.source_live_slug ?? null}} : {}),
    version: {
      versionNumber: row.version_number,
      htmlCode: row.html_code,
      cssCode: row.css_code,
      generatedCode: row.generated_code,
    },
  };
}

export class PostgresStore implements Store {
  constructor(private readonly pool: Pool) {}

  async getOwnedAtmosphere(artistId: number, slug: string) {
    const result = await this.pool.query<{ atmosphere: unknown }>(
      'SELECT atmosphere FROM artists WHERE id = $1 AND slug = $2 AND deleted_at IS NULL', [artistId, slug]);
    const row = result.rows[0];
    return row ? { atmosphere: isGalleryAtmosphere(row.atmosphere) ? row.atmosphere : null } : null;
  }

  async setOwnedAtmosphere(artistId: number, slug: string, value: GalleryAtmosphere | null) {
    if (value !== null && !isGalleryAtmosphere(value)) return false;
    const result = await this.pool.query(
      `UPDATE artists SET atmosphere = $3::jsonb WHERE id = $1 AND slug = $2 AND deleted_at IS NULL
       AND ($3::jsonb IS NULL OR EXISTS (SELECT 1 FROM files WHERE id = $4 AND artist_id = $1 AND role = 'audio' AND deleted_at IS NULL))`,
      [artistId, slug, value ? JSON.stringify(value) : null, value?.fileId ?? null]);
    return result.rowCount === 1;
  }

  async listPublicPieces(limit: number, offset: number, platformRoom = false): Promise<PieceList> {
    if (platformRoom) {
      const result = await this.pool.query<PieceRow>(`${PUBLIC_PIECE} ORDER BY p.updated_at DESC, p.slug ASC`);
      const included = result.rows.filter(row => roomIncluded(row.html_code));
      return { pieces: included.slice(offset, offset + limit).map(toListItem), total: included.length };
    }
    const [items, count] = await Promise.all([
      this.pool.query<PieceRow>(`${PUBLIC_PIECE} ORDER BY p.updated_at DESC, p.slug ASC LIMIT $1 OFFSET $2`, [limit, offset]),
      this.pool.query<{ total: string }>(`SELECT COUNT(*) AS total FROM pieces p JOIN artists a ON a.id = p.artist_id WHERE ${publicPieceSql()} AND p.current_version_id IS NOT NULL`),
    ]);
    return { pieces: items.rows.map(toListItem), total: Number(count.rows[0]?.total ?? 0) };
  }

  async getPublicPieceBySlug(slug: string): Promise<PiecePage | null> {
    const result = await this.pool.query<PieceRow>(`${PUBLIC_PIECE} AND p.current_version_id IS NOT NULL AND p.slug = $1 LIMIT 1`, [slug]);
    const row = result.rows[0];
    if (!row) return null;
    const page = toPiecePage(row);
    if (readSetting(row.html_code, 'public-creative-prompt') === 'on') {
      const prompt = await this.pool.query<{ prompt: string | null }>(
        'SELECT prompt FROM piece_versions WHERE id = $1', [row.version_id],
      );
      if (prompt.rows[0]?.prompt) page.version.prompt = prompt.rows[0].prompt;
    }
    return page;
  }

  async getArtistWithPublicPieces(slug: string, limit = 24, offset = 0): Promise<ArtistPage | null> {
    const artistResult = await this.pool.query<Artist & { photoUrl: string | null; accent: string | null; atmosphere: unknown; audio_id: string | null }>(
      `SELECT slug, name, bio, CASE WHEN photo_public THEN photo_url ELSE NULL END AS "photoUrl", accent, atmosphere,
       (SELECT id FROM files WHERE id = artists.atmosphere->>'fileId' AND artist_id = artists.id AND role = 'audio' AND deleted_at IS NULL) AS audio_id
       FROM artists WHERE slug = $1 AND deleted_at IS NULL LIMIT 1`, [slug],
    );
    const artist = artistResult.rows[0];
    if (!artist) return null;

    const pieces = await this.pool.query<PieceRow>(
      `${PUBLIC_PIECE} AND p.current_version_id IS NOT NULL AND a.slug = $1 ORDER BY p.updated_at DESC, p.slug ASC LIMIT $2 OFFSET $3`, [slug, limit + 1, offset],
    );
    const { audio_id, atmosphere, ...profile } = artist;
    const setting = isGalleryAtmosphere(atmosphere) && audio_id ? atmosphere : null;
    const secret = process.env.CLERK_SECRET_KEY;
    const atmosphereUrl = setting && secret ? `/files/${setting.fileId}?access=${encodeURIComponent(issueFileToken(setting.fileId, secret))}` : null;
    return { artist: { ...profile, ...(setting ? { atmosphere: setting, atmosphereUrl } : {}) }, pieces: pieces.rows.slice(0, limit).map(toListItem), hasMore: pieces.rows.length > limit };
  }
}

export function createPostgresStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the Postgres store');
  return new PostgresStore(storePool(databaseUrl));
}
