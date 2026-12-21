const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const CLIENT_KEY = "factguard_client_id";

let getToken = null;
export const setTokenSource = (source) => {
  getToken = source;
};

/** A random id that lets a guest find their own history. Anyone holding it can read that history. */
function clientId() {
  let id = localStorage.getItem(CLIENT_KEY);
  if (!id) {
    // randomUUID needs a secure context (https or localhost); getRandomValues does not.
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    id = [...b]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
      .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
    localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function describe(status, body) {
  if (status === 429) return "You have made a lot of checks in a short time. Wait a minute and try again.";
  if (status === 404) return "That check was not found. It may have been deleted, or it belongs to someone else.";
  if (body?.text) return [].concat(body.text).join(" ");
  if (typeof body?.detail === "string") return body.detail;
  return "The server could not answer. Try again in a moment.";
}

async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (getToken) headers.Authorization = `Bearer ${await getToken()}`;
  else headers["X-Client-Id"] = clientId();

  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, { ...options, headers });
  } catch {
    throw new ApiError("Could not reach the FactGuard server. Check that the backend is running.", 0);
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(describe(response.status, body), response.status);
  return body;
}

export const analyze = (text, compareTo) =>
  request("/analyze/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, compare_to: compareTo }),
  });

export const getCheck = (id) => request(`/history/${encodeURIComponent(id)}/`);
export const listChecks = (page = 1) => request(`/history/?page=${page}`);
export const deleteCheck = (id) => request(`/history/${id}/`, { method: "DELETE" });
