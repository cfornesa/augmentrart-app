import { Show, UserButton, useAuth } from '@clerk/react';
import { Link } from 'react-router';
import { useEffect, useState } from 'react';
import { requestJson } from '../../request.js';

function RoomNotice() {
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

export default function AuthControls() {
  return (
    <>
    <RoomNotice />
    <nav className="auth-controls" aria-label="Account">
      <Show when="signed-out"><Link to="/sign-in">Sign in</Link></Show>
      <Show when="signed-in">
        <Link to="/workspace">Workspace</Link>
        <Link to="/account">Account</Link>
        <UserButton />
      </Show>
    </nav>
    </>
  );
}
