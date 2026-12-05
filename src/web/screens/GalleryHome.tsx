import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { fetchGallery, type GalleryPiece } from '../api';
import GridView from '../components/GridView';
import UniverseView from '../components/UniverseView';

const PAGE_SIZE = 24;

export default function GalleryHome() {
  const [searchParams] = useSearchParams();
  const gridView = searchParams.get('view') === 'grid';
  const [pieces, setPieces] = useState<GalleryPiece[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);

  const loadFirstPage = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const page = await fetchGallery(PAGE_SIZE, 0);
      setPieces(page.pieces);
      setTotal(page.total);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  async function loadMore() {
    setLoadingMore(true);
    setError(false);
    try {
      const page = await fetchGallery(PAGE_SIZE, pieces.length);
      setPieces((current) => [...current, ...page.pieces]);
      setTotal(page.total);
    } catch {
      setError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="site-header">
        <div>
          <p className="eyebrow">A universe gallery</p>
          <h1>AugmentrART</h1>
          <p className="tagline">Your assets. Your world.</p>
        </div>
        <nav className="view-switch" aria-label="Gallery view">
          <Link className={!gridView ? 'view-switch__selected' : ''} to="/" aria-current={!gridView ? 'page' : undefined}>Universe</Link>
          <Link className={gridView ? 'view-switch__selected' : ''} to="/?view=grid" aria-current={gridView ? 'page' : undefined}>Grid</Link>
        </nav>
      </header>

      <section aria-label="Public art pieces" aria-busy={loading || loadingMore}>
        {loading && <p className="state-message" role="status">Loading</p>}
        {!loading && error && (
          <div className="state-message state-message--error" role="alert">
            <p>We could not load this. Try again.</p>
            <button className="button" type="button" onClick={() => void loadFirstPage()}>Try again</button>
          </div>
        )}
        {!loading && !error && pieces.length === 0 && <p className="state-message">No pieces yet.</p>}
        {!loading && pieces.length > 0 && (gridView ? <GridView pieces={pieces} /> : <UniverseView pieces={pieces} />)}
        {!loading && !error && pieces.length > 0 && pieces.length < total && (
          <div className="more-row">
            <button className="button button--more" type="button" onClick={() => void loadMore()} disabled={loadingMore}>
              {loadingMore ? 'Loading' : 'More worlds'}
            </button>
          </div>
        )}
        {!loading && error && pieces.length > 0 && (
          <button className="button" type="button" onClick={() => void loadMore()}>Try again</button>
        )}
      </section>
      <footer className="site-footer">A little room for the extraordinary.</footer>
    </main>
  );
}
