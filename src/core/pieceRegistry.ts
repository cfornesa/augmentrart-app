export const PIECE_SETTINGS = [{
  key: 'click-placement',
  name: 'Where new things appear when you click',
  part: 'settings',
  attribute: 'data-click-placement',
  values: ['exact', 'top', 'middle', 'bottom'],
  default: 'exact',
}] as const;

export type ClickPlacement = typeof PIECE_SETTINGS[0]['values'][number];
const settingElement = /<div\b(?=[^>]*\bid\s*=\s*(["'])augmentrart-settings\1)[^>]*>(?:[\s\S]*?)<\/div\s*>/i;
const known = (value: string | null | undefined): value is ClickPlacement => PIECE_SETTINGS[0].values.includes(value as ClickPlacement);

function settingValue(element: string): string | undefined {
  return element.match(/\bdata-click-placement\s*=\s*(["'])(.*?)\1/i)?.[2];
}

export function hasValidSetting(html: string): boolean {
  const element = html.match(settingElement)?.[0];
  return !!element && known(settingValue(element));
}

export function sameSettingValues(before: string, after: string): boolean {
  const values = (html: string) => Array.from(html.matchAll(new RegExp(settingElement.source, 'gi')), match => settingValue(match[0]));
  const original = values(before);
  const next = values(after);
  return original.length === next.length && original.every((value, index) => value === next[index]);
}

export function readSetting(html: string): ClickPlacement {
  const match = html.match(settingElement);
  const value = match?.[0].match(/\bdata-click-placement\s*=\s*(["'])(.*?)\1/i)?.[2];
  return known(value) ? value : 'exact';
}

export function writeSetting(html: string, value: ClickPlacement): string {
  const safeValue = known(value) ? value : 'exact';
  const element = `<div id="augmentrart-settings" data-click-placement="${safeValue}" hidden></div>`;
  if (!settingElement.test(html)) return `${html}${element}`;
  let first = true;
  return html.replace(new RegExp(settingElement.source, 'gi'), () => {
    if (first) { first = false; return element; }
    return '';
  });
}

export function hasClickHelper(js: string): boolean {
  return /(?:window\.)?augmentrartPoint\s*\(/.test(js);
}

export function isSettingOnlyChange(before: string, after: string): boolean {
  const value = after.match(settingElement)?.[0].match(/\bdata-click-placement\s*=\s*(["'])(.*?)\1/i)?.[2];
  if (!known(value)) return false;
  const original = before.match(settingElement)?.[0];
  const next = after.match(settingElement)?.[0];
  if (!original || !next) return false;
  const replaceValue = (element: string) => element.replace(/(\bdata-click-placement\s*=\s*)(["'])(.*?)\2/i, '$1"VALUE"');
  return replaceValue(original) === replaceValue(next) && before.replace(original, '') === after.replace(next, '');
}
