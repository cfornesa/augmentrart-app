import { BrowserRouter, Link, Route, Routes } from 'react-router';
import GalleryHome from './screens/GalleryHome';
import PiecePage from './screens/PiecePage';
import ArtistPage from './screens/ArtistPage';

function NotFound() {
  return (
    <main className="page-shell not-found">
      <p>We could not find that.</p>
      <Link to="/">Back to AugmentrART</Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GalleryHome />} />
        <Route path="/piece/:slug" element={<PiecePage />} />
        <Route path="/artist/:slug" element={<ArtistPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
