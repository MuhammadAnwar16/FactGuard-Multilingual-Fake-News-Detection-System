export const VERDICTS = {
  TRUE: { word: "Supported", tone: "text-supports", block: "bg-supports" },
  FALSE: { word: "Contradicted", tone: "text-contradicts", block: "bg-contradicts" },
  UNVERIFIED: { word: "Not verified", tone: "text-unverified", block: "bg-unverified" },
};

const names = new Intl.DisplayNames(["en"], { type: "language" });

export function languageName(code) {
  try {
    return names.of(code);
  } catch {
    return code;
  }
}

export const percent = (value) => `${Math.round(value * 100)}%`;

export const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
