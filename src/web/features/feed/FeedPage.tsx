import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router';
import { feedOptions, type FeedItem, type FeedOptions, type FeedPage as Page, type FeedShow, type FeedSort } from '../../../core/feedRules';

type Api = { fetchFeed(options: FeedOptions): Promise<Page> };
type Love = ComponentType<{ slug: string }>;
type Loves = { piece: Love; post: Love };

const SHOW_LABELS: Record<FeedShow, string> = { everything: 'Everything', pieces: 'Pieces', posts: 'Posts' };
const SORT_LABELS: Record<FeedSort, string> = { newest: 'Newest first', oldest: 'Oldest first', loved: 'Most loved' };

function Card({ item, Love }: { item: FeedItem; Love?: Love }) {
  const slug = encodeURIComponent(item.slug);
  return (
    <article className="feed__card">
      <p className="feed__kind">{item.kind === 'piece' ? 'Piece' : 'Post'}</p>
      <h2><Link to={`/${item.kind}/${slug}`}>{item.title}</Link></h2>
      <p className="feed__byline">by <Link to={`/artist/${encodeURIComponent(item.artist.slug)}`}>{item.artist.name}</Link> · <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleDateString()}</time></p>
      {item.kind === 'post' && <p className="feed__excerpt">{item.excerpt}</p>}
      {Love && <Love slug={item.slug} />}
    </article>
  );
}

/** One choice's list. The page remounts it when the choice changes, so a late answer for an old choice is dropped. */
function FeedList({ api, show, sort, Love }: { api: Api; show: FeedShow; sort: FeedSort; Love?: Loves }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'failure'>('loading');
  const pending = useRef(false);

  async function load(offset: number) {
    if (pending.current) return;
    pending.current = true;
    setState('loading');
    try {
      const page = await api.fetchFeed({ show, sort, offset });
      setItems((shown) => offset === 0 ? page.items : [...shown, ...page.items]);
      setHasMore(page.hasMore);
      setState('ready');
    } catch {
      setState('failure');
    } finally {
      pending.current = false;
    }
  }

  useEffect(() => { void load(0); }, []);

  return (
    <>
      {items.map((item) => <Card key={`${item.kind}:${item.slug}`} item={item} Love={Love?.[item.kind]} />)}
      {state === 'loading' && <p className="state-message" role="status">Loading</p>}
      {state === 'failure' && <div className="state-message state-message--error" role="alert"><p>We could not load this. Try again.</p><button className="button" type="button" onClick={() => void load(items.length)}>Try again</button></div>}
      {state === 'ready' && items.length === 0 && <p className="state-message">Nothing here yet.</p>}
      {state === 'ready' && hasMore && <button className="button feed__more" type="button" onClick={() => void load(items.length)}>More</button>}
    </>
  );
}

export default function FeedPage({ api, Love }: { api: Api; Love?: Loves }) {
  const [params, setParams] = useSearchParams();
  // Unknown or missing values in the address read as the defaults, as the route reads them.
  const { show, sort } = feedOptions({ show: params.get('show'), sort: params.get('sort') });

  return (
    <main className="page-shell feed">
      <p className="feed__back"><Link to="/">← Back to the universe</Link></p>
      <h1>Feed</h1>
      <div className="feed__choices">
        <label>Show
          <select value={show} onChange={(event) => setParams({ show: event.target.value, sort })}>
            {Object.entries(SHOW_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>Sort
          <select value={sort} onChange={(event) => setParams({ show, sort: event.target.value })}>
            {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      <FeedList key={`${show}:${sort}`} api={api} show={show} sort={sort} Love={Love} />
    </main>
  );
}
