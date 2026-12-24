import { publicPieceSql } from './publicPiece.js';
import { storePool } from './pool.js';
import { Pool } from 'pg';

export type StoredFileRole = 'image' | 'model' | 'audio';
export type StoredFileContentType = 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp' | 'model/gltf-binary' | 'model/gltf+json' | 'audio/mpeg' | 'audio/wav' | 'audio/ogg';

export type FileRecord = {
  id: string;
  artistId: number;
  objectName: string;
  role: StoredFileRole;
  contentType: StoredFileContentType;
  sizeBytes: number;
  originalName: string;
  createdAt: string;
  title?: string | null;
  altText?: string | null;
  confirmedAt?: string | null;
};

export type NewFileRecord = Omit<FileRecord, 'createdAt' | 'title' | 'altText' | 'confirmedAt'>;
export type UsedInPiece = { slug: string; title: string; status: 'draft' | 'active' | 'archived' };
export type ListedFile = FileRecord & { usedIn: UsedInPiece[] };
export type LibraryQuery = {
  kind?: StoredFileRole | 'image,model';
  state?: 'ready' | 'draft';
  q?: string;
  sort?: 'date' | 'name' | 'size';
  offset?: number;
};
export const LIBRARY_PAGE_SIZE = 24;

export interface FileStore {
  insert(file: NewFileRecord): Promise<FileRecord>;
  confirm(id: string, artistId: number, title: string, altText: string): Promise<FileRecord | null>;
  listLiveForArtist(artistId: number): Promise<ListedFile[]>;
  listLibrary(artistId: number, query: LibraryQuery): Promise<{ files: ListedFile[]; total: number }>;
  softDelete(id: string, artistId: number): Promise<boolean>;
  findLiveForLiveArtist(id: string): Promise<FileRecord | null>;
  findForServing(id: string): Promise<{ file: FileRecord; isPublic: boolean } | null>;
}

type FileRow = {
  id: string; artist_id: number; object_name: string; role: StoredFileRole;
  content_type: StoredFileContentType; size_bytes: number; original_name: string; created_at: Date; title: string | null; alt_text: string | null; confirmed_at: Date | null;
};

const fileColumns = 'id, artist_id, object_name, role, content_type, size_bytes, original_name, created_at, title, alt_text, confirmed_at';
const joinedFileColumns = 'f.id, f.artist_id, f.object_name, f.role, f.content_type, f.size_bytes, f.original_name, f.created_at, f.title, f.alt_text, f.confirmed_at';

function toFileRecord(row: FileRow): FileRecord {
  return {
    id: row.id, artistId: row.artist_id, objectName: row.object_name,
    role: row.role, contentType: row.content_type, sizeBytes: row.size_bytes,
    originalName: row.original_name, createdAt: row.created_at.toISOString(),
    title: row.title, altText: row.alt_text, confirmedAt: row.confirmed_at?.toISOString() ?? null,
  };
}

export class PostgresFileStore implements FileStore {
  constructor(private readonly pool: Pool) {}

  async insert(file: NewFileRecord): Promise<FileRecord> {
    const result = await this.pool.query<FileRow>(
      `INSERT INTO files (id, artist_id, object_name, role, content_type, size_bytes, original_name)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${fileColumns}`,
      [file.id, file.artistId, file.objectName, file.role, file.contentType, file.sizeBytes, file.originalName],
    );
    return toFileRecord(result.rows[0]!);
  }

  async confirm(id: string, artistId: number, title: string, altText: string): Promise<FileRecord | null> {
    const result = await this.pool.query<FileRow>(
      `UPDATE files SET title = $3, alt_text = $4, confirmed_at = COALESCE(confirmed_at, NOW())
       WHERE id = $1 AND artist_id = $2 AND deleted_at IS NULL AND role IN ('image', 'model')
       AND EXISTS (SELECT 1 FROM artists WHERE id = $2 AND deleted_at IS NULL)
       RETURNING ${fileColumns}`, [id, artistId, title, altText],
    );
    return result.rows[0] ? toFileRecord(result.rows[0]) : null;
  }

  async listLiveForArtist(artistId: number): Promise<ListedFile[]> {
    // Existing callers remain on the legacy response until the picker migration.
    const files: ListedFile[] = [];
    let total = 0;
    do {
      const page = await this.listLibrary(artistId, { offset: files.length });
      total = page.total;
      files.push(...page.files);
      if (!page.files.length) break;
    } while (files.length < total);
    return files.reverse();
  }

