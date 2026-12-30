import { SettingsLinks, SoundSettings } from '../../components/scheme/SettingsPanel.js';
import { HandGuideDialog } from '../../components/HandGuide.js';
import WallOverlay, { OverlayDialogContext, OverlayDialogPanel, type OverlayDialog, ScreenshotButton } from '../../components/WallOverlay.js';
import { capabilities } from '../../../core/pieceCapabilities.js';
import { pieceControls } from '../../../core/pieceDownload';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ButtonGroup, IconButton, PanelRow, PanelSection } from '../../components/scheme/index.js';
import type { PieceDetail } from '../../api.js';
import type { ControlProps } from '../../screens/PiecePage.js';
import { Link } from 'react-router';

export default function ControlBar({ slug, standalone, fullscreen, hideFullscreen, toggleFullscreen, capture, capturing, captureFailed, love, download, resetView, instrumentControls, scheme, viewPiece }: {
  scheme?: ControlProps['scheme'];
  viewPiece?: PieceDetail;
  instrumentControls?: ReactNode;
  resetView?(): void;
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
}) {
  const controls = pieceControls(standalone ? (resetView ? 'gallery' : 'standalone') : 'regular');
  if (scheme) return <PieceScheme slug={slug} fullscreen={fullscreen} hideFullscreen={hideFullscreen} toggleFullscreen={toggleFullscreen}
    capture={capture} capturing={capturing} captureFailed={captureFailed} download={download}
    instrumentControls={instrumentControls} resetView={resetView} scheme={scheme} {...(viewPiece ? { viewPiece } : {})} />;
  return <StandaloneBar>{/* Standalone instruments retain their existing controls. */}
  <div className="control-bar" aria-label="Piece controls">
    {controls.includes('back') && <Link className="button--secondary" to={`/piece/${encodeURIComponent(slug)}`}>Back to piece</Link>}
    {controls.includes('open') && <Link className="button--secondary" to={`/view/${encodeURIComponent(slug)}`} target="_blank" rel="noreferrer">Open on its own ↗</Link>}
    {controls.includes('vr') && <Link className="button--secondary" to={`/view/${encodeURIComponent(slug)}?form=immersive`}>Immersive</Link>}
    {controls.includes('reset') && resetView && <button className="button--secondary" type="button" onClick={resetView}>Reset view</button>}
    {instrumentControls}
    {controls.includes('download') && download}
    {!hideFullscreen && controls.includes('fullscreen') && <button className="button--secondary" type="button" onClick={toggleFullscreen}>{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>}
    {controls.includes('love') && love}
    {controls.includes('capture') && <ScreenshotButton capture={capture} capturing={capturing} captureFailed={captureFailed} />}
  </div></StandaloneBar>;
}

function StandaloneBar({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDivElement>(null);
  const [section, setSection] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const update = () => {
      const mic = host.querySelector<HTMLElement>('[data-instrument-section="microphone"]');
      if (mic && !dialog.current?.contains(mic)) { mic.hidden = true; setSection(mic); }
    };
    const observer = new MutationObserver(update);
    observer.observe(host, { childList: true, subtree: true }); update();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!section || !open || !dialog.current || !section.parentElement) return;
    const parent = section.parentElement;
    section.hidden = false; dialog.current.append(section);
    return () => { section.hidden = true; parent.append(section); };
  }, [section, open]);
  return <div ref={root} style={{ display: 'contents' }}>
    {children}
    {section && <button type="button" className="button--secondary" onClick={() => setOpen(true)}>Microphone</button>}
    {open && <OverlayDialogPanel title="Microphone" close={() => setOpen(false)}><div ref={dialog} /></OverlayDialogPanel>}
  </div>;
}

const paths = {
  view: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  video: 'M3 6h12v12H3Zm12 4 6-4v12l-6-4',
  shot: 'M3 7h4l2-3h6l2 3h4v13H3Zm9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  sound: 'M3 9h4l5-5v16l-5-5H3Zm12-1q5 4 0 8m3-12q9 8 0 16',
  settings: 'M4 7h16M4 12h16M4 17h16M8 4v6m8-1v6m-6-1v6',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5'
};
function icon(path: string) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

