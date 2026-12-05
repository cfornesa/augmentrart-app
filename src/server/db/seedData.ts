export interface SeedArtist {
  slug: string;
  name: string;
  bio: string;
}

export interface SeedPiece {
  slug: string;
  artistSlug: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'archived';
  htmlCode: string;
  cssCode: string;
  generatedCode: string;
}

export const seedArtists: SeedArtist[] = [
  { slug: 'mira-sol', name: 'Mira Sol', bio: 'Small worlds shaped by light and quiet motion.' },
  { slug: 'oren-vale', name: 'Oren Vale', bio: 'Studies of colour, pattern, and the natural world.' },
  { slug: 'jun-park', name: 'Jun Park', bio: 'Playful experiments in geometry and rhythm.' },
];

const artShell = (content: string) => `<main class="art">${content}</main>`;
const responsiveCss = `* { box-sizing: border-box; } html, body { width: 100%; min-height: 100%; margin: 0; } body { min-height: 100vh; display: grid; place-items: center; overflow: hidden; } .art { width: 100%; min-height: 100vh; display: grid; place-items: center; position: relative; overflow: hidden; }`;

export const seedPieces: SeedPiece[] = [
  {
    slug: 'tidal-orbit', artistSlug: 'mira-sol', title: 'Tidal Orbit',
    description: 'A moon draws a silver line through a quiet blue tide.', status: 'active',
    htmlCode: artShell('<div class="sea"></div><div class="moon"></div><div class="orbit"></div>'),
    cssCode: `${responsiveCss} .art { background: radial-gradient(ellipse at 50% 100%, #195c78, #07172d 68%); } .sea { position:absolute; inset:55% -20% -25%; border-radius:50%; background: repeating-radial-gradient(ellipse at 50% 0%, transparent 0 18px, #91e5e566 20px 22px); transform:rotate(-8deg); } .moon { width:min(30vw,180px); aspect-ratio:1; border-radius:50%; background:radial-gradient(circle at 35% 30%,#fff7d8,#f5d999 60%,#c77872); box-shadow:0 0 70px #ffe8aa88; } .orbit { position:absolute; width:min(75vw,440px); height:min(35vw,205px); border:1px solid #d8f9ff88; border-radius:50%; transform:rotate(-18deg); }`,
    generatedCode: '',
  },
  {
    slug: 'soft-signal', artistSlug: 'mira-sol', title: 'Soft Signal',
    description: 'A warm pulse travelling through a field of violet.', status: 'active',
    htmlCode: artShell('<div class="signal"><i></i><i></i><i></i></div>'),
    cssCode: `${responsiveCss} .art { background:linear-gradient(145deg,#100c34,#56327b 55%,#e48b91); } .signal { display:flex; align-items:center; gap:clamp(10px,4vw,34px); } i { display:block; width:min(14vw,82px); aspect-ratio:1; border-radius:50%; background:#ffd8b5; box-shadow:0 0 30px #ffd6bf99; animation:pulse 2.4s ease-in-out infinite alternate; } i:nth-child(2) { animation-delay:.6s; } i:nth-child(3) { animation-delay:1.2s; } @keyframes pulse { to { transform:scale(.55); opacity:.55; } }`,
    generatedCode: '',
  },
  {
    slug: 'glass-garden', artistSlug: 'mira-sol', title: 'Glass Garden',
    description: 'Translucent leaves catch the last light of day.', status: 'active',
    htmlCode: artShell('<div class="stem"><span></span><span></span><span></span><span></span></div>'),
    cssCode: `${responsiveCss} .art { background:linear-gradient(#b5d8d0,#f1c9a2); } .stem { position:relative; width:8px; height:min(64vh,390px); background:#536f59; } span { position:absolute; width:min(27vw,150px); height:min(12vw,68px); border:1px solid #fff9; border-radius:100% 0 100% 0; background:linear-gradient(135deg,#dfffff99,#5c9e8588); transform:rotate(-32deg); } span:nth-child(1) { top:12%; left:4px; } span:nth-child(2) { top:32%; right:4px; transform:rotate(145deg); } span:nth-child(3) { top:53%; left:4px; } span:nth-child(4) { top:73%; right:4px; transform:rotate(145deg); }`,
    generatedCode: '',
  },
  {
    slug: 'moss-and-metric', artistSlug: 'oren-vale', title: 'Moss & Metric',
    description: 'A tidy grid slowly gives way to a living green.', status: 'active',
    htmlCode: artShell('<div class="field"></div>'),
    cssCode: `${responsiveCss} .art { background:#14251d; } .field { width:min(82vw,520px); aspect-ratio:1; background:radial-gradient(ellipse at 70% 35%,#c5df78 0 8%,transparent 42%),radial-gradient(ellipse at 30% 65%,#67a878 0 12%,transparent 48%),repeating-linear-gradient(0deg,#ffffff14 0 1px,transparent 1px 9%),repeating-linear-gradient(90deg,#ffffff14 0 1px,transparent 1px 9%); border-radius:44%; filter:saturate(1.2); }`,
    generatedCode: '',
  },
  {
    slug: 'daybreak-machine', artistSlug: 'oren-vale', title: 'Daybreak Machine',
    description: 'A small mechanical sun turns into morning.', status: 'active',
    htmlCode: artShell('<div class="sun"></div><div class="rays"></div>'),
    cssCode: `${responsiveCss} .art { background:linear-gradient(#172446,#df966b); } .sun { z-index:1; width:min(35vw,210px); aspect-ratio:1; border-radius:50%; background:linear-gradient(#fff0b2,#f88761); box-shadow:0 0 80px #ffd08a88; } .rays { position:absolute; width:min(75vw,430px); aspect-ratio:1; border-radius:50%; background:repeating-conic-gradient(from 0deg,#ffe3a077 0deg 2deg,transparent 2deg 18deg); mask:radial-gradient(circle,transparent 0 35%,#000 36% 72%,transparent 73%); animation:turn 40s linear infinite; } @keyframes turn { to { transform:rotate(360deg); } }`,
    generatedCode: '',
  },
  {
    slug: 'blue-hour-choir', artistSlug: 'jun-park', title: 'Blue Hour Choir',
    description: 'Three drifting tones gather at the edge of evening.', status: 'active',
    htmlCode: artShell('<div class="tones"><b></b><b></b><b></b><b></b><b></b></div>'),
    cssCode: `${responsiveCss} .art { background:linear-gradient(150deg,#101e42,#435f92 65%,#e1a78f); } .tones { display:flex; align-items:center; gap:clamp(5px,2vw,18px); height:45vh; } b { display:block; width:min(11vw,62px); height:28%; border-radius:50%; background:linear-gradient(#d7f1ed,#93aee3); box-shadow:0 0 28px #d0edff77; animation:sing 1.8s ease-in-out infinite alternate; } b:nth-child(2), b:nth-child(4) { animation-delay:.5s; } b:nth-child(3) { height:70%; animation-delay:1s; } @keyframes sing { to { height:92%; opacity:.65; } }`,
    generatedCode: '',
  },
  {
    slug: 'paper-comet', artistSlug: 'jun-park', title: 'Paper Comet',
    description: 'A folded star traces a bright path across a dark sky.', status: 'draft',
    htmlCode: artShell('<div class="star">✦</div>'),
    cssCode: `${responsiveCss} .art { background:#111525; color:#ffe9aa; } .star { font-size:min(32vw,190px); text-shadow:0 0 36px #ffc862; transform:rotate(-12deg); }`,
    generatedCode: '',
  },
];
