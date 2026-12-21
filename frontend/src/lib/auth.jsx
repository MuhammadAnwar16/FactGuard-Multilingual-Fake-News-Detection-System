/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";

import { setTokenSource } from "./api";
import { loadAuth, signInAvailable } from "./firebase";

const AuthContext = createContext({ user: null, ready: true });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, ready: !signInAvailable });

  useEffect(() => {
    if (!signInAvailable) return undefined;
    let stop = () => {};
    let cancelled = false;
    loadAuth()
      .then(({ sdk, auth }) => {
        if (cancelled) return;
        stop = sdk.onAuthStateChanged(auth, (user) => {
          setTokenSource(user ? () => user.getIdToken() : null);
          setState({ user, ready: true });
        });
      })
      .catch(() => setState({ user: null, ready: true }));
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export async function signIn(email, password) {
  const { sdk, auth } = await loadAuth();
  return sdk.signInWithEmailAndPassword(auth, email, password);
}

export async function register(email, password) {
  const { sdk, auth } = await loadAuth();
  return sdk.createUserWithEmailAndPassword(auth, email, password);
}

export async function signInWithGoogle() {
  const { sdk, auth } = await loadAuth();
  return sdk.signInWithPopup(auth, new sdk.GoogleAuthProvider());
}

export async function signOut() {
  const { sdk, auth } = await loadAuth();
  return sdk.signOut(auth);
}
