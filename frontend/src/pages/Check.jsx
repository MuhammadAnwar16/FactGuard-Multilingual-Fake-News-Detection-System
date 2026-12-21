import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import ClaimForm from "../components/ClaimForm";
import Details from "../components/Details";
import Evidence from "../components/Evidence";
import Verdict from "../components/Verdict";
import { analyze, getCheck } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function Check() {
  const { id } = useParams();
  const { state } = useLocation();
  const { ready } = useAuth();
  const navigate = useNavigate();
  const [check, setCheck] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const outcome = useRef(null);

  const shown = id && check && String(check.id) === id ? check : null;

  useEffect(() => {
    if (!id || !ready || shown) return undefined;
    let current = true;
    getCheck(id)
      .then((found) => current && (setCheck(found), setError("")))
      .catch((e) => current && setError(e.message));
    return () => {
      current = false;
    };
  }, [id, ready, shown]);

  useEffect(() => {
    if (shown) outcome.current?.focus();
  }, [shown]);

  async function submit(text, compare) {
    setBusy(true);
    setError("");
    try {
      const made = await analyze(text, compare);
      setCheck(made);
      navigate(`/check/${made.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (id) {
    return (
      <div className="space-y-10">
        {error && <p role="alert" className="font-medium text-contradicts">{error}</p>}
        {!shown && !error && <p>Loading the check…</p>}
        {shown && (
          <article ref={outcome} tabIndex={-1} className="space-y-10 outline-none">
            <Verdict check={shown} />
            <Evidence items={shown.result.evidence} />
            <Details result={shown.result} />
          </article>
        )}
        <p className="no-print flex gap-6">
          <Link to="/" className="action">
            Check another claim
          </Link>
          {shown && (
            <button type="button" onClick={() => window.print()} className="textlink">
              Print or save as PDF
            </button>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1fr_17rem]">
      <div>
        <h1 className="text-4xl leading-tight sm:text-5xl">Check a claim against its sources</h1>
        <p className="mt-4 mb-8 max-w-2xl text-lg text-soft">
          Write it in Urdu, Roman Urdu, English, Arabic, Hindi or another language. You get the passages that support it and the
          ones that contradict it, each with a link.
        </p>
        <ClaimForm onSubmit={submit} busy={busy || !ready} initialText={state?.text} />
        <div role="status" className="mt-6">
          {busy && "Searching Wikipedia and the web, then comparing each passage with the claim. The first check after the server starts takes longer, because the models have to load."}
        </div>
        {error && <p role="alert" className="mt-6 font-medium text-contradicts">{error}</p>}
      </div>
      <aside className="border-t border-rule pt-5 lg:border-t-0 lg:border-s lg:ps-6 lg:pt-1">
        <h2 className="text-lg">What it can check</h2>
        <p className="mt-2">Facts that someone has written about: places, people, dates, records, science, known rumours.</p>
        <h2 className="mt-5 text-lg">What it cannot</h2>
        <p className="mt-2">
          Opinions, predictions, private events, or news from the last few hours. It answers “not verified” when the
          sources do not settle it.
        </p>
        <p className="mt-5">
          <Link to="/method" className="textlink">
            How it works and where it goes wrong
          </Link>
        </p>
      </aside>
    </div>
  );
}
