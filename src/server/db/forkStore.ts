import type { Pool } from 'pg';
import { readSetting } from '../../core/pieceRegistry.js';
import { validAdditions, additionFileIds, type AdditionRecord } from '../../core/pieceAdditions.js';
import { validDrawingData, type DrawingData } from '../../core/photoDrawingSession.js';
import { photoFileId, validDrawingPng } from './photoDrawingRules.js';
import { writePieceVersion } from './editorStore.js';
import { makePieceSlug, resolvePieceTitle } from '../../core/pieceRules.js';
import type { MediaRef } from '../../core/mediaRules.js';
import { makeFileId, makeObjectName, type FileStorage } from '../storage/fileStorage.js';

type LocalDrawing = DrawingData & { base: string | null; png?: string };
type Input = { record?: AdditionRecord | null; drawing?: LocalDrawing | null };
type Source = { id: number; artist_id: number; title: string; slug: string; html_code: string; css_code: string; generated_code: string; media_refs: MediaRef[]; library: string };
type File = { id: string; artist_id: number; object_name: string; role: string; content_type: string; size_bytes: number; original_name: string; title: string | null; alt_text: string | null; description: string };
const idsInCode = (s: string) => [...s.matchAll(/\/files\/([a-f0-9]{32})(?![a-f0-9])/g)].map(m => m[1]!);
function image(value: unknown): Buffer | null {
  if (typeof value !== 'string' || value.length > 2796204 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const bytes = Buffer.from(value, 'base64');
  return validDrawingPng(bytes) ? bytes : null;
}
export function forkInput(value: unknown): Input | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { record, drawing } = value as Input;
  if (record != null && !validAdditions(record)) return null;
  if (drawing != null && (!validDrawingData(drawing) ||
      (drawing.base !== null && !image(drawing.base)) ||
      (drawing.png !== undefined && !image(drawing.png)))) return null;
  return { record, drawing };
}
export class ForkStore {
  constructor(private readonly pool: Pool, private readonly storage: FileStorage) {}
  async fork(slug: string, artist: number, input: Input): Promise<{ slug: string } | 'not_found' | 'fork_disabled' | 'invalid_viewer_state'> {
    const c = await this.pool.connect();
    const written: string[] = [];
    let committed = false;
    try {
      await c.query('BEGIN');
      const source = (await c.query<Source>(`SELECT p.id,p.artist_id,p.title,p.slug,p.library,v.html_code,v.css_code,v.generated_code,v.media_refs
        FROM pieces p JOIN artists a ON a.id=p.artist_id JOIN piece_versions v ON v.id=p.current_version_id
        WHERE p.slug=$1 AND p.status='active' AND p.deleted_at IS NULL AND a.deleted_at IS NULL AND v.deleted_at IS NULL
        FOR SHARE OF p`, [slug])).rows[0];
      if (!source) return 'not_found';
      if (readSetting(source.html_code, 'forking') !== 'on') return 'fork_disabled';
      const photo = readSetting(source.html_code, 'piece-type') === 'photo';
      if ((input.drawing && !photo) || (input.record && photo)) return 'invalid_viewer_state';
      const saved = (await c.query<{ record: AdditionRecord }>('SELECT record FROM piece_additions WHERE piece_id=$1', [source.id])).rows[0]?.record;
      const record = input.record ?? saved;
      if (record && !validAdditions(record)) return 'invalid_viewer_state';
      const code = { htmlCode: source.html_code, cssCode: source.css_code, generatedCode: source.generated_code };
      const originalIds = new Set([...idsInCode(source.html_code + source.css_code + source.generated_code),
        ...source.media_refs.map(r => r.fileId), ...additionFileIds(saved)]);
      const wanted = [...new Set([...idsInCode(source.html_code + source.css_code + source.generated_code), ...source.media_refs.map(r=>r.fileId), ...additionFileIds(record)])];
      const files = wanted.length ? (await c.query<File>(`SELECT id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,description
        FROM files WHERE id=ANY($1::text[]) AND deleted_at IS NULL AND artist_id=ANY($2::int[]) FOR SHARE`,
        [wanted, [source.artist_id, artist]])).rows : [];
      if (files.length !== wanted.length || files.some(f => f.artist_id !== artist && !originalIds.has(f.id))) return 'invalid_viewer_state';
      await c.query('SELECT id FROM artists WHERE id=$1 AND deleted_at IS NULL FOR UPDATE', [artist]);
      const titles = (await c.query<{title:string}>('SELECT title FROM pieces WHERE artist_id=$1 AND deleted_at IS NULL', [artist])).rows.map(r=>r.title);
      const title = resolvePieceTitle(('Fork of ' + source.title).slice(0,80), titles, false);
      if (!('title' in title)) throw new Error('title');
      // Slugs are globally unique. Serialize forks while choosing a free address.
      await c.query("SELECT pg_advisory_xact_lock(hashtext('piece fork slug'))");
      let n=1, nextSlug=makePieceSlug(title.title,n);
      while ((await c.query('SELECT 1 FROM pieces WHERE slug=$1',[nextSlug])).rowCount) nextSlug=makePieceSlug(title.title,++n);
      const map = new Map<string,string>();
      for (const file of files) {
        if (file.artist_id === artist) { map.set(file.id,file.id); continue; }
        const id=makeFileId(), ext=file.object_name.split('.').pop() ?? 'bin';
        const object=makeObjectName(artist,id,ext);
        const chunks: Buffer[]=[];
        for await (const chunk of await this.storage.read(file.object_name)) chunks.push(Buffer.from(chunk));
        // Track before put so a partial upload is cleaned up on failure.
        written.push(object);
        await this.storage.put(object,Buffer.concat(chunks));
        await c.query(`INSERT INTO files(id,artist_id,object_name,role,content_type,size_bytes,original_name,title,alt_text,description,confirmed_at)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())`,
          [id,artist,object,file.role,file.content_type,file.size_bytes,file.original_name,file.title,file.alt_text,file.description]);
        map.set(file.id,id);
      }
      const rewrite = (s:string) => s.replace(/[a-f0-9]{32}/g, id => map.get(id) ?? id);
      const id = (await c.query<{id:number}>(`INSERT INTO pieces(slug,artist_id,title,status,library,fork_source_id,fork_source_title,fork_source_slug)
        VALUES($1,$2,$3,'draft',$4,$5,$6,$7) RETURNING id`,
        [nextSlug,artist,title.title,source.library,source.id,source.title,source.slug])).rows[0]!.id;
      await writePieceVersion(c,id,null,{htmlCode:rewrite(code.htmlCode),cssCode:rewrite(code.cssCode),generatedCode:rewrite(code.generatedCode)},
        undefined,null,source.media_refs.map(r=>({...r,fileId:map.get(r.fileId) ?? r.fileId})));
      if (record) {
        const copied = {...record,objects:record.objects.map(o=>o.fileId ? {...o,fileId:map.get(o.fileId) ?? o.fileId} : o)};
        await c.query('INSERT INTO piece_additions(piece_id,record,revision,artist_id) VALUES($1,$2,1,$3)',[id,JSON.stringify(copied),artist]);
      }
      const photoId=photoFileId(source.html_code);
      if (photo && photoId) {
        const newPhoto=map.get(photoId);
        if (!newPhoto) throw new Error('missing_photo');
        if (input.drawing) {
          const d=input.drawing;
          await c.query(`INSERT INTO photo_drawings(piece_id,photo_file_id,png,revision,artist_id,marks,base_png,base_erase,base_hidden,
            background_colour,background_opacity,base_transform,layer_layout)
            VALUES($1,$2,$3,1,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
            [id,newPhoto,image(d.png) ?? Buffer.alloc(0),artist,JSON.stringify(d.marks),image(d.base),JSON.stringify(d.baseErase),
             d.baseHidden,d.background.colour,d.background.opacity,d.baseTransform ? JSON.stringify(d.baseTransform) : null,
             JSON.stringify({baseRemoved:d.baseRemoved,folders:d.folders,layerOrder:d.layerOrder,baseFolderId:d.baseFolderId,baseOpacity:d.baseOpacity,rootOrder:d.rootOrder})]);
        } else {
          await c.query(`INSERT INTO photo_drawings(piece_id,photo_file_id,png,revision,artist_id,marks,base_png,base_erase,base_hidden,
            background_colour,background_opacity,base_transform,layer_layout)
            SELECT $1,$2,png,1,$3,marks,base_png,base_erase,base_hidden,background_colour,background_opacity,base_transform,layer_layout
            FROM photo_drawings WHERE piece_id=$4 AND photo_file_id=$5`,[id,newPhoto,artist,source.id,photoId]);
        }
      }
      await c.query('COMMIT');
      committed=true;
      return {slug:nextSlug};
    } finally {
      if (!committed) {
        await c.query('ROLLBACK');
        for (const object of written) await this.storage.remove(object).catch(()=>{});
      }
      c.release();
    }
  }
}
