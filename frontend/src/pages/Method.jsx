import { languageName, percent, VERDICTS } from "../lib/labels";

// The file is created by "manage.py evaluate"; the page has to work without it.
const [report = {}] = Object.values(
  import.meta.glob("../../../backend/factcheck/data/evaluation.json", { eager: true, import: "default" }),
);

const STEPS = [
  ["Read it", "Roman Urdu is converted to Urdu script. Other languages are used as they are."],
  ["Find the names", "A multilingual BERT model picks out people, places and organisations in the claim."],
  [
    "Search",
    "Those names and the claim are looked up in Wikipedia, in the claim's own language and in English, and on the web. Social media is left out.",
  ],
  [
    "Keep what is relevant",
    "Every document is cut into short passages. A sentence model that works across languages keeps the ones closest in meaning to the claim.",
  ],
  [
    "Compare",
    "An inference model (mDeBERTa) reads each passage next to the claim and decides whether it supports it, contradicts it, or does neither.",
  ],
  [
    "Weigh",
    "The strongest sources on each side are added up. If neither side clearly wins, the answer is “not verified”.",
  ],
];

const cell = "border-b border-rule px-3 py-2 text-start";

export default function Method() {
  const { claims, nli, roman } = report;
  return (
    <div className="max-w-3xl space-y-12">
      <div>
        <h1 className="text-4xl">How it works</h1>
        <ol className="mt-8 list-decimal space-y-5 ps-6">
          {STEPS.map(([title, text]) => (
            <li key={title} className="ps-2">
              <h2 className="text-lg">{title}</h2>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>

      {!claims && (
        <section>
          <h2 className="text-2xl">Accuracy</h2>
          <p className="mt-3">
            Not measured yet for this version. The test claims and the command that measures it are in the source code.
          </p>
        </section>
      )}

      {claims && <section>
        <h2 className="text-2xl">Test on whole claims</h2>
        <p className="mt-3">
          On {claims.n} test claims written for this project, FactGuard gave the right answer for{" "}
          <strong>{percent(claims.accuracy)}</strong>. When it committed to “supported” or “contradicted”, it was right{" "}
          <strong>{percent(claims.accuracy_when_decided)}</strong> of the time ({claims.decided} claims). Measured{" "}
          {claims.date}.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-t border-rule tabular-nums">
            <caption className="pb-2 text-start text-soft">What it answered, for each correct answer</caption>
            <thead>
              <tr>
                <th scope="col" className={cell}>Correct answer</th>
                {Object.values(VERDICTS).map((v) => (
                  <th key={v.word} scope="col" className={cell}>{v.word}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.keys(VERDICTS).map((gold) => (
                <tr key={gold}>
                  <th scope="row" className={`${cell} font-normal`}>{VERDICTS[gold].word}</th>
                  {Object.keys(VERDICTS).map((p) => (
                    <td key={p} className={`${cell} ${gold === p ? "bg-marker font-medium" : ""}`}>
                      {claims.confusion[gold][p]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-soft">
          This is a small set of mostly well-known facts and rumours, so treat it as a sanity check. Breaking news is
          harder and will score lower.
        </p>
      </section>}

      {roman && <section>
        <h2 className="text-2xl">Roman Urdu</h2>
        <p className="mt-3">
          On {roman.n} separate Roman Urdu claims, the right answer came back for <strong>{percent(roman.accuracy)}</strong>.
          Measured {roman.date}.
        </p>
      </section>}

      {claims && nli && <section>
        <h2 className="text-2xl">Results by language</h2>
        <p className="mt-3">
          The second column tests the comparison model alone on XNLI, a public benchmark, with {nli.by_language.en.n}{" "}
          examples per language.
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-t border-rule tabular-nums">
            <thead>
              <tr>
                <th scope="col" className={cell}>Language</th>
                <th scope="col" className={cell}>Whole claims</th>
                <th scope="col" className={cell}>Comparison model (XNLI)</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(claims.by_language).map(([code, r]) => (
                <tr key={code}>
                  <th scope="row" className={`${cell} font-normal`}>{languageName(code)}</th>
                  <td className={cell}>{Math.round(r.accuracy * r.n)} of {r.n}</td>
                  <td className={cell}>{nli.by_language[code] ? percent(nli.by_language[code].accuracy) : "not tested"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>}

      <section>
        <h2 className="text-2xl">Where it goes wrong</h2>
        <ul className="mt-3 list-disc space-y-2 ps-6">
          <li>It judges what sources say, not what is true. If the sources are wrong or missing, so is the answer.</li>
          {claims && (
            <li>
              It often accepts false claims. In the test above, {claims.confusion.FALSE.TRUE} false claims came back as
              “supported”, so read the sources before trusting that answer.
            </li>
          )}
          <li>An article that quotes a rumour in order to debunk it can be misread as supporting the rumour.</li>
          <li>Sarcasm, exact figures and claims with several parts are difficult. Check one statement at a time.</li>
          <li>Roman Urdu is converted to Urdu script first, and that can change a word. Check how it was read.</li>
        </ul>
      </section>
    </div>
  );
}
