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
