import { expect, test } from "vitest";
import sample from "./filings.json";
import { processFile } from "./engine";
const run = (filings: unknown[]) =>
  processFile(JSON.stringify({ ...sample, filings }));
test("sample evidence and chart positions", () => {
  const { entries, events, rows, issues } = run(sample.filings);
  expect(entries).toHaveLength(19);
  expect(events).toHaveLength(18);
  expect(events.map((e) => e.date)).toEqual(events.map((e) => e.date).sort());
  expect(rows.map((r) => r.source?.revenue)).toEqual([
    1840000,
    9640000,
    21470000,
    19830000,
    undefined,
    41290000,
    63800000,
    891000,
    112460000,
  ]);
  expect(rows[5].source?.id).toBe("S1171");
  expect(rows[7].flag).toBe(true);
  expect(rows[7].source?.profit).toBe(77000);
  expect(rows[8].source?.profit).toBe(10230000);
  expect(issues.some((i) => i.entries.some((e) => e.id === "S1190"))).toBe(
    true,
  );
});
test("bad input", () => {
  for (const input of ["", "{}", "{", "null"])
    expect(() => processFile(input)).toThrow();
  for (const list of [[], Array(10001).fill(null), [null]])
    expect(() => run(list)).toThrow();
});
test("partial files and conflicts", () => {
  const [first, a] = sample.filings;
  const result = run([
    first,
    null,
    a,
    { ...a, revenue: 1 },
    { ...a, id: "other", filed: "31/02/2023" },
  ]);
  expect(result.events).toHaveLength(1);
  expect(result.entries[2].status).toBe("Conflict");
});
