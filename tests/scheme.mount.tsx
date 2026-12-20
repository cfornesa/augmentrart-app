import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { IconButton, ButtonGroup, MovementCross, ZoomSlider, SettingsPanel, PanelSection, PanelRow, Toast } from '../src/web/components/scheme/index.js';

function Fixture() {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(0.5);
  const [events, setEvents] = useState<string[]>([]);
  const toggle = useRef<HTMLButtonElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const record = (value: string) => setEvents((previous) => [...previous, value]);
  const icon = <svg viewBox="0 0 24 24"><path d="M4 12h16" stroke="currentColor" /></svg>;
  return <main>
    <div id="viewer" style={{ position: 'relative', height: 560, background: '#423b50', margin: '0 auto' }}>
      <ButtonGroup side="left">
        <IconButton name="View" icon={icon} onClick={() => record('view')} />
        <IconButton name="Screenshot" icon={icon} onClick={() => record('screenshot')} />
        <IconButton name="Expand" icon={icon} onClick={() => record('expand')} />
        <IconButton name="Download" icon={icon} onClick={() => record('download')} />
      </ButtonGroup>
      <ButtonGroup side="right">
        <IconButton name="Sound" icon={icon} onClick={() => record('sound')} />
        <IconButton name="Hand" icon={icon} onClick={() => record('hand')} />
        <IconButton name="Reset" icon={icon} onClick={() => record('reset')} />
        <IconButton name="Controls" icon={icon} buttonRef={toggle} pressed={open} onClick={() => setOpen(!open)} />
      </ButtonGroup>
      <SettingsPanel open={open} onClose={() => setOpen(false)} toggleRef={toggle} instrumentSlot={slot}>
        <PanelSection title="Sound">
          <PanelRow name="Mute"><input type="checkbox" /></PanelRow>
          <PanelRow name="Volume"><input type="range" /></PanelRow>
        </PanelSection>
      </SettingsPanel>
      <MovementCross onPressStart={(d) => record(`start ${d}`)} onPressEnd={(d) => record(`end ${d}`)} />
      <ZoomSlider value={zoom} onChange={setZoom} />
      <Toast message="Ready" />
    </div>
    <div id="events">{events.join('|')}</div>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
