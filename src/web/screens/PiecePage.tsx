import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { fetchPiece, type PieceDetail } from '../api';
import { useAuth } from '@clerk/react';
import { capabilities, modeOf } from '../../core/pieceCapabilities.js';
import { readSetting } from '../../core/pieceRegistry.js';
import { resolveSonic } from '../../core/sonicPresets.js';
import { Metadata, type EmbedControl } from '../components/WallOverlay.js';
import type { ExhibitControls } from '../../core/exhibitControls';
import type { InstrumentBinding } from '../../core/instrumentSignals';
import type { RoomSoundState } from '../components/roomSound';
import { apiFetch } from '../request';
export type ControlProps = {
  scheme?: { controls: ExhibitControls; binding: InstrumentBinding | null; sound?: RoomSoundState; changeSound(next: RoomSoundState): void };
  slug: string;
  standalone: boolean;
  fullscreen: boolean;
  hideFullscreen?: boolean;
  toggleFullscreen(): void;
  capture(): void;
  capturing: boolean;
  captureFailed: boolean;
  love?: ReactNode;
  download?: ReactNode;
};

export type ViewOptions = {
  controlsOn: boolean;
  editorOn: boolean;
  setControlsOn: (update: (on: boolean) => boolean) => void;
  setEditorOn: (update: (on: boolean) => boolean) => void;
};

export type ViewerProps = {
  viewOptions?: ViewOptions;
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
  Embed?: EmbedControl;
}) {
  const { slug = '' } = useParams();
  const [controlsOn, setControlsOn] = useState(true);
  const [editorOn, setEditorOn] = useState(true);
  const viewOptions = { controlsOn, editorOn, setControlsOn, setEditorOn };
  const [piece, setPiece] = useState<PieceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    setControlsOn(true);
    setEditorOn(true);
    setLoading(true);
    setError(false);
    setPiece(null);
    void fetchPiece(slug)
      .then((result) => { if (current) setPiece(result); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [slug]);


  if (loading) return <main className="page-shell"><p className="state-message" role="status">Loading</p></main>;
  if (error) {
    return (
      <main className="page-shell">
        <div className="state-message state-message--error" role="alert">
          <p>We could not load this. Try again.</p>
        </div>
      </main>
    );
  }
  if (!piece) {
    return <main className="page-shell not-found"><p>We could not find that.</p><Link to="/">Back to the universe</Link></main>;
  }

  const immersive = standalone && new URLSearchParams(window.location.search).get('form') === 'immersive';
  if (standalone) return <main className="standalone-view">
    <Viewer key={piece.slug} viewOptions={viewOptions} piece={piece} Controls={Controls} Love={Love} OwnerAction={OwnerAction} standalone />
    {Embed && <Embed slug={piece.slug} immersive={immersive} pagePath={`/view/${encodeURIComponent(piece.slug)}${immersive ? '?form=immersive' : ''}`} />}
    <PieceInfoCard piece={piece} Love={Love} ownerAvailable={Boolean(OwnerAction)} editingVisible={controlsOn && editorOn} />
  </main>;

  return (
    <main className="page-shell piece-page">
      <nav className="piece-page__topline" aria-label="Piece navigation">
        <Link to="/">← Back to the universe</Link>
      </nav>
      <Viewer key={piece.slug} viewOptions={viewOptions} piece={piece} Controls={Controls} Love={Love} OwnerAction={OwnerAction} standalone={standalone} />
      {Embed && <Embed slug={piece.slug} />}
      <PieceInfoCard piece={piece} Love={Love} ownerAvailable={Boolean(OwnerAction)} editingVisible={controlsOn && editorOn} />
    </main>
  );
}

type OwnerInfo = { prompt: string | null; versions: { versionNumber: number; createdAt: string }[] };

// Mount the authenticated read only when Clerk is configured.
function OwnedInfo({ slug, children }: { slug: string; children(info: OwnerInfo | null): ReactNode }) {
  const { getToken, isSignedIn } = useAuth();
  const [info, setInfo] = useState<OwnerInfo | null>(null);
  useEffect(() => {
    let active = true;
    setInfo(null);
    if (isSignedIn) void getToken().then(async token => {
      if (!token) return;
      const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
      if (response.ok) {
        const result = await response.json() as { version: { prompt: string | null }; versions: OwnerInfo['versions'] };
        if (active) setInfo({ prompt: result.version.prompt, versions: result.versions });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [getToken, isSignedIn, slug]);
  return <>{children(isSignedIn ? info : null)}</>;
}

export function PieceInfoCard({ piece, Love, ownerAvailable, editingVisible = true }: {
  piece: PieceDetail; Love?: ComponentType<{ slug: string }>; ownerAvailable: boolean; editingVisible?: boolean;
}) {
  const publicPrompt = (piece.version as typeof piece.version & { prompt?: string }).prompt;
  const cap = capabilities(piece.version);
  const html = piece.version.htmlCode;
  const sonic = resolveSonic({ voice: undefined, scale: readSetting(html, 'scale'), genre: readSetting(html, 'genre'), mode: readSetting(html, 'sonic-mode') });
  const interaction = Object.entries(cap.controls).filter(([, enabled]) => enabled).map(([name]) => name).join(', ');
  const render = (owner: OwnerInfo | null) => <section className="piece-info-card" aria-label="Piece details">
    <h1>{piece.title}</h1>
    {piece.forkSource && <p>{piece.forkSource.slug ?
      <>Fork of <Link to={'/piece/'+encodeURIComponent(piece.forkSource.slug)}>{piece.forkSource.title}</Link></> :
      <>Fork of {piece.forkSource.title} · original was deleted or unpublished</>}</p>}
    <p>by <Link to={`/artist/${encodeURIComponent(piece.artist.slug)}`}>{piece.artist.name}</Link></p>
    <Metadata fields={[
      ['Engine', modeOf(piece.version) === 'unknown' ? null : modeOf(piece.version)],
      ['Version', piece.version.versionNumber],
      ['Interaction', interaction],
      ['Creative Prompt', owner?.prompt ?? publicPrompt],
      ['Sound Feel', cap.sound ? [sonic.mode, sonic.scale, cap.binding?.soundInstrument ?? cap.binding?.instrument].filter(Boolean).join(' · ') : null],
      ['About this piece', piece.description],
      ['Embed Source', `${typeof window === 'undefined' ? '' : window.location.origin}/embed/${encodeURIComponent(piece.slug)}`],
    ]} />
    {Love && <Love slug={piece.slug} />}
    <Link to={`/view/${encodeURIComponent(piece.slug)}?form=immersive`}>Immersive view</Link>
    <section aria-label="Versions"><h3>Versions</h3><ul><li>Version {piece.version.versionNumber}</li>
      {owner?.versions.filter(v => v.versionNumber < piece.version.versionNumber).map(v =>
        <li key={v.versionNumber}>Version {v.versionNumber} · {new Date(v.createdAt).toLocaleDateString()}</li>)}</ul>
      {owner && editingVisible && <Link to={`/workspace/piece/${encodeURIComponent(piece.slug)}`}>Open editor</Link>}
    </section>
  </section>;
  return ownerAvailable ? <OwnedInfo key={piece.slug} slug={piece.slug}>{render}</OwnedInfo> : render(null);
}
