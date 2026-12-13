export function addFileAccess(code: string, access: ReadonlyMap<string, string> | Record<string, string>): string {
  return code.replace(/\/files\/([a-f0-9]{32})(?![a-f0-9])/gi, (address, id: string) => {
    const token = 'get' in access && typeof access.get === 'function' ? access.get(id) : (access as Record<string, string>)[id];
    return token ? `${address}?access=${encodeURIComponent(token)}` : address;
  });
}
