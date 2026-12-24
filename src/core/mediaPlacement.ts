import type { MediaRef } from './mediaRules.js';
import type { VersionCode } from './versionRules.js';

const start = '<!-- augmentrart-placement:start -->';
const end = '<!-- augmentrart-placement:end -->';
const block = /\n?<!-- augmentrart-placement:start -->[\s\S]*?<!-- augmentrart-placement:end -->/g;
const mediaElement = /<(?:img|model-viewer)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const scriptElement = /(<script\b[^>]*>[\s\S]*?<\/script\s*>)/gi;

function outsideScripts(html: string, rewrite: (part: string) => string): string {
  return html.split(scriptElement).map((part, index) => index % 2 ? part : rewrite(part)).join('');
}

function fileIdIn(tag: string): string | undefined {
  return tag.match(/\ssrc\s*=\s*(["'])(?:https?:\/\/[^/"']+)?\/files\/([a-f0-9]{32})(?:[?#][^"']*)?\1/i)?.[2];
}

export function hasPageMediaElement(html: string, fileId: string): boolean {
  return [...html.replace(scriptElement, '').matchAll(mediaElement)].some(match => fileIdIn(match[0]) === fileId);
}

// Remove only the generated block and the tags that accompanied it.
export function stripManagedPlacement(html: string): string {
  if (!html.includes(start) || !html.includes(end) || html.indexOf(start) !== html.lastIndexOf(start) || html.indexOf(end) !== html.lastIndexOf(end)) return html;
  return outsideScripts(html.replace(block, ''), part => part.replace(mediaElement, tag => {
    const id = fileIdIn(tag);
    return id ? tag.replace(new RegExp('\\sdata-media-id="' + id + '"', 'g'), '') : tag;
  }));
}

export function applyPlacement<T extends VersionCode>(code: T, refs: readonly MediaRef[]): T {
  const starts = code.htmlCode.split(start).length - 1;
  const ends = code.htmlCode.split(end).length - 1;
  if (starts !== ends) return code;
  const html = stripManagedPlacement(code.htmlCode);
  const placed = refs.filter(ref => ref.placement && /^[a-f0-9]{32}$/.test(ref.fileId))
    .slice().sort((a, b) => a.sortOrder - b.sortOrder);
  if (!placed.length) return html === code.htmlCode ? code : { ...code, htmlCode: html };
  const ids = new Set(placed.map(ref => ref.fileId));
  const tagged = outsideScripts(html, part => part.replace(mediaElement, tag => {
    const id = fileIdIn(tag);
    if (!id || !ids.has(id) || /\sdata-media-id\s*=/i.test(tag)) return tag;
    return tag.replace(/\s*\/?>$/, closing => ` data-media-id="${id}"` + (closing.includes('/') ? '/>' : '>'));
  }));
  const rules = placed.map((ref, index) => {
    const p = ref.placement!;
    const selector = `[data-media-id="${ref.fileId}"]`;
    if (p.layer === 'background') return `${selector}{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;transform:none!important;object-fit:${p.fit}!important;z-index:${-200 + index}!important}`;
    const z = p.layer === 'over' ? 100 + index : -100 + index;
    return `${selector}{position:fixed!important;left:${p.x}%!important;top:${p.y}%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%)!important;z-index:${z}!important}`;
  });
  const data = JSON.stringify(placed.map(({ fileId, placement, sortOrder }) => ({ fileId, placement, sortOrder })));
  const managed = `${start}\n<style id="augmentrart-placement-style">/* Hand edits inside this block are overwritten on save. */\nbody{isolation:isolate}\n${rules.join('\n')}\n</style>\n<div hidden id="augmentrart-placement" data-items='${data}'></div>\n${end}`;
  return { ...code, htmlCode: tagged + '\n' + managed };
}

// Scene X points right, Y points up and Z points toward the default camera.
export function modelPlacement(value: unknown): [number, number, number] | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { layer, x, y } = value as Record<string, unknown>;
  const percent = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100;
  if (Object.keys(value).length !== 3 || (layer !== 'over' && layer !== 'behind') || !percent(x) || !percent(y)) return null;
  return [(x - 50) * 0.06, (50 - y) * 0.06, layer === 'behind' ? -3 : 0];
}

export function modelFileId(address: string): string | null {
  if (address.startsWith('data:')) return address.match(/#augmentrart-file=([a-f0-9]{32})$/)?.[1] ?? null;
  return address.match(/(?:^|\/files\/|\/assets\/media\/|^assets\/media\/)([a-f0-9]{32})(?:\.(?:glb|gltf))?(?=$|[?#])/i)?.[1] ?? null;
}
