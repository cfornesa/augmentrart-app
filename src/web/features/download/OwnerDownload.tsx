import { useAuth } from '@clerk/react';
import { useEffect, useState, type ReactNode } from 'react';

// Shows its children to the signed-in owner of the piece alone.
export default function OwnerDownload({ slug, ownsPiece, children }: { slug: string; ownsPiece(token: string, slug: string): Promise<boolean>; children: ReactNode }) {
  const { getToken, isSignedIn } = useAuth();
  const [ownedSlug, setOwnedSlug] = useState('');

  useEffect(() => {
    let current = true;
    setOwnedSlug('');
    if (!isSignedIn) return;
    void getToken()
      .then(async (token) => { if (token && await ownsPiece(token, slug) && current) setOwnedSlug(slug); })
      .catch(() => {});
    return () => { current = false; };
  }, [getToken, isSignedIn, ownsPiece, slug]);

  if (!isSignedIn || ownedSlug !== slug) return null;
  return <div className="piece-details__actions">{children}</div>;
}
