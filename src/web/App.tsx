import ForkButton from './features/fork/ForkButton.js';
import VisitorDownload from './features/download/VisitorDownload.js';
import { readLocalThree, readVisitorAssets } from './features/additions/local.js';
import ThreeEditor from './features/additions/ThreeEditor.js';
import { captureThumbnail } from './features/thumbnails/thumbnailApi.js';
import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/react';
import { PhotoPicker, NewPhotoPiece } from './features/photo/PhotoPicker';
import SiteHeader from './components/SiteHeader';
import ArtistWall from './features/wall/ArtistWall';
import CollectionRoom from './features/rooms/CollectionRoom';
import { useRoomMicrophone } from './features/rooms/roomMicrophone';
import ImmersiveImage from './features/rooms/ImmersiveImage';
import { thumbnailApi } from './features/thumbnails/thumbnailApi';
import ThumbnailTile from './features/thumbnails/ThumbnailTile';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router';
import { ThumbnailContext } from './components/GridView';
import GalleryHome from './screens/GalleryHome';
import PiecePage, { PieceInfoCard } from './screens/PiecePage';
import { ViewingContext } from './components/WallOverlay.js';
import ArtistPage from './screens/ArtistPage';
import AuthControls, { RoomNotice } from './features/identity/AuthControls';
import SignInPage from './features/identity/SignInPage';
import SignUpPage from './features/identity/SignUpPage';
import AccountPage from './features/identity/AccountPage';
import SecurityPage from './features/identity/SecurityPage';
import { fetchMyProfile, saveMyProfile } from './features/identity/identityApi';
import WorkspacePage from './features/workspace/WorkspacePage';
import RunHistoryPage from './features/aiHistory/RunHistoryPage';
import { createWorkspacePiece, deleteWorkspacePiece, fetchWorkspacePieces } from './features/workspace/workspaceApi';
import EditorPage from './features/editor/EditorPage';
import { editorApi } from './features/editor/editorApi';
import EditorPreview from './features/editor/EditorPreview';
import FilePicker from './features/editor/FilePicker';
import { previewDocument } from './features/editor/previewDocument';
import PublishPage from './features/publishing/PublishPage';
import { publishingApi } from './features/publishing/publishingApi';
import AdminPage from './features/admin/AdminPage';
import { adminApi } from './features/admin/adminApi';
import DirectoryPage from './features/directory/DirectoryPage';
import { fetchDirectory } from './features/directory/directoryApi.js';
import UploadsPage from './features/uploads/UploadsPage';
import { deleteUpload, uploadFile } from './features/uploads/uploadsApi';
import CreatePage from './features/create/CreatePage';
import { createAiPiece, fetchAiStatus } from './features/create/createApi';
import PieceViewer from './features/viewer/PieceViewer';
import DrawingSurface from './features/photo/DrawingSurface';
import type { ViewerProps } from './screens/PiecePage';
import ControlBar from './features/controls/ControlBar';
import DownloadButton from './features/download/DownloadButton';
import OwnerDownload from './features/download/OwnerDownload';
import { fetchPieceFile, ownsPiece } from './features/download/downloadApi';
import EmbedPage from './features/photo/PhotoEmbedPage';
import EmbedCode from './features/embed/EmbedCode';
import PostsPage from './features/posts/PostsPage';
import PostWritePage from './features/posts/PostWritePage';
import PostPage from './features/posts/PostPage';
import { postsApi } from './features/posts/postsApi';
import LoveButton from './features/reactions/LoveButton';
import { loveApi } from './features/reactions/loveApi';
import FeedPage from './features/feed/FeedPage';
import { fetchFeed } from './features/feed/feedApi';
import CelestialSky from './features/sky/CelestialSky';
import PauseSkySwitch from './features/sky/PauseSkySwitch';
import SkyEditor from './features/sky/SkyEditor';
function VisitorAction(props: import('./features/download/VisitorDownload.js').VisitorDownloadProps) {
  return <VisitorDownload {...props} readAssets={readVisitorAssets} />;
}
const anonymousToken = async () => null;
function ComposedPieceViewer(props: ViewerProps) {
  return Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY) ? <OwnedPieceViewer {...props} /> : <PieceViewer {...props} VisitorDownload={VisitorAction} DrawingSurface={DrawingSurface} ThreeEditor={ThreeEditor} hasLocalThree={slug=>Boolean(readLocalThree(slug))} getToken={anonymousToken} captureAdditions={captureThumbnail} />;
}

function OwnedPieceViewer(props: ViewerProps) {
  const { isSignedIn, getToken } = useAuth();
  const [ownedSlug, setOwnedSlug] = useState('');
  useEffect(() => {
    let current = true;
    setOwnedSlug('');
    if (isSignedIn) void getToken().then(async token => {
      if (token && await ownsPiece(token, props.piece.slug) && current) setOwnedSlug(props.piece.slug);
    }).catch(() => {});
    return () => { current = false; };
  }, [isSignedIn, getToken, props.piece.slug]);
  return <PieceViewer {...props} signedIn={Boolean(isSignedIn)} ForkAction={ForkButton} VisitorDownload={VisitorAction} mayEdit={isSignedIn && ownedSlug === props.piece.slug} DrawingSurface={DrawingSurface} ThreeEditor={ThreeEditor} hasLocalThree={slug=>Boolean(readLocalThree(slug))} getToken={getToken} captureAdditions={captureThumbnail} />;
}


