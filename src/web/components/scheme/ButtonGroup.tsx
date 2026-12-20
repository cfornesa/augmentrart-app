import type { ReactNode } from 'react';

export function ButtonGroup({ side, children }: { side: 'left' | 'right'; children: ReactNode }) {
  return <div className={`scheme-button-group scheme-button-group--${side}`}>{children}</div>;
}
