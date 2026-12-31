import type { RefObject } from 'react';
import type { PieceDetail } from '../api.js';
import type { VersionCode } from '../../core/versionRules.js';
export type ThreeEditorProps = {
  piece: PieceDetail; frame: RefObject<HTMLIFrameElement | null>; editing: boolean; controls: boolean;
  downloadRecord?: { current: import('../../core/pieceAdditions.js').AdditionRecord | null };
  artist?: boolean; visitorAllowed?: boolean;
  resetKey: number; getToken: () => Promise<string | null>;
  capture: (code: VersionCode, title: string, access: Record<string,string>, additions: import('../../core/pieceAdditions.js').AdditionRecord) => Promise<Blob | null>;
};
