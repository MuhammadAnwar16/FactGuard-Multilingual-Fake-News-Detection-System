import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { listChecks, setTokenSource } from "../lib/api";

const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });

beforeEach(() => {
  // Recent Node versions define their own unusable localStorage, which hides jsdom's.
  const store = new Map();
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  vi.stubGlobal("fetch", vi.fn(async () => reply(200, { results: [] })));
});
afterEach(() => {
  setTokenSource(null);
  vi.unstubAllGlobals();
});

const sentHeaders = (call = 0) => fetch.mock.calls[call][1].headers;

test("a guest keeps the same valid id between requests", async () => {
  await listChecks();
  await listChecks();
  expect(sentHeaders()["X-Client-Id"]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(sentHeaders(1)["X-Client-Id"]).toBe(sentHeaders()["X-Client-Id"]);
});

test("a signed-in user sends a token and no guest id", async () => {
  setTokenSource(async () => "abc");
  await listChecks();
  expect(sentHeaders()).toEqual({ Authorization: "Bearer abc" });
});

test("errors become readable messages", async () => {
  fetch.mockResolvedValueOnce(reply(429, {}));
  await expect(listChecks()).rejects.toThrow(/Wait a minute/);
  fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(listChecks()).rejects.toThrow(/backend is running/);
});
