import { expect, test, vi, afterEach } from "vitest";
import { ask } from "./api/ask";
import { requestSchema, evidence, summaryQuestion } from "./ai";
import { processFile } from "./engine";
import sample from "./filings.json";
const report = processFile(JSON.stringify(sample));
const payload = requestSchema.parse({
  ...evidence(report),
  history: [],
  question: summaryQuestion,
});
afterEach(() => vi.unstubAllGlobals());
test("normalized evidence with revision, warnings and gaps", () => {
  expect(payload.records).toHaveLength(18);
  expect(payload.records.find((r) => r.status === "Revised")?.profit).toBe(
    2980000,
  );
  expect(payload.gaps).toEqual([2020]);
  expect(JSON.stringify(payload).length).toBeLessThan(12000);
  expect(requestSchema.safeParse({ ...payload, question: " " }).success).toBe(
    false,
  );
});
test("accept only known filing IDs and explain rate limits", async () => {
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  const answer = (id: string) =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              answer: "Review this filing",
              ids: [id],
            }),
          },
        },
      ],
    });
  mock
    .mockResolvedValueOnce(answer(payload.records[0].id))
    .mockResolvedValueOnce(answer("invented"))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  expect(await ask(payload, "test")).toHaveProperty("ids", [
    payload.records[0].id,
  ]);
  expect(await ask(payload, "test")).toHaveProperty(
    "error",
    expect.stringContaining("unknown"),
  );
  expect(await ask(payload, "test")).toHaveProperty(
    "error",
    expect.stringContaining("limit"),
  );
});
test("links a quoted latest revenue even when the summary omits its ID", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                answer: "Revenue ₹11,24,60,000",
                ids: [],
              }),
            },
          },
        ],
      }),
    ),
  );
  expect(await ask(payload, "test")).toHaveProperty("ids", [
    payload.records.at(-1)!.id,
  ]);
});
