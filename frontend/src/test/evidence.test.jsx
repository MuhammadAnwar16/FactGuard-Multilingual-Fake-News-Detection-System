import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import Evidence from "../components/Evidence";

afterEach(cleanup);

const item = (stance, passage) => ({
  title: "Page", url: "https://example.org/a", source: "example.org", kind: "web", passage, stance, strength: 0.9, relevance: 0.8,
});

test("passages land in the column matching their stance", () => {
  render(<Evidence items={[item("supports", "for it"), item("contradicts", "against it"), item("neutral", "neither")]} />);
  const column = (name) => within(screen.getByRole("heading", { name }).closest("section"));
  expect(column(/^Supports the claim \(1\)/).getByText("for it")).toBeTruthy();
  expect(column(/^Contradicts the claim \(1\)/).getByText("against it")).toBeTruthy();
  expect(screen.getByText(/settle nothing \(1\)/)).toBeTruthy();
});

test("passages from the web are shown as text, never as HTML", () => {
  const { container } = render(<Evidence items={[item("supports", "<img src=x onerror=alert(1)>")]} />);
  expect(container.querySelector("img")).toBeNull();
});
