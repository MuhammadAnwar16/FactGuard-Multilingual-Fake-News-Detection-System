import { useState } from "react";
import { Navigate } from "react-router-dom";

import { register, signIn, signInWithGoogle, useAuth } from "../lib/auth";
import { signInAvailable } from "../lib/firebase";

const MESSAGES = {
  "auth/invalid-credential": "The email or password is wrong.",
  "auth/user-not-found": "The email or password is wrong.",
  "auth/wrong-password": "The email or password is wrong.",
  "auth/email-already-in-use": "There is already an account with this email. Sign in instead.",
  "auth/weak-password": "Use a password of at least 6 characters.",
  "auth/invalid-email": "That email address is not valid.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/network-request-failed": "No connection to the sign-in service.",
};
const CANCELLED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];

export default function SignIn() {
  const { user } = useAuth();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  if (!signInAvailable) {
    return <p>Sign-in is not set up on this server. You can use FactGuard without an account.</p>;
  }

  async function attempt(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      if (!CANCELLED.includes(e.code)) setError(MESSAGES[e.code] ?? "Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    attempt(() => (creating ? register : signIn)(email, password));
  }

  return (
    <div className="max-w-sm">
      <h1 className="text-4xl">{creating ? "Create an account" : "Sign in"}</h1>
      <p className="mt-2 text-soft">An account keeps your history on every device.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block">
          Email
          <input name="email" type="email" required autoComplete="email" className="field mt-1" />
        </label>
        <label className="block">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={creating ? 6 : undefined}
            autoComplete={creating ? "new-password" : "current-password"}
            className="field mt-1"
          />
        </label>
        {error && <p role="alert" className="font-medium text-contradicts">{error}</p>}
        <button type="submit" disabled={busy} className="action w-full">
          {creating ? "Create account" : "Sign in"}
        </button>
      </form>
      <button type="button" disabled={busy} onClick={() => attempt(signInWithGoogle)} className="mt-3 w-full border border-soft px-5 py-2.5 font-medium">
        Continue with Google
      </button>
      <button type="button" onClick={() => setCreating(!creating)} className="textlink mt-6">
        {creating ? "I already have an account" : "Create an account"}
      </button>
    </div>
  );
}
