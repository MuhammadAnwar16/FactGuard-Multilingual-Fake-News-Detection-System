import { NavLink, Link } from "react-router-dom";

import { signOut, useAuth } from "../lib/auth";
import { signInAvailable } from "../lib/firebase";

const link = ({ isActive }) =>
  `py-1 ${isActive ? "border-b-2 border-ink font-medium" : "border-b-2 border-transparent hover:border-rule"}`;

export default function Header() {
  const { user, ready } = useAuth();
  return (
    <header className="no-print border-b border-rule">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-4 sm:px-6">
        <Link to="/" className="font-head text-xl font-semibold">
          FactGuard
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <NavLink to="/" end className={link}>
            Check
          </NavLink>
          <NavLink to="/history" className={link}>
            History
          </NavLink>
          <NavLink to="/method" className={link}>
            Method
          </NavLink>
          {signInAvailable && ready && !user && (
            <NavLink to="/sign-in" className={link}>
              Sign in
            </NavLink>
          )}
          {user && (
            <button type="button" onClick={signOut} className="py-1" title={user.email ?? undefined}>
              Sign out
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
