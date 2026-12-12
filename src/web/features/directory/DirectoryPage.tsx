import { useEffect, useState } from 'react';
import { Link } from 'react-router';

type DirectoryArtist = { slug: string; name: string; bio: string; photoUrl?: string | null };
export default function DirectoryPage({ fetchArtists }: { fetchArtists: () => Promise<DirectoryArtist[]> }) {
  const [artists, setArtists] = useState<DirectoryArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetchArtists().then((result) => {
      if (active) setArtists(result);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return (
    <main className="page-shell directory-page">
      <div className="directory-page__topline"><Link to="/">Back to AugmentrART</Link></div>
      <header className="directory-page__header">
        <h1>Artists</h1>
        <p>Artists who chose to be listed.</p>
      </header>
      {loading && <p className="state-message" role="status">Loading</p>}
      {!loading && error && <p className="state-message" role="alert">We could not load this. Try again.</p>}
      {!loading && !error && artists.length === 0 && <p className="state-message">No artists have chosen to be listed yet.</p>}
      {!loading && !error && artists.length > 0 && (
        <section className="directory-grid" aria-label="Listed artists">
          {artists.map((artist) => (
            <article className="directory-card" key={artist.slug}>
              {artist.photoUrl && <img className="directory-card__photo" src={artist.photoUrl} alt={`${artist.name}'s profile`} />}
              <h2>{artist.name}</h2>
              <p>{artist.bio}</p>
              <Link to={`/artist/${encodeURIComponent(artist.slug)}`}>Visit {artist.name}</Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
