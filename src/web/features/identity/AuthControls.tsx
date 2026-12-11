import { Show, UserButton } from '@clerk/react';
import { Link } from 'react-router';

export default function AuthControls() {
  return (
    <nav className="auth-controls" aria-label="Account">
      <Show when="signed-out"><Link to="/sign-in">Sign in</Link></Show>
      <Show when="signed-in">
        <Link to="/workspace">Workspace</Link>
        <Link to="/account">Account</Link>
        <UserButton />
      </Show>
    </nav>
  );
}
