import { useAuth } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import { FONT_CHOICES, SKY_DEFAULTS, SKY_RANGES, contrastMessage, lowContrast, type SkyFonts, type SkyTheme } from '../../../core/skyTheme.js';
import { ApiError, requestJson } from '../../request.js';
import { Sky } from './CelestialSky';
import { fetchSkyTheme, setSkyTheme } from './theme';

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange(next: boolean): void }) {
  return <label className="sky-editor__check">
    <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />{label}
  </label>;
}

function Colour({ label, value, onChange }: { label: string; value: string; onChange(next: string): void }) {
  return <label className="sky-editor__colour">{label}
    <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
  </label>;
}

const fontNames: Record<string, string> = {
  pinyon: 'Pinyon Script', lora: 'Lora', courier: 'Courier Prime', system: 'System',
};

function Font({ id, label, value, choices, onChange }: {
  id: string; label: string; value: string; choices: readonly string[]; onChange(next: string): void;
}) {
  return <div className="sky-editor__colour">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
      {choices.map((choice) => <option key={choice} value={choice}>{fontNames[choice]}</option>)}
    </select>
  </div>;
}

function Slider({ id, label, value, unit, range, onChange }: {
  id: string; label: string; value: number; unit: string; range: { min: number; max: number }; onChange(next: number): void;
}) {
  return <div className="sky-editor__slider">
    <label htmlFor={id}>{label}</label>
    <input id={id} type="range" min={range.min} max={range.max} value={value} aria-valuetext={`${value} ${unit}`}
      onChange={(event) => onChange(Number(event.target.value))} />
    <span aria-hidden="true">{value} {unit}</span>
  </div>;
}

// A speed slider with its "still" switch; still is stored as 0.
function Speed({ id, label, still, value, unit, range, fallback, onChange }: {
  id: string; label: string; still: string; value: number; unit: string;
  range: { min: number; max: number }; fallback: number; onChange(next: number): void;
}) {
  return <fieldset>
    <Switch label={still} checked={value === 0} onChange={(next) => onChange(next ? 0 : fallback)} />
    {value !== 0 && <Slider id={id} label={label} value={value} unit={unit} range={range} onChange={onChange} />}
  </fieldset>;
}

const replace = <T extends string[]>(list: T, at: number, next: string) =>
  list.map((item, index) => index === at ? next : item) as T;

