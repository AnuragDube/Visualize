import { test, expect } from "vitest";
import { storyText } from "./main";
import { processFile } from "./engine";
import data from "./filings.json";
const sample = processFile(JSON.stringify(data));
test("the story traces losses, recovery and a reporting gap", () => {
  const text = storyText(sample.rows).join(" ");
  for (const detail of [
    "₹3.1 lakh",
    "2017–18",
    "₹22.6 lakh",
    "2020–21",
    "₹29.8 lakh",
    "₹11.246 cr",
    "₹1.023 cr",
  ])
    expect(text).toContain(detail);
  expect(text).not.toContain("growth");
});
test("event-only and single-year inputs avoid invented turning points", () => {
  expect(storyText([])[1]).toBe("");
  expect(storyText([sample.rows[0]])).toEqual([
    "The company lost ₹3.1 lakh in FY 2016–17.",
    "",
  ]);
  expect(storyText([sample.rows[1]])[0]).toContain("earned ₹4.1 lakh");
});
