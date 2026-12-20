import type { ReactNode, Ref } from 'react';

type Props = {
  name: string;
  icon: ReactNode;
  onClick?: () => void;
  pressed?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function IconButton({ name, icon, onClick, pressed, buttonRef }: Props) {
  if (!onClick) return null;
  return (
    <button ref={buttonRef} type="button" className="scheme-icon-button"
      aria-label={name} aria-pressed={pressed} onClick={onClick} title={name}>
      <span className="scheme-icon" aria-hidden="true">{icon}</span>
      <span className="scheme-icon-label" aria-hidden="true">{name}</span>
    </button>
  );
}