function Download({ slug }: { slug: string }) {
  return <DownloadButton slug={slug} fetchFile={fetchPieceFile} />;
}

function PieceOwnerActions({ slug }: { slug: string }) {
  return <OwnerDownload slug={slug} ownsPiece={ownsPiece}><Download slug={slug} /></OwnerDownload>;
}

function ViewingInfo({ piece }: { piece: import('./api.js').PieceDetail }) {
  return <PieceInfoCard piece={piece} ownerAvailable={Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY)} />;
}

function PieceLove({ slug }: { slug: string }) {
  return <LoveButton key={slug} api={loveApi} target="pieces" slug={slug} />;
}

function PostLove({ slug }: { slug: string }) {
  return <LoveButton key={slug} api={loveApi} target="posts" slug={slug} />;
}

function NotFound() {
  return (
    <main className="page-shell not-found">
      <p>We could not find that.</p>
      <Link to="/">Back to AugmentrART</Link>
    </main>
  );
}

function SiteChrome({ onNavigate }: { onNavigate?(): void }) {
  const { search } = useLocation();
  const configured = Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY);
  if (new URLSearchParams(search).has('embed')) return null;
  return <SiteHeader {...(onNavigate ? { onNavigate } : {})}>
    {configured && <AuthControls checkAdmin={async (token) => { await adminApi.check(token); }} />}
    <PauseSkySwitch />
  </SiteHeader>;
}

export default function App() {
  const clerkConfigured = Boolean((import.meta as ImportMeta & { env: Record<string, string | undefined> }).env.VITE_CLERK_PUBLISHABLE_KEY);
  return (
    <ThumbnailContext.Provider value={ThumbnailTile}>
    <ViewingContext.Provider value={{ Embed: EmbedCode, Info: ViewingInfo, Header: SiteChrome }}>
    <BrowserRouter>
      <CelestialSky />
      {/* The embed page carries none of the site's corners. */}
      {window.self === window.top && <Routes>
        <Route path="/embed/:slug" element={null} />
        <Route path="*" element={<><SiteChrome />{clerkConfigured && <RoomNotice />}</>} />
      </Routes>}
      <Routes>
        {clerkConfigured && <>
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
          <Route path="/account" element={<AccountPage fetchProfile={fetchMyProfile} saveProfile={saveMyProfile} />} />
          <Route path="/account/security/*" element={<SecurityPage />} />
          <Route path="/workspace" element={<WorkspacePage NewPhoto={NewPhotoPiece} api={{ createWorkspacePiece, deleteWorkspacePiece, fetchWorkspacePieces }} Download={Download} />} />
          <Route path="/workspace/ai-pictures" element={<RunHistoryPage />} />
          <Route path="/workspace/create" element={<CreatePage api={{ createAiPiece, fetchAiStatus }} />} />
          <Route path="/workspace/uploads" element={<UploadsPage api={{ deleteUpload, uploadFile }} />} />
          <Route path="/workspace/piece/:slug" element={<EditorPage PhotoPicker={PhotoPicker} api={editorApi} Preview={EditorPreview} Picker={FilePicker} makePreviewDocument={previewDocument} thumbnails={thumbnailApi} Tile={ThumbnailTile} />} />
          <Route path="/workspace/piece/:slug/publish" element={<PublishPage api={publishingApi} captureServices={{ read: editorApi.read, files: editorApi.files, capture: thumbnailApi.capture }} />} />
          <Route path="/workspace/posts" element={<PostsPage api={postsApi} />} />
          <Route path="/workspace/posts/new" element={<PostWritePage api={postsApi} fetchPieces={fetchWorkspacePieces} />} />
          <Route path="/workspace/posts/:slug" element={<PostWritePage api={postsApi} fetchPieces={fetchWorkspacePieces} />} />
          <Route path="/admin" element={<AdminPage api={adminApi} backfill={thumbnailApi.backfill} SkyEditor={SkyEditor} />} />
        </>}
        <Route path="/" element={<GalleryHome />} />
        <Route path="/room" element={<CollectionRoom />} />
        <Route path="/room/image/:slug" element={<ImmersiveImage />} />
        <Route path="/piece/:slug" element={<PiecePage Viewer={ComposedPieceViewer} Controls={ControlBar} Embed={EmbedCode} OwnerAction={clerkConfigured ? PieceOwnerActions : undefined} Love={clerkConfigured ? PieceLove : undefined} />} />
        <Route path="/view/:slug" element={<PiecePage standalone Viewer={ComposedPieceViewer} Controls={ControlBar} Embed={EmbedCode} OwnerAction={clerkConfigured ? PieceOwnerActions : undefined} Love={clerkConfigured ? PieceLove : undefined} />} />
        <Route path="/embed/:slug" element={<EmbedPage />} />
        <Route path="/artist/:slug/wall" element={<ArtistWall useMicrophone={useRoomMicrophone} />} />
        <Route path="/artist/:slug" element={<ArtistPage />} />
        <Route path="/post/:slug" element={<PostPage api={postsApi} Love={clerkConfigured ? PostLove : undefined} />} />
        <Route path="/feed" element={<FeedPage api={{ fetchFeed }} Love={clerkConfigured ? { piece: PieceLove, post: PostLove } : undefined} />} />
        <Route path="/artists" element={<DirectoryPage fetchArtists={fetchDirectory} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
    </ViewingContext.Provider>
    </ThumbnailContext.Provider>
  );
}
