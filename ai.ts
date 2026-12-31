import { z } from "zod";
import type { processFile } from "./engine";

const turn = z.object({
  question: z.string().trim().min(1).max(600),
  answer: z.string().max(2400),
});
export const requestSchema = z.object({
  question: turn.shape.question,
  history: z.array(turn).max(3),
  records: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        form: z.string().max(120),
        filed: z.string(),
        year: z.number(),
        status: z.string(),
        revenue: z.number().optional(),
        profit: z.number().optional(),
        details: z.record(
          z.string(),
          z.union([z.string(), z.number(), z.array(z.string())]),
        ),
        warnings: z.array(z.string()),
      }),
    )
    .min(1)
    .max(200),
  gaps: z.array(z.number()),
});
export type Question = z.infer<typeof requestSchema>;

export function evidence(report: ReturnType<typeof processFile>) {
  const warnings = new Map<number, string[]>();
  for (const issue of report.issues) {
    for (const entry of issue.entries) {
      const list = warnings.get(entry.index) ?? [];
      list.push(issue.message);
      warnings.set(entry.index, list);
    }
  }
  const fields = [
    "directors",
    "capital_inr",
    "shareholders",
    "shares",
    "raised_inr",
    "lender",
    "amount_inr",
    "name",
    "unit",
  ];
  return {
    records: report.events.map((e) => ({
      id: e.id,
      form: e.raw.form,
      filed: e.date!,
      year: e.year!,
      status: e.status,
      revenue: e.revenue,
      profit: e.profit,
      details: Object.fromEntries(
        fields.filter((k) => Object.hasOwn(e.raw, k)).map((k) => [k, e.raw[k]]),
      ),
      warnings: warnings.get(e.index) ?? [],
    })),
    gaps: report.rows.filter((r) => !r.source).map((r) => r.year),
  };
}
export const summaryQuestion =
  "Tell the company story in three short sentences without any digits, amounts or dates. How did it start? How is it doing now? What should I double-check? Put supporting filing IDs in ids only.";
