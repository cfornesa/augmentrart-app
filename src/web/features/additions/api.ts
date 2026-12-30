import type { AdditionRecord } from '../../../core/pieceAdditions.js';
import type { VersionCode } from '../../../core/versionRules.js';

export type AdditionsRead = { record: AdditionRecord | null; revision: number; hasThumbnail: boolean };
export async function readAdditions(slug: string, token?: string): Promise<AdditionsRead> {
  const response = await fetch('/api/pieces/'+encodeURIComponent(slug)+'/additions', token ? {headers:{Authorization:'Bearer '+token}} : undefined);
  if (!response.ok) throw new Error('Could not load additions.');
  return response.json() as Promise<AdditionsRead>;
}

// The caller supplies the standing thumbnail capture function and its file access.
export async function saveAdditions(slug: string, token: string, current: AdditionsRead, record: AdditionRecord,
  code: VersionCode, title: string, capture: (code: VersionCode, title: string, access: Record<string,string>, additions: AdditionRecord) => Promise<Blob | null>,
  access: Record<string,string> = {}): Promise<number> {
  let thumbnail: string | undefined;
  if (current.hasThumbnail) {
    const blob = await capture(code,title,access,record);
    if (!blob) throw new Error('Could not capture the updated piece.');
    thumbnail = await new Promise<string>((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]!);
      reader.onerror = reject; reader.readAsDataURL(blob);
    });
  }
  const response = await fetch('/api/pieces/'+encodeURIComponent(slug)+'/additions',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({revision:current.revision,record,thumbnail})
  });
  if (response.status === 409) throw new Error('Someone saved a newer drawing. Reload to see it.');
  if (!response.ok) throw new Error('Could not save additions.');
  return (await response.json() as {revision:number}).revision;
}
