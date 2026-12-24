import { Show, useClerk, useAuth } from '@clerk/react';
import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import { requestJson } from '../../request.js';

export function RoomNotice() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    const key = `augmentrart-room-notice-${userId}`;
    let live = true;
    void (async () => {
      if (localStorage.getItem(key)) return;
      const token = await getToken();
      if (!token) return;
      const result = await requestJson<{ existingArtist: boolean }>('/api/me/room-notice', token);
      if (!live) return;
      localStorage.setItem(key, 'seen');
      if (result.existingArtist) setVisible(true);
    })().catch(() => {});
    return () => { live = false; };
  }, [isLoaded, isSignedIn, userId, getToken]);
  return visible && isSignedIn ? <aside className="room-notice" role="status">
    <span>Your published pieces appear in the platform room. To block a piece, turn off “Show in the platform room” in its editor Controls.</span>
    <button className="button--secondary" onClick={() => setVisible(false)}>Dismiss</button>
  </aside> : null;
}

export default function AuthControls({ checkAdmin }: { checkAdmin: (token: string) => Promise<void> }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const { signOut } = useClerk();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let live = true;
    setAdmin(false);
    if (isLoaded && isSignedIn && userId) {
      void (async () => {
        const token = await getToken();
        if (!token) return;
        await checkAdmin(token);
        if (live) setAdmin(true);
      })().catch(() => {});
    }
    return () => { live = false; };
  }, [isLoaded, isSignedIn, userId, getToken, checkAdmin]);
  return <>
    <Show when="signed-out"><Link to="/sign-in">Sign in</Link></Show>
    <Show when="signed-in">
      <Link to="/workspace">Workspace</Link>
      <Link to="/workspace/uploads">Media library</Link>
      <Link to="/account">Account</Link>
      {admin && <Link to="/admin">Admin</Link>}
      <button type="button" onClick={() => void signOut({ redirectUrl: '/' })}>Sign out</button>
    </Show>
  </>;
}
