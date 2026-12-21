export const useAuth = () => ({ isSignedIn: true, getToken: token });
async function token() { return 'fixture'; }
