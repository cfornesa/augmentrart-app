const getToken = async () => 'owner';
export function useAuth() { return { getToken, isSignedIn: true }; }
export function useUser() { return { isSignedIn: true, user: null }; }
export function useClerk() { return {}; }
export function SignedIn() { return null; }
export function SignedOut() { return null; }
