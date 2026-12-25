import { ROOM_FRAMES, ROOM_LOOK_DEFAULTS, validRoomLook, type RoomLook } from '../../../core/roomLook.js';
import { useAuth } from '@clerk/react';
import { useEffect, useState, type ComponentType } from 'react';
import { Link } from 'react-router';

type AdminArtist = { slug: string; name: string; deleted: boolean; directoryListed: boolean; pieceCount: number };
type AdminPiece = { slug: string; title: string; artist: { slug: string; name: string; deleted: boolean }; status: 'draft' | 'active' | 'archived'; deleted: boolean };
type AdminPost = { slug: string; title: string; artist: { slug: string; name: string; deleted: boolean }; status: 'draft' | 'published'; deleted: boolean };
function isAdminApiError(error: unknown): error is Error & { status: number } {
  return error instanceof Error && 'status' in error && typeof error.status === 'number';
}

type AdminApi = {
  getRoomLook(token: string): Promise<RoomLook>;
  saveRoomLook(token: string, look: RoomLook): Promise<RoomLook>;
  check(token?: string): Promise<{ admin: true }>;
  lists(token: string): Promise<{ artists: AdminArtist[]; pieces: AdminPiece[]; posts: AdminPost[] }>;
  setPostDeleted(token: string, slug: string, deleted: boolean): Promise<AdminPost>;
  setArtistDeleted(token: string, slug: string, deleted: boolean): Promise<AdminArtist>;
  setPieceDeleted(token: string, slug: string, deleted: boolean): Promise<AdminPiece>;
};
type Pending = { kind: 'artist'; row: AdminArtist } | { kind: 'piece'; row: AdminPiece } | { kind: 'post'; row: AdminPost };
type BackfillResult = { saved: number; skipped: number; failures: { title: string; cause: string }[]; stoppedEarly?: true };
type ThumbnailTokenSource = (options?: { skipCache: boolean }) => Promise<string | null>;

function NotFound() {
  return <main className="admin page-shell"><p>We could not find that.</p><Link className="button--secondary" to="/">Back to AugmentrART</Link></main>;
}

