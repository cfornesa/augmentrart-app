import { matchPath, useLocation } from 'react-router';

// Pages with no sky: the admin editor (always readable), pages that belong to another
// site's frame, and the opaque views that would only hide it.
const withoutSky = ['/admin', '/embed/:slug', '/room', '/room/image/:slug', '/view/:slug', '/artist/:slug/wall'];

export function useSkyPage(): boolean {
  const { pathname, search } = useLocation();
  return window.self === window.top
    && !new URLSearchParams(search).has('embed')
    && !withoutSky.some((path) => matchPath(path, pathname));
}

// Pages with a live piece on them. The sky holds still there (measured: a moving sky cost a
// heavy piece frames).
const withRunningPiece = ['/piece/:slug', '/workspace/piece/:slug'];

export function useRunningPiece(): boolean {
  const { pathname } = useLocation();
  return withRunningPiece.some((path) => matchPath(path, pathname));
}
