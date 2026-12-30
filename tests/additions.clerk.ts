// The browser proof is signed out. Room download controls still call useAuth.
export const useAuth = () => ({ isSignedIn:false, isLoaded:true, getToken:async()=>null });
export const useUser = () => ({isLoaded:true,isSignedIn:false,user:null});
export const useClerk = () => ({});
export const ClerkProvider = () => null;
export const Show = () => null;
export const SignIn = () => null;
export const SignUp = () => null;
export const UserProfile = () => null;