  async listLibrary(artistId: number, query: LibraryQuery): Promise<{ files: ListedFile[]; total: number }> {
    const order = {
      date: 'f.created_at DESC, f.id DESC',
      name: "lower(COALESCE(NULLIF(f.title, ''), f.original_name)) ASC, f.id ASC",
      size: 'f.size_bytes DESC, f.id ASC',
    }[query.sort ?? 'date'];
    const kinds = query.kind === 'image,model' ? ['image', 'model'] : query.kind ? [query.kind] : null;
    const search = query.q ? `%${query.q.replace(/[!%_]/g, '!$&')}%` : null;
    const result = await this.pool.query<FileRow & { used_in: UsedInPiece[]; total: string }>(
      `WITH filtered AS (
         SELECT ${joinedFileColumns} FROM files f
         WHERE f.artist_id = $1 AND f.deleted_at IS NULL
           AND EXISTS (SELECT 1 FROM artists a WHERE a.id = f.artist_id AND a.deleted_at IS NULL)
           AND NOT EXISTS (SELECT 1 FROM piece_versions v WHERE v.thumbnail_file_id = f.id)
           AND ($2::text[] IS NULL OR f.role = ANY($2))
           AND ($3::text IS NULL OR CASE WHEN f.role = 'audio' OR f.confirmed_at IS NOT NULL THEN 'ready' ELSE 'draft' END = $3)
           AND ($4::text IS NULL OR f.title ILIKE $4 ESCAPE '!' OR f.original_name ILIKE $4 ESCAPE '!' OR f.alt_text ILIKE $4 ESCAPE '!')
       ), page AS (
         SELECT * FROM filtered f ORDER BY ${order} LIMIT ${LIBRARY_PAGE_SIZE} OFFSET $5
       )
       SELECT f.*, counts.total, COALESCE((
         SELECT json_agg(json_build_object('slug', p.slug, 'title', p.title, 'status', p.status) ORDER BY p.slug)
         FROM pieces p JOIN piece_versions v ON v.id = p.current_version_id
         WHERE p.artist_id = f.artist_id AND p.deleted_at IS NULL
           AND (v.media_refs @> jsonb_build_array(jsonb_build_object('fileId', f.id))
             OR v.html_code ~ ('/files/' || f.id || '([^0-9a-fA-F]|$)')
             OR v.css_code ~ ('/files/' || f.id || '([^0-9a-fA-F]|$)')
             OR v.generated_code ~ ('/files/' || f.id || '([^0-9a-fA-F]|$)'))
       ), '[]'::json) AS used_in
       FROM (SELECT count(*) AS total FROM filtered) counts
       LEFT JOIN page f ON true ORDER BY ${order}`,
      [artistId, kinds, query.state ?? null, search, query.offset ?? 0],
    );
    return { total: Number(result.rows[0]!.total), files: result.rows.filter(row => row.id !== null)
      .map(row => ({ ...toFileRecord(row), usedIn: row.used_in ?? [] })) };
  }

  async softDelete(id: string, artistId: number): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE files SET deleted_at = NOW() WHERE id = $1 AND artist_id = $2 AND deleted_at IS NULL
       AND NOT EXISTS (SELECT 1 FROM piece_versions v WHERE v.thumbnail_file_id = files.id)
       AND EXISTS (SELECT 1 FROM artists WHERE id = $2 AND deleted_at IS NULL)`, [id, artistId],
    );
    return result.rowCount === 1;
  }

  async findLiveForLiveArtist(id: string): Promise<FileRecord | null> {
    const result = await this.pool.query<FileRow>(
      `SELECT ${joinedFileColumns} FROM files f JOIN artists a ON a.id = f.artist_id
       WHERE f.id = $1 AND f.deleted_at IS NULL AND a.deleted_at IS NULL LIMIT 1`, [id],
    );
    return result.rows[0] ? toFileRecord(result.rows[0]) : null;
  }

  async findForServing(id: string): Promise<{ file: FileRecord; isPublic: boolean } | null> {
    const result = await this.pool.query<FileRow & { is_public: boolean }>(
      `SELECT ${joinedFileColumns}, EXISTS (
         SELECT 1 FROM pieces p JOIN piece_versions v ON v.id = p.current_version_id JOIN artists a ON a.id = p.artist_id
         WHERE p.artist_id = f.artist_id AND ${publicPieceSql()}
           AND (v.thumbnail_file_id = f.id OR (
             NOT EXISTS (SELECT 1 FROM piece_versions tv WHERE tv.thumbnail_file_id = f.id)
             AND (v.html_code ~ $2 OR v.css_code ~ $2 OR v.generated_code ~ $2)))
       ) AS is_public
       FROM files f JOIN artists a ON a.id = f.artist_id
       WHERE f.id = $1 AND f.deleted_at IS NULL AND a.deleted_at IS NULL LIMIT 1`,
      [id, `/files/${id}([^0-9a-fA-F]|$)`],
    );
    const row = result.rows[0];
    return row ? { file: toFileRecord(row), isPublic: row.is_public } : null;
  }
}

export function createPostgresFileStore(databaseUrl: string | Pool | undefined = process.env.DATABASE_URL): PostgresFileStore {
  if (!databaseUrl) throw new Error('DATABASE_URL is required to create the file store');
  return new PostgresFileStore(storePool(databaseUrl));
}
