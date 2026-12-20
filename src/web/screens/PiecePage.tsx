import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../api';
import { useAuth } from '@clerk/react';
import { instrumentBinding } from '../../core/instrumentSignals';
import { pieceKind } from '../../core/pieceKind';
import type { ExhibitControls } from '../../core/exhibitControls';
import type { InstrumentBinding } from '../../core/instrumentSignals';
import type { RoomSoundState } from '../components/roomSound';
import { apiFetch } from '../request';
export type ControlProps = {
  scheme?: { controls: ExhibitControls; binding: InstrumentBinding | null; sound?: RoomSoundState; changeSound(next: RoomSoundState): void };
  slug: string;
  standalone: boolean;
  fullscreen: boolean;
  toggleFullscreen(): void;
  capture(): void;
  capturing: boolean;
  captureFailed: boolean;
  love?: ReactNode;
  download?: ReactNode;
};

export type ViewerProps = {
  piece: PieceDetail;
  Controls: ComponentType<ControlProps>;
  Love?: ComponentType<{ slug: string }>;
  OwnerAction?: ComponentType<{ slug: string }>;
  standalone: boolean;
};



export default function PiecePage({ Controls, Viewer, OwnerAction, Love, Embed, standalone = false }: {
  Controls: ComponentType<ControlProps>;
  Viewer: ComponentType<ViewerProps>;
  standalone?: boolean;
  OwnerAction?: ComponentType<{ slug: string }>;
  Love?: ComponentType<{ slug: string }>;
  Embed?: ComponentType<{ slug: string }>;
}) {
  const { slug = '' } = useParams();
  const [piece, setPiece] = useState<PieceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(false);
    setPiece(null);
    void fetchPiece(slug)
      .then((result) => { if (current) setPiece(result); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug]);

  function retry() {
    setLoading(true);
    setError(false);
    void fetchPiece(slug)
      .then(setPiece)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }

  if (loading) return <main className="page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (error) {
    return (
      <main className="page-shell">
        <div className="state-message state-message--error" role="alert">
          <p>We could not load this. Try again.</p>
          <button className="button" type="button" onClick={retry}>Try again</button>
        </div>
      </main>
    );
  }
  if (!piece) {
    return <main className="page-shell not-found"><p>We could not find that.</p><Link to="/">Back to the universe</Link></main>;
  }

  if (standalone) return <main className="standalone-view">
    <Viewer key={piece.slug} piece={piece} Controls={Controls} Love={Love} OwnerAction={OwnerAction} standalone />
  </main>;

  return (
    <main className="page-shell piece-page">
      <nav className="piece-page__topline" aria-label="Piece navigation">
        <Link to="/">← Back to the universe</Link>
      </nav>
      <Viewer key={piece.slug} piece={piece} Controls={Controls} Love={Love} OwnerAction={OwnerAction} standalone={standalone} />
      <PieceInfoCard piece={piece} Love={Love} ownerAvailable={Boolean(OwnerAction)} />
      {Embed && <Embed slug={piece.slug} />}
    </main>
  );
}

// The owner read is only mounted when identity is configured.
function OwnerVersions({ slug, current }: { slug: string; current: number }) {
  const { getToken, isSignedIn } = useAuth();
  const [versions, setVersions] = useState<{ versionNumber: number; createdAt: string }[] | null>(null);
  useEffect(() => {
    let active = true;
    setVersions(null);
    if (isSignedIn) void getToken().then(async token => {
      if (!token) return;
      const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
      if (response.ok) {
        const result = await response.json() as { versions: { versionNumber: number; createdAt: string }[] };
        if (active) setVersions(result.versions);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [getToken, isSignedIn, slug]);
  if (!versions) return null;
  return <><h3>Earlier versions</h3>
    <ul>{versions.filter(v => v.versionNumber < current).map(v =>
      <li key={v.versionNumber}>Version {v.versionNumber} · {new Date(v.createdAt).toLocaleDateString()}</li>)}</ul>
    <Link to={`/workspace/piece/${encodeURIComponent(slug)}`}>Open editor</Link></>;
}

export function PieceInfoCard({ piece, Love, ownerAvailable }: {
  piece: PieceDetail; Love?: ComponentType<{ slug: string }>; ownerAvailable: boolean;
}) {
  const binding = instrumentBinding(piece.version.htmlCode);
  return <section className="piece-info-card" aria-label="Piece details">
    <h1>{piece.title}</h1>
    <p>by <Link to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>{piece.artist.name}</Link></p>
    {piece.description && <p>{piece.description}</p>}
    <dl><dt>Kind</dt><dd>{pieceKind(piece.version).toUpperCase()}</dd>
      <dt>Instrument</dt><dd>{binding?.instrument ?? 'None'}</dd>
      <dt>Microphone</dt><dd>{binding?.mic ? 'On' : 'None'}</dd></dl>
    {Love && <Love slug={piece.slug} />}
    <Link to={`/view/${encodeURIComponent(piece.slug)}?form=immersive`}>Immersive view</Link>
    <section aria-label="Versions"><h3>Versions</h3><p>Version {piece.version.versionNumber}</p>
      {ownerAvailable && <OwnerVersions slug={piece.slug} current={piece.version.versionNumber} />}</section>
  </section>;
}
