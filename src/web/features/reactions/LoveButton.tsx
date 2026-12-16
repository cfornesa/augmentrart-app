import { useAuth } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

type LoveTarget = 'pieces' | 'posts';
type Love = { loved: boolean; loveCount: number };
type Api = {
  fetchLoveCount(target: LoveTarget, slug: string): Promise<number>;
  fetchOwnLove(token: string, target: LoveTarget, slug: string): Promise<Love>;
  setLove(token: string, target: LoveTarget, slug: string, loved: boolean): Promise<Love>;
};

export default function LoveButton({ api, target, slug }: { api: Api; target: LoveTarget; slug: string }) {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [love, setShown] = useState<Love | null>(null);
  const [message, setMessage] = useState('');
  const pending = useRef(false);

  useEffect(() => {
    let current = true;
    setShown(null);
    setMessage('');
    if (!isLoaded) return;
    async function read(): Promise<Love> {
      if (isSignedIn) {
        try {
          const token = await getToken();
          if (token) return await api.fetchOwnLove(token, target, slug);
        } catch {
          // No artist page, or the read failed: the public count still shows.
        }
      }
      return { loved: false, loveCount: await api.fetchLoveCount(target, slug) };
    }
    void read().then((result) => { if (current) setShown(result); }).catch(() => {});
    return () => { current = false; };
  }, [api, getToken, isLoaded, isSignedIn, target, slug]);

  if (!love) return null;

  async function press(before: Love) {
    if (pending.current) return;
    pending.current = true;
    setMessage('');
    const loved = !before.loved;
    setShown({ loved, loveCount: Math.max(0, before.loveCount + (loved ? 1 : -1)) });
    try {
      const token = await getToken();
      if (!token) throw new Error('unauthorized');
      setShown(await api.setLove(token, target, slug, loved));
    } catch (error) {
      setShown(before);
      setMessage(error instanceof Error && error.message === 'no_artist'
        ? 'Set up your artist page first.'
        : 'We could not do that. Try again.');
    } finally {
      pending.current = false;
    }
  }

  const count = <span className="love__count">{love.loveCount}</span>;
  return (
    <div className="love">
      {isSignedIn ? (
        <button className={love.loved ? 'love__button love__button--loved' : 'love__button'} type="button" aria-pressed={love.loved} onClick={() => void press(love)}>
          <span aria-hidden="true">{love.loved ? '♥' : '♡'}</span> {love.loved ? 'Loved' : 'Love'} {count}
        </button>
      ) : (
        <Link className="love__button" to="/sign-in">
          <span aria-hidden="true">♡</span> Sign in to love {count}
        </Link>
      )}
      <p className="love__message" role="status">{message}</p>
    </div>
  );
}
