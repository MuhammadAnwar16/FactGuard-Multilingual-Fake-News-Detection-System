import { percent } from "../lib/labels";

const ENTITY = { PER: "person", ORG: "organisation", LOC: "place", DATE: "date" };

export default function Details({ result }) {
  const { entities, sentiment, similarity } = result;
  return (
    <section aria-labelledby="details" className="border-t border-rule pt-6">
      <h2 id="details" className="text-lg">
        About the wording
      </h2>
      <p className="text-sm text-soft">None of this affects the verdict.</p>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[11rem_1fr]">
        <dt className="text-soft">Names found</dt>
        <dd dir="auto">
          {entities.length
            ? entities.map((e) => `${e.text} (${ENTITY[e.label] ?? e.label.toLowerCase()})`).join(", ")
            : "None"}
        </dd>
        {sentiment && (
          <>
            <dt className="text-soft">Tone</dt>
            <dd>
              {sentiment.label}, {percent(sentiment.score)} certain
            </dd>
          </>
        )}
        {similarity && (
          <>
            <dt className="text-soft">Similarity to second text</dt>
            <dd>
              {similarity.label}, {percent(Math.max(0, similarity.score))}
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}
