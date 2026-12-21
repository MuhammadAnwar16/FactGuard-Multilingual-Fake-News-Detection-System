const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const signInAvailable = Boolean(config.apiKey && config.projectId);

let loading;

/** Firebase is only downloaded when sign-in is configured. */
export function loadAuth() {
  loading ??= Promise.all([import("firebase/app"), import("firebase/auth")]).then(([app, sdk]) => ({
    sdk,
    auth: sdk.getAuth(app.initializeApp(config)),
  }));
  return loading;
}
