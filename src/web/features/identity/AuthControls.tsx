import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { Link } from 'react-router';

export default function AuthControls() {
  return (
    <nav className="auth-controls" aria-label="Account">
      <SignedOut><Link to="/sign-in">Sign in</Link></SignedOut>
      <SignedIn>
        <Link to="/account">Account</Link>
        <UserButton afterSignOutUrl="/" />
      </SignedIn>
    </nav>
  );
}
