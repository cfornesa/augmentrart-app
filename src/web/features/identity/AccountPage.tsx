import { useAuth, useUser } from '@clerk/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ARTIST_ACCENTS, type ArtistAccent } from '../../../core/artistAccent.js';
type ArtistProfile = { slug: string; name: string; bio: string; directoryListed: boolean; photoUrl: string | null; photoPublic: boolean; accent: ArtistAccent | null };
type ProfileField = 'name' | 'slug' | 'bio' | 'directoryListed' | 'photoPublic' | 'accent';
type IdentityApiErrorLike = Error & { status: number; code: string; field?: ProfileField };
type AccountPageProps = {
  fetchProfile(token: string, method?: 'GET' | 'DELETE'): Promise<ArtistProfile | void>;
  saveProfile(token: string, profile: ArtistProfile): Promise<ArtistProfile>;
};

function isIdentityApiError(error: unknown): error is IdentityApiErrorLike {
  return error instanceof Error && 'status' in error && 'code' in error;
}

const fieldMessage: Record<ProfileField, string> = {
  name: 'Name is needed.',
  slug: 'Address needs 3 to 40 letters, numbers or hyphens.',
  bio: 'Bio is too long.',
  directoryListed: 'Choose whether to show your artist page in the directory.',
  photoPublic: 'Choose whether to show your profile photo on your artist page.',
  accent: 'Choose an accent from the list.',
};

