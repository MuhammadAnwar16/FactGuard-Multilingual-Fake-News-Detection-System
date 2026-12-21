import { Link } from "react-router-dom";

import { languageName, VERDICTS } from "../lib/labels";

export default function Verdict({ check }) {
  const { result } = check;
  const verdict = VERDICTS[check.verdict];
  return (
    <section aria-labelledby="verdict" className="border border-rule bg-sheet">
      <div className="grid sm:grid-cols-[13rem_1fr]">
        <div className={`${verdict.block} flex flex-col justify-center px-5 py-5 text-white`}>
          <h2 id="verdict" className="text-2xl">
            {verdict.word}
          </h2>
          {check.verdict !== "UNVERIFIED" && <p className="text-sm">{check.confidence >= 0.85 ? "Clear" : "Moderate"} evidence</p>}
        </div>
        <div className="px-5 py-5">
          {result.original && <p className="text-lg font-medium">{result.original}</p>}
          <p lang={check.language} dir="auto" className="text-lg font-medium">
            {check.claim}
          </p>
          {result.original && (
            <p className="mt-1">
              Your Roman Urdu was read as the Urdu above. If that is not what you meant,{" "}
              <Link to="/" state={{ text: check.claim }} className="textlink">
                correct it and check again
              </Link>
              .
            </p>
          )}
          <p className="mt-2">{result.explanation}</p>
          {result.failed_sources.length > 0 && (
            <p className="mt-2 font-medium text-unverified">
              {result.failed_sources.join(" and ")} did not fully answer, so this check used fewer sources than usual.
            </p>
          )}
          <p className="mt-2 text-sm text-soft">
            {languageName(check.language)}, {result.documents_searched} documents searched in {result.seconds} s
          </p>
        </div>
      </div>
    </section>
  );
}
