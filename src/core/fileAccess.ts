// Exclude addresses within a scheme or protocol-relative URL up to a value delimiter.
// An equals sign can start an unquoted attribute, so it remains a valid boundary.
export const FILE_ADDRESS = /(?<![A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s"'`<>\\]*)(?<!\/\/[^\s"'`<>\\]*)(?<![A-Za-z0-9._~:\/-])\/files\/([a-f0-9]{32})(?![0-9a-fA-F\/])(?:\?[^\s"'`()<>\\]*)?/g;

export function addFileAccess(code: string, access: ReadonlyMap<string, string> | Record<string, string>): string {
  return code.replace(FILE_ADDRESS, (address, id: string) => {
    const token = 'get' in access && typeof access.get === 'function' ? access.get(id) : (access as Record<string, string>)[id];
    return token ? `${address}${address.includes('?') ? '&' : '?'}access=${encodeURIComponent(token)}` : address;
  });
}
