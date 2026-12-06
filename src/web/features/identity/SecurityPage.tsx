import { useUser } from '@clerk/clerk-react';
import { useEffect } from 'react';
import { UserProfile } from '@clerk/clerk-react';
import { Link, useNavigate } from 'react-router';

export default function SecurityPage() {
  const { isLoaded, isSignedIn } = useUser();
  const navigate = useNavigate();
  useEffect(() => {
    if (isLoaded && !isSignedIn) navigate('/sign-in');
  }, [isLoaded, isSignedIn, navigate]);
  if (!isLoaded || !isSignedIn) return <main className="account-page"><p className="state-message" role="status">Loading</p></main>;
  return (
    <main className="account-page">
      <nav className="account-topline"><Link to="/account">← Back to account</Link></nav>
      <UserProfile routing="path" path="/account/security" />
    </main>
  );
}
