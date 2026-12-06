import { SignUp } from '@clerk/clerk-react';
import { Link } from 'react-router';

const appearance = {
  variables: { colorBackground: '#171420', colorText: '#f5f2ff', colorTextSecondary: '#aaa4b8', colorPrimary: '#bdaaf0', colorInputBackground: '#0d0b14', colorInputText: '#f5f2ff', borderRadius: '12px' },
  elements: { card: 'identity-clerk-card', formButtonPrimary: 'identity-clerk-button', footer: 'identity-clerk-footer' },
};

export default function SignUpPage() {
  return (
    <main className="identity-page">
      <header className="identity-brand"><p className="eyebrow">A universe gallery</p><h1>AugmentrART</h1><p className="tagline">Your assets. Your world.</p></header>
      <div className="identity-card"><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" forceRedirectUrl="/account" appearance={appearance} /></div>
      <Link className="identity-back" to="/">Back to the universe</Link>
    </main>
  );
}
