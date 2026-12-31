import { z } from "zod";

const money = z.number().nonnegative();
const name = z.string().trim().min(1);
const loan = { lender: name, amount_inr: money };
const forms: Record<string, z.ZodObject<any>> = {
  Accounts: z.object({
    revenue: money,
    profit: z.number(),
    unit: z.enum(["rupees", "lakhs", "crores"]),
  }),
  Incorporation: z.object({ directors: z.array(name), capital_inr: money }),
  "Annual return": z.object({ shareholders: z.number().int().nonnegative() }),
  "Share allotment": z.object({
    shares: z.number().int().positive(),
    raised_inr: money,
  }),
  "Loan registered": z.object(loan),
  "Loan repaid": z.object(loan),
  "Director joined": z.object({ name }),
  "Director left": z.object({ name }),
};
const header = z.object({
  id: name,
  form: name,
  filed: name,
  financial_year: z.string().nullable(),
  note: z.string().optional(),
});
export const fy = (year: number) => year + "–" + String(year + 1).slice(-2);
function date(value: string) {
  const iso = value.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, "$3-$2-$1");
  if (
    /^\d{4}-\d\d-\d\d$/.test(iso) &&
    Number.isFinite(Date.parse(iso)) &&
    new Date(iso).toISOString().startsWith(iso)
  )
    return iso;
}
export type Entry = {
  index: number;
  id: string;
  raw: any;
  status: string;
  date?: string;
  year?: number;
  revenue?: number;
  profit?: number;
};
export function processFile(input: string) {
  let data;
  try {
    data = JSON.parse(input.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("Choose a non-empty, valid JSON file.");
  }
  const result = z
    .object({ company: name, filings: z.array(z.unknown()).min(1).max(10000) })
    .safeParse(data);
  if (!result.success)
    throw Error(
      "Include a company name and an array named filings with 1–10,000 records.",
    );
  const issues: { message: string; entries: Entry[]; resolved: boolean }[] = [];
  function report(message: string, entries: Entry[] = [], resolved = false) {
    issues.push({ message, entries, resolved });
  }
  const groups = new Map<string, Entry[]>();
  const entries = result.data.filings.map((raw: any, index) => {
    const entry: Entry = {
      raw,
      index,
      id: typeof raw?.id === "string" ? raw.id.trim() : "Row " + (index + 1),
      status: "Excluded",
    };
    const parsed = header.safeParse(raw);
    if (!parsed.success) {
      report(
        "Invalid " +
          parsed.error.issues[0].path.join(".") +
          ". Excluded from the story.",
        [entry],
      );
      return entry;
    }
    const { form, filed, financial_year } = parsed.data;
    const schema = Object.hasOwn(forms, form) ? forms[form] : undefined;
    const details = schema?.safeParse(raw);
    const year = Number(financial_year?.slice(0, 4));
    entry.date = date(filed);
    if (!entry.date)
      report("Invalid filing date. Excluded from chronological comparisons.", [
        entry,
      ]);
    else if (
      financial_year === null
        ? ["Accounts", "Annual return"].includes(form)
        : year < 1900 ||
          year > 2100 ||
          fy(year).replace("–", "-") !== financial_year
    )
      report("Invalid reporting period. Excluded from the story.", [entry]);
    else if (details && !details.success)
      report(
        "Invalid or missing " +
          details.error.issues.map((i) => i.path.join(".")).join(", ") +
          ". Excluded from calculations.",
        [entry],
      );
    else {
      entry.status = "Included";
      entry.year =
        year ||
        Number(entry.date.slice(0, 4)) -
          Number(Number(entry.date.slice(5, 7)) < 4);
      if (!schema) report("Unknown form. Shown as filed only.", [entry]);
      else if (
        Object.keys(raw).some(
          (key) =>
            !(
              Object.hasOwn(header.shape, key) ||
              Object.hasOwn(schema.shape, key)
            ),
        )
      )
        report("Additional fields retained in source only.", [entry]);
      if (form === "Accounts") {
        const factor =
          raw.unit === "lakhs" ? 100000 : raw.unit === "crores" ? 10000000 : 1;
        entry.revenue = Math.round(raw.revenue * factor * 100) / 100;
        entry.profit = Math.round(raw.profit * factor * 100) / 100;
        if (
          ![entry.revenue, entry.profit].every((n) =>
            Number.isSafeInteger(Math.round(n * 100)),
          )
        ) {
          entry.status = "Excluded";
          report("Amounts exceed safe calculation range. Excluded.", [entry]);
        } else if (factor !== 1)
          report(
            "Converted " + raw.unit + " to INR for comparison.",
            [entry],
            true,
          );
      }
      if (filed !== entry.date)
        report("Parsed day/month/year as " + entry.date + ".", [entry], true);
    }
    const group = groups.get(entry.id) ?? [];
    group.push(entry);
    groups.set(entry.id, group);
    return entry;
  });
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const keys = group.map((e) =>
      JSON.stringify(
        { ...e.raw, filed: e.date ?? e.raw.filed },
        Object.keys(e.raw).sort(),
      ),
    );
    if (new Set(keys).size === 1) {
      group.slice(1).forEach((e) => (e.status = "Duplicate"));
      report(
        "Equivalent filings after date normalization. Counted once.",
        group,
        true,
      );
    } else {
      group.forEach((e) => (e.status = "Conflict"));
      report(
        "Conflicting filing ID. All versions withheld from calculations.",
        group,
      );
    }
  }
  const events = entries
    .filter((e) => e.status === "Included")
    .sort((a, b) => a.date!.localeCompare(b.date!));
  if (!events.length)
    throw Error(
      "No usable filings. Check IDs, forms, dates, financial years and amounts.",
    );
  const accounts = events.filter((e) => e.raw.form === "Accounts");
  const years = accounts.map((e) => e.year!);
  const rows = Array.from(
    { length: years.length ? Math.max(...years) - Math.min(...years) + 1 : 0 },
    (_, i) => {
      const year = Math.min(...years) + i;
      const versions = accounts.filter((e) => e.year === year);
      let source: Entry | undefined = versions[0];
      if (!source)
        report("FY " + fy(year) + " accounts unavailable. Left a gap.");
      if (versions.length > 1) {
        const revised = versions.filter((e) =>
          /^revised$/i.test(e.raw.note?.trim()),
        );
        source =
          revised.length === 1 && revised[0] === versions.at(-1)
            ? revised[0]
            : undefined;
        versions.forEach(
          (e) =>
            (e.status = source
              ? e === source
                ? "Revised"
                : "Superseded"
              : "Unresolved"),
        );
        report(
          source
            ? "Used explicit revision " +
                source.id +
                " instead of earlier figures."
            : "Multiple statements without a clear revision. Figures withheld.",
          versions,
          !!source,
        );
      }
      if (
        !events.some((e) => e.year === year && e.raw.form === "Annual return")
      )
        report(
          "FY " +
            fy(year) +
            " annual return unavailable. Shareholder count unknown.",
        );
      return { year, source, versions, flag: false };
    },
  );
  for (const [i, row] of rows.entries()) {
    const current = row.source?.revenue;
    if (current === undefined) continue;
    const neighbors = [rows[i - 1], rows[i + 1]].map((r) => r?.source?.revenue);
    if (
      neighbors.every(
        (n) =>
          n !== undefined && n > 0 && (current < n / 10 || current > n * 10),
      )
    ) {
      row.flag = true;
      report(
        "FY " +
          fy(row.year) +
          " revenue differs more than tenfold from both neighbors. Verify units (lakhs vs crores). Kept reported figures and withheld adjacent growth.",
        row.versions,
      );
    }
  }
  for (const e of events.filter((e) => e.raw.form === "Loan repaid")) {
    const matches = events.filter(
      (m) =>
        m.raw.form === "Loan registered" &&
        m.raw.lender === e.raw.lender &&
        m.raw.amount_inr === e.raw.amount_inr,
    );
    if (!matches.some((m) => m.date! <= e.date!))
      report(
        "No earlier matching registration. Loan identity and repayment status unverified. Dates retained.",
        [e, ...matches],
      );
  }
  return { company: result.data.company, entries, events, rows, issues };
}
