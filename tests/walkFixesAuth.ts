const getToken = async () => 'owner';
export function useAuth() { return { getToken, isLoaded: true, isSignedIn: true }; }