export default function AdminPage({ api, backfill, SkyEditor }: {
  api: AdminApi;
  backfill: (source: ThumbnailTokenSource) => Promise<BackfillResult>;
  SkyEditor?: ComponentType;
}) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [look, setLook] = useState<RoomLook>(ROOM_LOOK_DEFAULTS);
  const [lookStatus, setLookStatus] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [checked, setChecked] = useState(false);
  const [artists, setArtists] = useState<AdminArtist[]>([]);
  const [pieces, setPieces] = useState<AdminPiece[]>([]);
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [postFilter, setPostFilter] = useState('');
  const [artistFilter, setArtistFilter] = useState('');
  const [pieceFilter, setPieceFilter] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [backfillResult, setBackfillResult] = useState<BackfillResult | null>(null);
  const [backfillFailures, setBackfillFailures] = useState<{ title: string; cause: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    let live = true;
    void (async () => {
      try {
        const token = isSignedIn ? await getToken() : undefined;
        await api.check(token ?? undefined);
        if (!token) throw Object.assign(new Error('unauthorized'), { status: 401 });
        const [result, savedLook] = await Promise.all([api.lists(token), api.getRoomLook(token)]);
        if (live) { setLook(savedLook); setArtists(result.artists); setPieces(result.pieces); setPosts(result.posts); setAuthorized(true); }
      } catch (error) {
        if (live) {
          if (!isAdminApiError(error) || ![401, 403, 503].includes(error.status)) setFailed(true);
          setAuthorized(false);
        }
      } finally { if (live) setChecked(true); }
    })();
    return () => { live = false; };
  }, [api, getToken, isLoaded, isSignedIn]);

  async function saveLook() {
    if (!validRoomLook(look)) return;
    setBusy(true); setLookStatus('');
    try {
      const token = await getToken();
      if (!token) throw new Error('unauthorized');
      setLook(await api.saveRoomLook(token, look));
      setLookStatus('Room look saved.');
    } catch { setLookStatus('Could not save the room look. Try again.'); }
    finally { setBusy(false); }
  }

  async function fillThumbnails() {
    setBusy(true); setFailed(false); setBackfillResult(null); setBackfillFailures([]);
    try {
      const token = await getToken();
      if (!token) throw new Error('unauthorized');
      const result = await backfill(getToken);
      setBackfillResult(result);
      setBackfillFailures(result.failures);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  async function confirmChange() {
    if (!pending) return;
    setBusy(true); setFailed(false);
    try {
      const token = await getToken();
      if (!token) throw Object.assign(new Error('unauthorized'), { status: 401 });
      const deleted = !pending.row.deleted;
      if (pending.kind === 'artist') {
        const updated = await api.setArtistDeleted(token, pending.row.slug, deleted);
        setArtists((rows) => rows.map((row) => row.slug === updated.slug ? updated : row));
      } else if (pending.kind === 'post') {
        const updated = await api.setPostDeleted(token, pending.row.slug, deleted);
        setPosts((rows) => rows.map((row) => row.slug === updated.slug ? updated : row));
      } else {
        const updated = await api.setPieceDeleted(token, pending.row.slug, deleted);
        setPieces((rows) => rows.map((row) => row.slug === updated.slug ? updated : row));
      }
      setPending(null);
    } catch (error) {
      if (isAdminApiError(error) && [401, 403, 503].includes(error.status)) setAuthorized(false);
      else setFailed(true);
      setPending(null);
    } finally { setBusy(false); }
  }

  if (!isLoaded || !checked) return <main className="admin page-shell"><p role="status">Loading</p></main>;
  if (!authorized) return <NotFound />;
  const normalized = (value: string) => value.trim().toLocaleLowerCase();
  const artistRows = artists.filter((artist) => `${artist.name} ${artist.slug}`.toLocaleLowerCase().includes(normalized(artistFilter)));
  const pieceRows = pieces.filter((piece) => `${piece.title} ${piece.artist.name} ${piece.slug} ${piece.artist.slug}`.toLocaleLowerCase().includes(normalized(pieceFilter)));

  const postRows = posts.filter((post) => `${post.title} ${post.artist.name} ${post.slug} ${post.artist.slug}`.toLocaleLowerCase().includes(normalized(postFilter)));

  return <main className="admin page-shell">
    <h1>Admin</h1>
    <section className="admin__section" aria-labelledby="room-look-heading">
      <h2 id="room-look-heading">Platform room look</h2>
      <form onSubmit={event => { event.preventDefault(); void saveLook(); }}>
        {(['wall', 'floor', 'ceiling'] as const).map(surface => <label className="admin__filter" key={surface}>
          {surface[0]!.toUpperCase() + surface.slice(1)}
          <input type="color" value={look[surface]} onChange={event => { setLook({ ...look, [surface]: event.target.value }); setLookStatus(''); }} />
        </label>)}
        <label className="admin__filter">Frame
          <select value={look.frame} onChange={event => {
            const frame = ROOM_FRAMES.find(value => value === event.target.value);
            if (frame) setLook({ ...look, frame });
            setLookStatus('');
          }}>{ROOM_FRAMES.map(frame => <option key={frame} value={frame}>{frame}</option>)}</select>
        </label>
        <div className={`room-look-preview room-frame--${look.frame}`} aria-label="Room look preview"
          style={{ '--room-wall': look.wall, '--room-floor': look.floor, '--room-ceiling': look.ceiling } as React.CSSProperties}>
          <div className="room-look-preview__frame" />
        </div>
        <button className="button" disabled={busy || !validRoomLook(look)}>Save room look</button>
        {lookStatus && <p role="status">{lookStatus}</p>}
      </form>
    </section>
    {SkyEditor && <SkyEditor />}
    <section className="admin__section"><h2>Thumbnails</h2>
      <button className="button--secondary" disabled={busy} onClick={() => void fillThumbnails()}>{busy ? 'Working…' : 'Fill missing thumbnails'}</button>
      {backfillResult && <p role="status">Thumbnails saved: {backfillResult.saved}. Skipped: {backfillResult.skipped}.
        {backfillResult.stoppedEarly && <><br />Run stopped early</>}</p>}
      {backfillFailures.length > 0 && <ul>{backfillFailures.map((failure, index) => <li key={index}>{failure.title} — {failure.cause}</li>)}</ul>}
    </section>
    {failed && <p className="admin__error" role="alert">We could not load this. Try again.</p>}
    <section className="admin__section" aria-labelledby="admin-artists-heading">
      <h2 id="admin-artists-heading">Artists</h2>
      <label className="admin__filter">Filter artists<input type="search" value={artistFilter} onChange={(event) => setArtistFilter(event.target.value)} placeholder="Name or address" /></label>
      <table className="admin__table"><thead><tr><th scope="col">Name</th><th scope="col">Address</th><th scope="col">Directory</th><th scope="col">Pieces</th><th scope="col">State</th><th scope="col">Action</th></tr></thead><tbody>{artistRows.map((artist) => <tr className="admin__row" key={artist.slug}>
        <td><strong>{artist.name}</strong></td><td>/artist/{artist.slug}</td><td>{artist.directoryListed ? 'Listed' : 'Not listed'}</td><td>{artist.pieceCount}</td><td>{artist.deleted ? 'Deleted' : 'Live'}</td>
        <td><button className="button--secondary" onClick={() => setPending({ kind: 'artist', row: artist })}>{artist.deleted ? 'Restore' : 'Delete'}</button></td>
      </tr>)}</tbody></table>
      {artistRows.length === 0 && <p>No artists found.</p>}
    </section>
    <section className="admin__section" aria-labelledby="admin-pieces-heading">
      <h2 id="admin-pieces-heading">Pieces</h2>
      <label className="admin__filter">Filter pieces<input type="search" value={pieceFilter} onChange={(event) => setPieceFilter(event.target.value)} placeholder="Name or address" /></label>
      <table className="admin__table"><thead><tr><th scope="col">Title</th><th scope="col">Artist</th><th scope="col">Status</th><th scope="col">State</th><th scope="col">Action</th></tr></thead><tbody>{pieceRows.map((piece) => <tr className="admin__row" key={piece.slug}>
        <td><strong>{piece.title}</strong></td><td>{piece.artist.name}</td><td>{piece.status === 'active' ? 'Published' : piece.status === 'draft' ? 'Draft' : 'Archived'}</td><td>{piece.artist.deleted ? 'Hidden with its artist' : piece.deleted ? 'Deleted' : 'Live'}</td>
        <td><button className="button--secondary" onClick={() => setPending({ kind: 'piece', row: piece })}>{piece.deleted ? 'Restore' : 'Delete'}</button></td>
      </tr>)}</tbody></table>
      {pieceRows.length === 0 && <p>No pieces found.</p>}
    </section>
    <section className="admin__section" aria-labelledby="admin-posts-heading">
      <h2 id="admin-posts-heading">Posts</h2>
      <label className="admin__filter">Filter posts<input type="search" value={postFilter} onChange={(event) => setPostFilter(event.target.value)} placeholder="Name or address" /></label>
      <table className="admin__table"><thead><tr><th scope="col">Title</th><th scope="col">Artist</th><th scope="col">Status</th><th scope="col">State</th><th scope="col">Action</th></tr></thead><tbody>{postRows.map((post) => <tr className="admin__row" key={post.slug}>
        <td><strong>{post.title}</strong></td><td>{post.artist.name}</td><td>{post.status === 'published' ? 'Published' : 'Draft'}</td><td>{post.artist.deleted ? 'Hidden with its artist' : post.deleted ? 'Deleted' : 'Live'}</td>
        <td><button className="button--secondary" onClick={() => setPending({ kind: 'post', row: post })}>{post.deleted ? 'Restore' : 'Delete'}</button></td>
      </tr>)}</tbody></table>
      {postRows.length === 0 && <p>No posts found.</p>}
    </section>
    {pending && <div className="admin__backdrop"><section className="admin__dialog" role="dialog" aria-modal="true" aria-labelledby="admin-question">
      <h2 id="admin-question">{pending.row.deleted ? 'Restore' : 'Delete'} {pending.kind === 'artist' ? pending.row.name : pending.row.title}?</h2>
      <div><button className="button" onClick={() => void confirmChange()} disabled={busy}>{pending.row.deleted ? 'Restore' : 'Delete'}</button><button className="button--secondary" onClick={() => setPending(null)} disabled={busy}>Cancel</button></div>
    </section></div>}
  </main>;
}
