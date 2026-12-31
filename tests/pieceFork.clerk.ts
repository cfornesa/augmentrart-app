export const useAuth = () => ({ isSignedIn: true, isLoaded: true, getToken: token });
async function token() { return 'fixture'; }