function PieceScheme({ slug, fullscreen, hideFullscreen, toggleFullscreen, capture, capturing, captureFailed, download,
  instrumentControls, resetView, scheme, viewPiece }: Pick<ControlProps, 'slug' | 'fullscreen' | 'hideFullscreen' | 'toggleFullscreen' | 'capture' | 'capturing' | 'captureFailed' | 'download' | 'scheme'> & {
    instrumentControls?: ReactNode; resetView?: () => void; viewPiece?: PieceDetail; scheme: NonNullable<ControlProps['scheme']>;
  }) {
  const [openDialog, setOpenDialog] = useState<OverlayDialog>(null);
  const directMic = useRef(false);
  const open = openDialog === 'settings';

  const toggle = useRef<HTMLButtonElement>(null);
  const poseKey = 'augmentrart:view:' + slug;
  const poseRequest = useRef<string | null>(null);
  function frameWindow() {
    const viewer = toggle.current?.closest('.piece-viewer');
    const frames = viewer?.querySelectorAll('iframe');
    return frames?.[frames.length - 1]?.contentWindow;
  }
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frameWindow() || event.data?.type !== 'augmentrart:view' ||
          !poseRequest.current || event.data.request !== poseRequest.current) return;
      poseRequest.current = null;
      try { localStorage.setItem(poseKey, JSON.stringify(event.data.pose)); } catch { /* storage unavailable */ }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [poseKey]);
  function savePose() {
    const request = String(Date.now());
    poseRequest.current = request;
    frameWindow()?.postMessage({ type: 'augmentrart:get-view', request }, '*');
  }
  function restorePose() {
    try {
      const pose = JSON.parse(localStorage.getItem(poseKey) ?? 'null');
      if (pose && frameWindow()) { frameWindow()?.postMessage({ type: 'augmentrart:set-view', pose }, '*'); return; }
    } catch { /* storage unavailable */ }
    resetView?.();
  }

  const [instrumentHost] = useState(() => typeof document === 'undefined' ? null : document.createElement('div'));
  const { sound, changeSound, controls, binding } = scheme;
  const hasPanel = Boolean(controls.hand || controls.camera || binding || sound || resetView);
  useEffect(() => {
    if (!open) return;
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.stopPropagation(); setOpenDialog(null); toggle.current?.focus(); }
    }
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [open]);
  return <>
    <OverlayDialogContext.Provider value={{ openDialog, setOpenDialog }}>
    <ButtonGroup side="left">
      {resetView
        ? <Link className="scheme-back" to={`/piece/${encodeURIComponent(slug)}`}>Back to piece</Link>
        : <IconButton name="View piece full size" icon={icon(paths.view)} onClick={() => window.open(`/view/${encodeURIComponent(slug)}`, '_blank', 'noopener,noreferrer')} />}
      {viewPiece && <IconButton name="View slideshow" icon={icon(paths.view)} onClick={() => { setOpenDialog('slideshow'); }} />}
      {download}
      {controls.camera && <IconButton name="Camera controls" icon={icon(paths.video)} onClick={() => setOpenDialog('camera')} />}
      <IconButton name="Take screenshot" icon={icon(paths.shot)} onClick={capturing ? undefined : () => { setOpenDialog(null); capture(); }} />
    </ButtonGroup>
    {captureFailed && <span className="piece-shot-status" role="status">No picture could be taken.</span>}
    <ButtonGroup side="right">
      <IconButton name="Sound" icon={icon(paths.sound)} pressed={sound?.engineOn}
        onClick={sound ? () => { setOpenDialog(null); changeSound({ ...sound, engineOn: !sound.engineOn }); } : undefined} />
      {binding?.mic && <IconButton name="Microphone" icon={icon('M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-3 6v1a6 6 0 0 0 12 0v-1m-6 7v4m-4 0h8')} onClick={() => { directMic.current = true; setOpenDialog('microphone'); }} />}
      <IconButton name="Piece controls" icon={icon(paths.settings)} buttonRef={toggle}
        pressed={open} onClick={hasPanel ? () => setOpenDialog(open ? null : 'settings') : undefined} />
      <IconButton name="Hand gesture guide" icon={<span>?</span>} onClick={() => setOpenDialog('guide')} />
        {!hideFullscreen && <IconButton name="Expand view" icon={icon(paths.expand)} pressed={fullscreen}
        onClick={() => { setOpenDialog(null); toggleFullscreen(); }} />}
    </ButtonGroup>
    {open && <OverlayDialogPanel title="Piece controls" close={() => setOpenDialog(null)}>
      <SettingsLinks open={dialog => { directMic.current = false; setOpenDialog(dialog); }} sound={Boolean(sound)} piano={Boolean(instrumentControls && scheme.binding && scheme.binding.instrument !== 'none' || scheme.binding?.soundInstrument)}
        camera={controls.camera} microphone={Boolean(scheme.binding?.mic)} />
      {(controls.hand || resetView) && <PanelSection title="View">
        {resetView && <><button type="button" onClick={resetView}>Default</button>
          <button type="button" onClick={savePose}>Save current view</button>
          <button type="button" onClick={restorePose}>Reset view</button></>}
        {controls.hand && <p>Hand steering works in 3D world views with an accessible camera.</p>}
      </PanelSection>}
    </OverlayDialogPanel>}
    {(openDialog === 'sound' || openDialog === 'piano' || openDialog === 'camera' || openDialog === 'microphone') &&
      <OverlayDialogPanel title={openDialog[0]!.toUpperCase() + openDialog.slice(1)} close={() => setOpenDialog(openDialog === 'microphone' && directMic.current ? null : 'settings')}>
        {openDialog === 'sound' && sound && <SoundSettings sound={sound} change={changeSound} />}
        <div className="instrument-dialog" data-active={openDialog} ref={node => { if (node && instrumentHost) node.append(instrumentHost); }} />
      </OverlayDialogPanel>}
    {openDialog === 'slideshow' && viewPiece && <WallOverlay pieces={[{ ...viewPiece, updatedAt: '', thumbnailUrl: null }]} index={0}
      select={() => {}} close={() => setOpenDialog(null)} sound={sound ?? { muted: false, volume: .7, engineOn: false }} change={changeSound} download={download} />}
    {instrumentControls && instrumentHost && createPortal(instrumentControls, instrumentHost)}
    {openDialog === 'guide' && <HandGuideDialog close={() => setOpenDialog(null)} steps={viewPiece ? capabilities(viewPiece.version, 'interactive', Boolean(resetView)).guideSteps : undefined} />}
    </OverlayDialogContext.Provider>
  </>;
}
