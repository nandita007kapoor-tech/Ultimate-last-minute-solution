import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  updateProfile,
  updateEmail
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase only if we have a valid non-placeholder API key
const isConfigured = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "placeholder-api-key";

let app;
let auth: any = null;
const provider = new GoogleAuthProvider();

// Request Calendar scope to add/schedule events
provider.addScope("https://www.googleapis.com/auth/calendar.events");

if (isConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
  } catch (err) {
    console.error("Firebase initialization failed:", err);
  }
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  if (!auth) {
    if (onAuthFailure) onAuthFailure();
    return () => {};
  }

  return onAuthStateChanged(auth, async (user: any) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // If logged in via email or otherwise, trigger success without calendar token if none
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken || "");
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const signInEmail = async (email: string, password: string): Promise<User> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured.");
  }
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
};

export const signUpEmail = async (email: string, password: string): Promise<User> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured.");
  }
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  return credential.user;
};

export const resetPasswordEmail = async (email: string): Promise<void> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured.");
  }
  await sendPasswordResetEmail(auth, email);
};

export const updatePasswordEmail = async (password: string): Promise<void> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured.");
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No user is currently logged in.");
  }
  await updatePassword(user, password);
};

export const updateUserProfile = async (displayName: string): Promise<void> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured.");
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No user is currently logged in.");
  }
  await updateProfile(user, { displayName });
};

export const updateUserEmail = async (email: string): Promise<void> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured.");
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error("No user is currently logged in.");
  }
  await updateEmail(user, email);
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  if (!auth) {
    throw new Error("Firebase Auth is not configured. Please complete Google Calendar Setup.");
  }

  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to get access token from Google sign in");
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error("Sign in error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const logout = async () => {
  if (auth) {
    await auth.signOut();
  }
  cachedAccessToken = null;
};

export const getIsFirebaseConfigured = () => {
  return isConfigured;
};

export const getAuthInstance = () => {
  return auth;
};
