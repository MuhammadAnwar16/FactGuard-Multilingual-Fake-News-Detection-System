import { ExternalLink } from "lucide-react";

import { percent } from "../lib/labels";

const KIND = { encyclopedia: "Encyclopedia", web: "Web page", "fact-check": "Published fact-check" };

function Item({ item, marked }) {
  return (
    <li className="border-t border-rule py-4 first:border-t-0">
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="textlink font-medium" dir="auto">
        {item.title}
        <ExternalLink size={14} aria-label="opens in a new tab" className="ms-1 inline align-baseline" />
      </a>
      <p className="text-sm text-soft">
        {item.source}, {KIND[item.kind].toLowerCase()}
        {marked && `, ${percent(item.strength)} certain`}
      </p>
      <blockquote dir="auto" className="mt-2 leading-relaxed">
        {marked ? <mark className="box-decoration-clone bg-marker px-0.5 text-ink">{item.passage}</mark> : item.passage}
      </blockquote>
    </li>
  );
}

function Column({ title, tone, items, empty }) {
  return (
    <section>
      <h3 className={`border-b-2 border-current pb-1 text-lg ${tone}`}>
        {title} ({items.length})
      </h3>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <Item key={item.url + item.passage} item={item} marked />
          ))}
        </ul>
      ) : (
        <p className="py-4 text-soft">{empty}</p>
      )}
    </section>
  );
}

export default function Evidence({ items }) {
  const by = (stance) => items.filter((item) => item.stance === stance);
  const neutral = by("neutral");
  if (!items.length) return null;
  return (
    <div>
      <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
        <Column
          title="Contradicts the claim"
          tone="text-contradicts"
          items={by("contradicts")}
          empty="No passage found against this claim."
        />
        <Column
          title="Supports the claim"
          tone="text-supports"
          items={by("supports")}
          empty="No passage found for this claim."
        />
      </div>
      {neutral.length > 0 && (
        <details className="mt-8 border-t border-rule pt-4">
          <summary className="cursor-pointer font-medium">
            Related passages that settle nothing ({neutral.length})
          </summary>
          <ul className="mt-2 max-w-3xl">
            {neutral.map((item) => (
              <Item key={item.url + item.passage} item={item} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
