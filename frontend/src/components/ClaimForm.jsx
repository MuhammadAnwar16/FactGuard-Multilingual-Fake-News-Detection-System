import { Loader2, Paperclip } from "lucide-react";
import { useRef, useState } from "react";

import { readFile } from "../lib/readFile";

const MAX = 1000;
const EXAMPLES = [
  { lang: "ur", text: "تاج محل پاکستان میں واقع ہے۔" },
  { lang: "ur-Latn", text: "Quaid e Azam Karachi mein paida huay thay" },
  { lang: "en", text: "Humans only use ten percent of their brains." },
  { lang: "ar", text: "استضافت قطر كأس العالم 2022." },
];

export default function ClaimForm({ onSubmit, busy, initialText = "" }) {
  const [text, setText] = useState(initialText);
  const [compare, setCompare] = useState("");
  const [reading, setReading] = useState("");
  const [error, setError] = useState("");
  const file = useRef(null);
  const length = text.trim().length;

  function submit(event) {
    event.preventDefault();
    if (length < 8) setError("Write the claim as a full sentence.");
    else if (length > MAX) setError(`Keep only the sentence you want checked. The limit is ${MAX} characters.`);
    else {
      setError("");
      onSubmit(text.trim(), compare.trim());
    }
  }

  async function pick(event) {
    const chosen = event.target.files[0];
    event.target.value = "";
    if (!chosen) return;
    setError("");
    setReading("Reading the file…");
    try {
      const found = await readFile(chosen, (p) => setReading(`Reading the image, ${p}%`));
      if (found) setText(found);
      else setError("No text was found in that file. A scanned PDF has to be uploaded as an image.");
    } catch (e) {
      setError(e.message === "Use a text file, a PDF or an image." ? e.message : "That file could not be read.");
    } finally {
      setReading("");
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="claim" className="mb-2 block font-medium">
        The claim, in one sentence
      </label>
      <textarea
        id="claim"
        rows={3}
        dir="auto"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby="claim-help"
        className="field text-lg"
      />
      <div id="claim-help" className="mt-1 flex flex-wrap justify-between gap-x-6 text-sm">
        <span role="alert" className="font-medium text-contradicts">
          {error}
        </span>
        <span className={length > MAX ? "font-medium text-contradicts" : "text-soft"}>
          {length} / {MAX}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={busy || Boolean(reading)} className="action">
          {busy && <Loader2 size={18} aria-hidden className="motion-safe:animate-spin" />}
          {busy ? "Checking" : "Check this claim"}
        </button>
        <button
          type="button"
          disabled={busy || Boolean(reading)}
          onClick={() => file.current.click()}
          className="inline-flex items-center gap-2"
        >
          <Paperclip size={18} aria-hidden />
          <span className="textlink">{reading || "Read text from a file or photo"}</span>
        </button>
        <input ref={file} type="file" hidden accept=".txt,text/plain,application/pdf,image/*" onChange={pick} />
      </div>

      <details className="mt-5">
        <summary className="cursor-pointer text-soft">Compare it with another text</summary>
        <label htmlFor="compare" className="mt-3 mb-1 block text-sm">
          For example the original statement, to see how close the wording is in meaning
        </label>
        <textarea
          id="compare"
          rows={2}
          dir="auto"
          maxLength={5000}
          value={compare}
          onChange={(e) => setCompare(e.target.value)}
          className="field"
        />
      </details>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <span className="text-soft">Or try one of these:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example.lang}
            type="button"
            lang={example.lang}
            dir="auto"
            disabled={busy}
            onClick={() => {
              setError("");
              setText(example.text);
            }}
            className="textlink text-start"
          >
            {example.text}
          </button>
        ))}
      </div>
    </form>
  );
}
