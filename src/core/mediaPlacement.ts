import type { MediaRef } from './mediaRules.js';
import type { VersionCode } from './versionRules.js';

const start = '<!-- augmentrart-placement:start -->';
const end = '<!-- augmentrart-placement:end -->';
const block = /\n?<!-- augmentrart-placement:start -->[\s\S]*?<!-- augmentrart-placement:end -->/g;
const mediaElement = /<(?:img|model-viewer)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;

function fileIdIn(tag: string): string | undefined {
  return tag.match(/\ssrc\s*=\s*(["'])(?:https?:\/\/[^/"']+)?\/files\/([a-f0-9]{32})(?:[?#][^"']*)?\1/i)?.[2];
}

export function hasPageMediaElement(html: string, fileId: string): boolean {
  return [...html.matchAll(mediaElement)].some(match => fileIdIn(match[0]) === fileId);
}

// Remove only the generated block and the tags that accompanied it.
export function stripManagedPlacement(html: string): string {
  if (!html.includes(start) || !html.includes(end)) return html;
  return html.replace(block, '').replace(mediaElement, tag => {
    const id = fileIdIn(tag);
    return id ? tag.replace(new RegExp('\\sdata-media-id="' + id + '"', 'g'), '') : tag;
  });
}

export function applyPlacement<T extends VersionCode>(code: T, refs: readonly MediaRef[]): T {
  const html = stripManagedPlacement(code.htmlCode);
  const placed = refs.filter(ref => ref.placement && /^[a-f0-9]{32}$/.test(ref.fileId))
    .slice().sort((a, b) => a.sortOrder - b.sortOrder);
  if (!placed.length) return html === code.htmlCode ? code : { ...code, htmlCode: html };
  const ids = new Set(placed.map(ref => ref.fileId));
  const tagged = html.replace(mediaElement, tag => {
    const id = fileIdIn(tag);
    if (!id || !ids.has(id) || /\sdata-media-id\s*=/i.test(tag)) return tag;
    return tag.replace(/\s*\/?>$/, closing => ` data-media-id="${id}"` + (closing.includes('/') ? '/>' : '>'));
  });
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
