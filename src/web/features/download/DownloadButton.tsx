import { SettingSwitch } from '../../components/scheme/SettingsPanel.js';
import { createPortal } from 'react-dom';
import { OverlayDialogContext, OverlayDialogPanel } from '../../components/WallOverlay.js';
import { useAuth } from '@clerk/react';
import { useContext, useEffect, useState, useRef } from 'react';
import { instrumentBinding } from '../../../core/instrumentSignals';
import { readSetting } from '../../../core/pieceRegistry';
import { apiFetch } from '../../request';
import { downloadParts, downloadView } from './downloadApi.js';
import { estimateSize, FULL_SELECTION, nonCameraSelection, type DownloadSelection, type SizedPiece, type DownloadSurface } from '../../../core/downloadBundle.js';

export function DownloadOptions({ parts, surface, selection, change, download, busy, failed }: {
  parts: SizedPiece | null; surface: DownloadSurface; selection: DownloadSelection;
  change: (selection: DownloadSelection) => void; download: (selection: DownloadSelection) => void;
  busy: boolean; failed: boolean;
}) {
  function size(value: DownloadSelection) {
    if (!parts) return 'size unavailable';
    const bytes = estimateSize(parts, surface, value);
    return 'about ' + (bytes >= 1_000_000 ? (bytes / 1_000_000).toFixed(1) + ' MB' : Math.max(1, Math.ceil(bytes / 1000)) + ' KB');
  }
  const controls = [['keyboard', 'Keyboard/piano'], ['theremin', 'Hand-tracking/camera theremin'],
    ['voices', 'AugmentrART voices'], ['camera', 'Camera overlay']] as const;
  const floor = { minHeight: 44, minWidth: 44 };
  return <>
    {controls.map(([key, label]) => <div key={key} className="scheme-panel-row" style={floor}>
      <span>{label}</span><SettingSwitch name={label} checked={selection[key]}
        onChange={value => change({ ...selection, [key]: value })} />
    </div>)}
    <p>Sizes include the piece, media and selected engine parts. Voice presets share the engine.</p>
    <button type="button" style={floor} disabled={busy || !parts} onClick={() => download(selection)}>
      Full ZIP ({size(selection)})</button>
    <button type="button" style={floor} disabled={busy || !parts} onClick={() => download(nonCameraSelection(selection))}>
      Non-Camera ZIP ({size(nonCameraSelection(selection))})</button>
    {failed && <p role="alert">We could not download this. Try again.</p>}
  </>;
}

export default function DownloadButton({ slug, fetchFile }: { slug: string; fetchFile(token: string, slug: string, selection: DownloadSelection): Promise<Blob> }) {
  const { getToken } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [parts, setParts] = useState<SizedPiece | null>(null);
  const [sizeFailed, setSizeFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selection, setSelection] = useState<DownloadSelection>(FULL_SELECTION);
  useEffect(() => {
    let current = true;
    setAllowed(false); setParts(null); setSizeFailed(false); setSelection(FULL_SELECTION);
    void getToken().then(token => token ? canDownload(token, slug) : null)
      .then(value => {
        if (!current) return;
        setAllowed(Boolean(value?.allowed));
        if (value?.allowed) void getToken().then(token => token ? downloadParts(token, slug) : null)
          .then(result => { if (current) { setParts(result); setSizeFailed(!result); } }).catch(() => { if (current) setSizeFailed(true); });
      }).catch(() => {});
    return () => { current = false; };
  }, [getToken, slug, attempt]);
  const overlay = useContext(OverlayDialogContext);
  const scheme = Boolean(overlay) || window.location.pathname.startsWith('/piece/') || window.location.pathname.startsWith('/view/');
  const [localMenu, setLocalMenu] = useState(false);
  const menu = overlay ? overlay.openDialog === 'download' : localMenu;
  const setMenu = (value: boolean | ((old: boolean) => boolean)) => {
    const next = typeof value === 'function' ? value(menu) : value;
    if (overlay) overlay.setOpenDialog(next ? 'download' : null); else setLocalMenu(next);
  };
  const menuRef = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu || overlay) return;
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.stopPropagation(); setMenu(false); toggle.current?.focus(); }
    }
    function outside(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    }
    document.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', outside);
    };
  }, [menu, overlay]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download(choice: DownloadSelection) {
    setBusy(true);
    setFailed(false);
    try {
      const token = await getToken();
      if (!token) throw new Error('No session');
      const address = URL.createObjectURL(await fetchFile(token, slug, choice));
      const link = document.createElement('a');
      link.href = address;
      link.download = `${slug}.zip`;
      document.body.append(link);
      link.click();
      link.remove();
      // The browser reads the address after the click returns.
      setTimeout(() => URL.revokeObjectURL(address), 60_000);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  if (!allowed) return null;
  const options = sizeFailed ? <p role="alert">We could not load the ZIP size. <button type="button" onClick={() => setAttempt(n => n + 1)}>Try again</button></p> : <DownloadOptions parts={parts} surface={downloadView()} selection={selection}
    change={setSelection} download={choice => void download(choice)} busy={busy} failed={failed} />;
  if (scheme) return <div ref={menuRef} className="piece-download-menu">
    <button ref={toggle} type="button" className="scheme-icon-button" aria-label="Download menu" title="Download menu"
      aria-expanded={menu} onClick={() => setMenu(v => !v)}>
      <span className="scheme-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" /></svg></span>
      <span className="scheme-icon-label" aria-hidden="true">Download menu</span>
    </button>
    {menu && (overlay && toggle.current?.closest('.piece-viewer, .full-art-overlay')
      ? createPortal(<OverlayDialogPanel title="Download" close={() => setMenu(false)}>{options}</OverlayDialogPanel>,
        toggle.current.closest('.piece-viewer, .full-art-overlay')!)
      : <div className="scheme-settings piece-download-panel" aria-label="Download options">{options}</div>)}
  </div>;
  return <div className="piece-download-panel" aria-label="Download options">{options}</div>;
}

export async function canDownload(token: string, slug: string): Promise<{ allowed: boolean; binding: boolean } | null> {
  const response = await apiFetch(`/api/editor/pieces/${encodeURIComponent(slug)}`, token);
  if (!response.ok) return null;
  const result = await response.json() as { piece: { status: string }; version: { htmlCode: string } };
  const immersive = new URLSearchParams(window.location.search).get('form') === 'immersive';
  return { allowed: result.piece.status === 'active' && readSetting(result.version.htmlCode, 'download') === 'on',
    binding: Boolean(instrumentBinding(result.version.htmlCode, immersive)) };
}
