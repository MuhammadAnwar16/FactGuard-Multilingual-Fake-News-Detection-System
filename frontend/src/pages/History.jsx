import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { deleteCheck, listChecks } from "../lib/api";
import { useAuth } from "../lib/auth";
import { formatDate, languageName, VERDICTS } from "../lib/labels";

export default function History() {
  const { user, ready } = useAuth();
  const [checks, setChecks] = useState(null);
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return undefined;
    let current = true;
    listChecks(page)
      .then((data) => {
        if (!current) return;
        setChecks((old) => {
          const kept = page === 1 ? [] : (old ?? []);
          const known = new Set(kept.map((c) => c.id));
          return [...kept, ...data.results.filter((c) => !known.has(c.id))];
        });
        setMore(Boolean(data.next));
      })
      .catch((e) => current && setError(e.message));
    return () => {
      current = false;
    };
  }, [ready, user, page]);

  async function remove(check) {
    if (!window.confirm(`Delete this check?\n\n${check.claim}`)) return;
    try {
      await deleteCheck(check.id);
      setChecks((old) => old.filter((c) => c.id !== check.id));
    } catch (e) {
      setError(e.message);
    }
  }

  const shown = (checks ?? []).filter((c) => !filter || c.verdict === filter);

  return (
    <div>
      <h1 className="text-4xl">Your checks</h1>
      <p className="mt-2 text-soft">
        {user ? "Saved to your account." : "Saved for this browser only. Clearing its data loses access to them."}
      </p>
      {error && <p role="alert" className="mt-6 font-medium text-contradicts">{error}</p>}
      {!checks && !error && <p className="mt-8">Loading…</p>}
      {checks?.length === 0 && (
        <p className="mt-8">
          Nothing yet. <Link to="/" className="textlink">Check your first claim</Link>
        </p>
      )}
      {checks?.length > 0 && (
        <>
          <label className="mt-8 mb-3 flex items-center gap-3">
            Show
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border border-soft bg-sheet px-2 py-1.5">
              <option value="">all verdicts</option>
              {Object.entries(VERDICTS).map(([key, v]) => (
                <option key={key} value={key}>
                  {v.word.toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <ul className="border-y border-rule">
            {shown.map((check) => (
              <li key={check.id} className="grid gap-x-6 gap-y-1 border-t border-rule py-4 first:border-t-0 sm:grid-cols-[8rem_1fr_auto]">
                <span className={`font-medium ${VERDICTS[check.verdict].tone}`}>{VERDICTS[check.verdict].word}</span>
                <span>
                  <Link to={`/check/${check.id}`} lang={check.language} dir="auto" className="textlink">
                    {check.claim}
                  </Link>
                  <span className="block text-sm text-soft">
                    {languageName(check.language)}, {formatDate(check.created_at)}
                  </span>
                </span>
                <button type="button" onClick={() => remove(check)} aria-label={`Delete: ${check.claim}`} className="justify-self-start p-1 text-soft hover:text-contradicts">
                  <Trash2 size={18} aria-hidden />
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="py-4 text-soft">None with this verdict.</li>}
          </ul>
          {more && (
            <button type="button" onClick={() => setPage(page + 1)} className="textlink mt-5">
              Show older checks
            </button>
          )}
        </>
      )}
    </div>
  );
}