export default function AccountPage({ fetchProfile, saveProfile }: AccountPageProps) {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken, signOut } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ArtistProfile | null>(null);
  const [originalSlug, setOriginalSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [askingToDelete, setAskingToDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const loadedProfile = await fetchProfile(token);
      if (!loadedProfile) throw new Error('Profile response was empty');
      setProfile(loadedProfile);
      setOriginalSlug(loadedProfile.slug);
    } catch (error) {
      if (isIdentityApiError(error) && error.status === 401) navigate('/sign-in');
      else if (isIdentityApiError(error) && error.code === 'account_deleted') setDeleted(true);
      else setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [fetchProfile, getToken, navigate]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) { navigate('/sign-in'); return; }
    void load();
  }, [isLoaded, isSignedIn, load, navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSaved(false);
    setSaveFailed(false);
    setErrors({});
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      const savedProfile = await saveProfile(token, profile);
      setProfile(savedProfile);
      setOriginalSlug(savedProfile.slug);
      setSaved(true);
    } catch (error) {
      if (isIdentityApiError(error) && error.status === 401) navigate('/sign-in');
      else if (isIdentityApiError(error) && error.code === 'slug_taken') setErrors({ slug: 'That address is taken.' });
      else if (isIdentityApiError(error) && error.code === 'invalid' && error.field) setErrors({ [error.field]: fieldMessage[error.field] });
      else setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    setDeleteFailed(false);
    try {
      const token = await getToken();
      if (!token) { navigate('/sign-in'); return; }
      await fetchProfile(token, 'DELETE');
      setDeleted(true);
    } catch (error) {
      if (isIdentityApiError(error) && error.status === 401) navigate('/sign-in');
      else if (isIdentityApiError(error) && error.code === 'account_deleted') setDeleted(true);
      else setDeleteFailed(true);
    } finally {
      setDeleting(false);
    }
  }

  if (!isLoaded || loading) return <main className="account-page"><p className="state-message" role="status">Loading</p></main>;
  if (deleted) return (
    <main className="account-page">
      <p className="state-message" role="status">Your account was deleted. Contact the admin to bring it back.</p>
      <p><a className="account-security-link" href="/" onClick={async (event) => { event.preventDefault(); await signOut({ redirectUrl: '/' }); }}>Sign out</a></p>
    </main>
  );
  if (failed || !profile) return (
    <main className="account-page">
      <div className="state-message state-message--error" role="alert"><p>We could not load this. Try again.</p><button className="button" type="button" onClick={() => void load()}>Try again</button></div>
    </main>
  );

  return (
    <main className="account-page">
      <header className="account-heading"><div><p className="eyebrow">Your account</p><h1>Artist profile</h1></div><Link className="account-security-link" to="/account/security">Sign-in and security</Link></header>
      <form className="account-form" onSubmit={submit} noValidate>
        <label htmlFor="artist-name">Name</label>
        <input id="artist-name" value={profile.name} maxLength={80} onChange={(event) => { setProfile({ ...profile, name: event.target.value }); setSaved(false); setSaveFailed(false); setErrors({ ...errors, name: undefined }); }} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />
        {errors.name && <p className="field-error" id="name-error">{errors.name}</p>}

        <label htmlFor="artist-address">Address</label>
        <div className="address-input"><span>/artist/</span><input id="artist-address" value={profile.slug} maxLength={40} onChange={(event) => { setProfile({ ...profile, slug: event.target.value.toLowerCase() }); setSaved(false); setSaveFailed(false); setErrors({ ...errors, slug: undefined }); }} aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? 'address-error' : 'address-hint'} /></div>
        {errors.slug && <p className="field-error" id="address-error">{errors.slug}</p>}
        {profile.slug !== originalSlug && <p className="field-hint">Changing this address means the old link will stop working.</p>}
        <p className="field-hint" id="address-hint"><Link to={`/artist/${encodeURIComponent(profile.slug)}`}>See your artist page</Link></p>

        <label htmlFor="artist-bio">Bio</label>
        <textarea id="artist-bio" rows={5} maxLength={500} value={profile.bio} onChange={(event) => { setProfile({ ...profile, bio: event.target.value }); setSaved(false); setSaveFailed(false); setErrors({ ...errors, bio: undefined }); }} aria-invalid={Boolean(errors.bio)} aria-describedby={errors.bio ? 'bio-error' : undefined} />
        {errors.bio && <p className="field-error" id="bio-error">{errors.bio}</p>}
        <section className="account-page-group" aria-labelledby="your-page-heading">
          <h2 id="your-page-heading">Your page</h2>
          <label className="account-toggle" htmlFor="directory-listed">
            <span>Show me in the artist directory</span>
            <input id="directory-listed" type="checkbox" role="switch" checked={profile.directoryListed} onChange={(event) => { setProfile({ ...profile, directoryListed: event.target.checked }); setSaved(false); setSaveFailed(false); }} />
          </label>
          <p className="field-hint">Off unless you turn it on. When on, your name and bio appear on the Artists page. Your artist page and published pieces are public to anyone with the link either way. You can turn this off at any time and you leave the page at once.</p>
          <div className="account-photo-choice">
            {profile.photoUrl && <img className="account-photo-choice__image" src={profile.photoUrl} alt="Your profile photo" />}
            <div>
              <label className="account-toggle" htmlFor="photo-public">
                <span>Show my profile photo on my artist page</span>
                <input id="photo-public" type="checkbox" role="switch" checked={profile.photoPublic} onChange={(event) => { setProfile({ ...profile, photoPublic: event.target.checked }); setSaved(false); setSaveFailed(false); }} />
              </label>
              <p className="field-hint">Your photo comes from your sign-in profile. It shows on your artist page and on the Artists page only when this is on. Change the photo itself in Sign-in and security.</p>
            </div>
          </div>
          <fieldset className="accent-choice">
            <legend>Accent colour</legend>
            <div className="accent-choice__options">
              <label className="accent-option"><input type="radio" name="artist-accent" value="" checked={profile.accent === null} onChange={() => { setProfile({ ...profile, accent: null }); setSaved(false); setSaveFailed(false); }} /><span className="accent-option__swatch accent-option__swatch--default" aria-hidden="true" />Default</label>
              {ARTIST_ACCENTS.map((accent) => <label className="accent-option" key={accent.id}>
                <input type="radio" name="artist-accent" value={accent.id} checked={profile.accent === accent.id} onChange={() => { setProfile({ ...profile, accent: accent.id }); setSaved(false); setSaveFailed(false); }} />
                <span className="accent-option__swatch" style={{ backgroundColor: accent.color }} aria-hidden="true" />{accent.name}
              </label>)}
            </div>
          </fieldset>
        </section>
        {saveFailed && <p className="field-error" role="alert">We could not save this. Try again.</p>}
        <div className="account-actions"><button className="button" type="submit" disabled={saving}>{saving ? 'Saving' : 'Save'}</button>{saved && <p role="status">Saved</p>}</div>
        <Link className="account-security-mobile" to="/account/security">Sign-in and security</Link>
      </form>
      <section className="account-delete">
        {askingToDelete ? (
          <div className="account-delete-question">
            <p>This hides your artist page, every piece you published and your files. The admin can bring it back.</p>
            <button className="button account-delete-confirm" type="button" onClick={() => void deleteAccount()} disabled={deleting}>{deleting ? 'Deleting' : 'Delete'}</button>
            <button className="account-delete-keep" type="button" onClick={() => setAskingToDelete(false)} disabled={deleting}>Keep my account</button>
          </div>
        ) : (
          <button className="account-delete-link" type="button" onClick={() => setAskingToDelete(true)}>Delete my account</button>
        )}
        {deleteFailed && <p className="field-error" role="alert">We could not delete this. Try again.</p>}
      </section>
    </main>
  );
}