export default function SkyEditor() {
  const { getToken } = useAuth();
  const [theme, setTheme] = useState<SkyTheme | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let live = true;
    // The defaults are never shown as if stored: a failed read leaves nothing to save over.
    fetchSkyTheme().then((next) => { if (live) setTheme(next); })
      .catch(() => { if (live) setStatus('Could not load the sky. Reload to try again.'); });
    return () => { live = false; };
  }, []);

  async function send(method: 'PUT' | 'DELETE', done: string, failed: string) {
    setBusy(true); setStatus('');
    try {
      const token = await getToken();
      if (!token) throw new Error('unauthorized');
      const result = await requestJson<{ theme: SkyTheme }>('/api/admin/sky-theme', token, method,
        method === 'PUT' ? theme : undefined);
      setTheme(result.theme);
      setSkyTheme(result.theme);
      setStatus(done);
    } catch (error) {
      // The server names the pair; the ratio is worked out from what was sent.
      const failing = error instanceof ApiError && error.code === 'low_contrast' && theme ? lowContrast(theme) : null;
      setStatus(failing ? contrastMessage(failing) : failed);
    }
    finally { setBusy(false); }
  }

  const change = (next: Partial<SkyTheme>) => { setTheme((current) => current && { ...current, ...next }); setStatus(''); };
  const paint = (next: Partial<SkyTheme['sky']>) => { if (theme) change({ sky: { ...theme.sky, ...next } }); };

  const tint = (next: Partial<SkyTheme['page']>) => { if (theme) change({ page: { ...theme.page, ...next } }); };
  const type = (key: keyof SkyFonts, next: string) => {
    if (theme) change({ fonts: { ...theme.fonts, [key]: next } as SkyFonts });
  };

  return <section className="admin__section sky-editor" aria-labelledby="sky-heading">
    <h2 id="sky-heading">Celestial sky</h2>
    {theme && <form onSubmit={(event) => { event.preventDefault(); void send('PUT', 'Sky saved.', 'Could not save the sky. Try again.'); }}>
      <div className="sky-preview" role="group" aria-label="Sky preview">
        {theme.enabled ? <Sky theme={theme} contained /> : <p className="sky-preview__off">The sky is off.</p>}
      </div>
      <Switch label="Sky on" checked={theme.enabled} onChange={(enabled) => change({ enabled })} />
      <Colour label="Sky background" value={theme.sky.background} onChange={(background) => paint({ background })} />
      {theme.sky.nebula.map((value, index) => <Colour key={index} label={`Nebula colour ${index + 1}`} value={value}
        onChange={(next) => paint({ nebula: replace(theme.sky.nebula, index, next) })} />)}
      <Colour label="Grid and ring colour" value={theme.sky.grid} onChange={(grid) => paint({ grid })} />
      {theme.sky.stars.map((value, index) => <Colour key={index} label={`Star colour ${index + 1}`} value={value}
        onChange={(next) => paint({ stars: replace(theme.sky.stars, index, next) })} />)}
      <Slider id="sky-density" label="Sky density" value={theme.starCount} unit="stars" range={SKY_RANGES.starCount}
        onChange={(starCount) => change({ starCount })} />
      <Speed id="sky-star-turn" label="Star rotation speed" still="Star rotation still" value={theme.starTurnSeconds}
        unit="seconds per turn" range={SKY_RANGES.starTurnSeconds} fallback={SKY_DEFAULTS.starTurnSeconds}
        onChange={(starTurnSeconds) => change({ starTurnSeconds })} />
      <Speed id="sky-galaxy-turn" label="Galaxy rotation" still="Galaxy rotation still" value={theme.galaxyTurnSeconds}
        unit="seconds per turn" range={SKY_RANGES.galaxyTurnSeconds} fallback={SKY_DEFAULTS.galaxyTurnSeconds}
        onChange={(galaxyTurnSeconds) => change({ galaxyTurnSeconds })} />
      <Speed id="sky-nebula" label="Nebula drift" still="Nebula drift still" value={theme.nebulaSeconds}
        unit="seconds" range={SKY_RANGES.nebulaSeconds} fallback={SKY_DEFAULTS.nebulaSeconds}
        onChange={(nebulaSeconds) => change({ nebulaSeconds })} />
      <Switch label="Shooting stars" checked={theme.shootingStars} onChange={(shootingStars) => change({ shootingStars })} />
      <Colour label="Text colour" value={theme.page.text} onChange={(text) => tint({ text })} />
      <Colour label="Muted text colour" value={theme.page.muted} onChange={(muted) => tint({ muted })} />
      <Colour label="Panel colour" value={theme.page.panel} onChange={(panel) => tint({ panel })} />
      <Colour label="Accent colour" value={theme.page.accent} onChange={(accent) => tint({ accent })} />
      <Font id="sky-heading-font" label="Heading font" value={theme.fonts.heading} choices={FONT_CHOICES.heading} onChange={(next) => type('heading', next)} />
      <Font id="sky-body-font" label="Body font" value={theme.fonts.body} choices={FONT_CHOICES.body} onChange={(next) => type('body', next)} />
      <Font id="sky-code-font" label="Code font" value={theme.fonts.code} choices={FONT_CHOICES.code} onChange={(next) => type('code', next)} />
      <div className="sky-editor__actions">
        <button className="button" disabled={busy}>Save sky</button>
        <button type="button" className="button--secondary" disabled={busy} onClick={() => dialog.current?.showModal()}>Reset to AH defaults</button>
      </div>
    </form>}
    {status && <p role="status">{status}</p>}
    <dialog ref={dialog} className="admin__dialog" aria-labelledby="sky-reset-question">
      <h2 id="sky-reset-question">Reset the sky to AH defaults?</h2>
      <div>
        <button type="button" className="button" onClick={() => {
          dialog.current?.close();
          void send('DELETE', 'Sky reset to AH defaults.', 'Could not reset the sky. Try again.');
        }}>Reset</button>
        <button type="button" className="button--secondary" onClick={() => dialog.current?.close()}>Cancel</button>
      </div>
    </dialog>
  </section>;
}
