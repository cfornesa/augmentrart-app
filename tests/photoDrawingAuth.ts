// The token reader changes identity on every render, as an auth provider may do.
export function useAuth() {
  return { isSignedIn: true, userId: 'fixture', getToken: async () => 'fixture' };
}
