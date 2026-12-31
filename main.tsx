import React, { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { processFile, fy, type Entry } from "./engine";
import "./style.css";
import Assistant from "./Assistant";

type Report = ReturnType<typeof processFile>;
const number = (n: number) =>
  n.toLocaleString("en-IN", { maximumFractionDigits: 6 });
const amount = (n?: number) =>
  n === undefined
    ? "Unavailable"
    : (n < 0 ? "−" : "") +
      "₹" +
      (Math.abs(n) >= 1e7
        ? number(Math.abs(n) / 1e7) + " cr"
        : Math.abs(n) >= 1e5
          ? number(Math.abs(n) / 1e5) + " lakh"
          : number(Math.abs(n)));
const date = (e: Entry) =>
  new Date(e.date! + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const margin = (e?: Entry) =>
  e?.revenue ? ((e.profit! / e.revenue) * 100).toFixed(1) + "%" : "Unavailable";
export function storyText(rows: Report["rows"]) {
  const known = rows.flatMap((r) => (r.source ? [r.source] : []));
  if (!known.length) return ["Company events from the available filings", ""];
  const first = known[0],
    last = known.at(-1)!;
  const result = (e: Entry) =>
    e.profit === 0
      ? "broke even"
      : (e.profit! < 0 ? "lost " : "earned ") + amount(Math.abs(e.profit!));
  const firstGain = known.find((e) => e.profit! > 0);
  const headline =
    first.profit! < 0 && firstGain
      ? `After losing ${amount(-first.profit!)} in FY ${fy(first.year!)}, the company first reported a profit in FY ${fy(firstGain.year!)}.`
      : `The company ${result(first)} in FY ${fy(first.year!)}.`;
  const loss = known.find(
    (e) => e.profit! < 0 && firstGain && e.year! > firstGain.year!,
  );
  const recovery =
    loss && known.find((e) => e.year! > loss.year! && e.profit! > 0);
  const gap = rows.find((r) => !r.source && !r.versions.length);
  const sentences = [];
  if (loss && loss !== last)
    sentences.push(`It lost ${amount(-loss.profit!)} in FY ${fy(loss.year!)}.`);
  if (gap) sentences.push(`FY ${fy(gap.year)} accounts are missing.`);
  if (recovery)
    sentences.push(
      `By FY ${fy(recovery.year!)}, it was profitable again, earning ${amount(recovery.profit)}.`,
    );
  if (
    last !== first &&
    recovery !== last &&
    !(first.profit! < 0 && firstGain === last)
  )
    sentences.push(
      `In FY ${fy(last.year!)}, it reported ${amount(last.revenue)} in revenue and ${last.profit! < 0 ? "a loss of " : "a profit of "}${amount(Math.abs(last.profit!))}.`,
    );
  return [headline, sentences.join(" ")];
}

function Revision({ versions }: { versions: Entry[] }) {
  const revised = versions.at(-1)!;
  const original = versions[0];
  const change = (n: number) =>
    n === 0 ? "unchanged" : (n > 0 ? "up " : "down ") + amount(Math.abs(n));
  return (
    <article className="revision">
      <h3>FY {fy(revised.year!)} · Revised accounts</h3>
      <p>
        Revenue {change(revised.revenue! - original.revenue!)} · Profit{" "}
        {change(revised.profit! - original.profit!)}
      </p>
      <table>
        <thead>
          <tr>
            <th>FY {fy(revised.year!)}</th>
            <th>
              Original
              <br />
              <small>{original.id}</small>
            </th>
            <th>
              Revised · used
              <br />
              <small>{revised.id}</small>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Filed</th>
            <td>{date(original)}</td>
            <td>{date(revised)}</td>
          </tr>
          <tr>
            <th scope="row">Revenue</th>
            <td>{amount(original.revenue)}</td>
            <td>{amount(revised.revenue)}</td>
          </tr>
          <tr>
            <th scope="row">Profit</th>
            <td>{amount(original.profit)}</td>
            <td>{amount(revised.profit)}</td>
          </tr>
        </tbody>
      </table>
    </article>
  );
}
function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function App() {
  const [story, setStory] = useState<{ file: File; report: Report }>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function open(file?: File) {
    if (busy) return;
    setBusy(true);
    try {
      if (!file) {
        const response = await fetch("./filings.json");
        if (!response.ok) throw Error("Sample unavailable. Please retry.");
        file = new File([await response.blob()], "filings.json", {
          type: "application/json",
        });
      }
      if (
        !file.name.toLowerCase().endsWith(".json") ||
        !file.size ||
        file.size > 5242880
      )
        throw Error("Select a non-empty .json file up to 5 MB.");
      const report = processFile(await file.text());
      setStory({ file, report });
      setMessage("");
      window.scrollTo(0, 0);
    } catch (error) {
      setMessage((file?.name ?? "Sample") + " · " + (error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (story)
    return (
      <Story
        {...story}
        back={() => {
          setStory(undefined);
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <>
      <header>
        <Logo />
      </header>
      <main className="home">
        <h1>Turn company filings into a story.</h1>
        <p>
          See how a business performed and which figures need a closer look.
        </p>
        <div className="steps">
          {["Upload JSON", "Check filings", "Read story"].map((label, i) => (
            <React.Fragment key={label}>
              {i > 0 && <hr />}
              <div>
                <span>{["⇧", "✓", "▤"][i]}</span>
                {label}
              </div>
            </React.Fragment>
          ))}
        </div>
        <div className="options">
          <section
            className={"drop " + (drag ? "drag" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              if (e.dataTransfer.files.length === 1)
                open(e.dataTransfer.files[0]);
              else setMessage("Choose one JSON file at a time.");
            }}
          >
            <svg
              width="56"
              height="44"
              viewBox="0 0 56 44"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            >
              <path d="M17 35H12A10 10 0 0 1 12 15A15 15 0 0 1 41 13A11 11 0 0 1 43 35H39M28 43V17M18 27L28 17L38 27" />
            </svg>
            <h2>Drop your JSON here</h2>
            <input
              hidden
              type="file"
              accept=".json"
              ref={input}
              onChange={(e) => {
                if (e.target.files?.length) open(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <button disabled={busy} onClick={() => input.current?.click()}>
              Choose file
            </button>
            <small>
              Up to 5 MB · Local analysis. Sharing with AI is optional.
            </small>
          </section>
          <section className="sample">
            <img src="./factory.svg" alt="" />
            <div>
              <h2>Tarangini Packaging Private Limited</h2>
              <p>9 years · 19 records</p>
              <button
                disabled={busy}
                className="outline"
                onClick={() => open()}
              >
                View sample story →
              </button>
            </div>
          </section>
        </div>
        <p role="alert">{busy ? "Checking filings…" : message}</p>
      </main>
    </>
  );
}
function Logo() {
  return (
    <strong className="logo">
      <i />
      Visualize
    </strong>
  );
}
function Chart({
  rows,
  field,
  select,
}: {
  rows: Report["rows"];
  field: "profit" | "revenue";
  select: (i: number) => void;
}) {
  const values = rows.map((r) => r.source?.[field] ?? 0);
  const max = Math.max(0, ...values),
    min = Math.min(0, ...values),
    range = max - min || 1;
  return (
    <section className="chart">
      <h3>
        {field === "profit" ? "Profit" : "Revenue"} <small>₹ crore</small>
      </h3>
      <div className="plot">
        <div className="axis">
          <span>{number(max / 1e7)}</span>
          <span>{number(min / 1e7)}</span>
        </div>
        <div className="bars">
          <div
            className="line"
            style={{ bottom: (-min / range) * 100 + "%" }}
          />
          {rows.map((r, i) => {
            const n = values[i];
            const label =
              fy(r.year) + " · " + (r.source ? amount(n) : "Unavailable");
            return (
              <button
                key={r.year}
                title={label}
                aria-label={label}
                onClick={() => select(i)}
              >
                {r.source ? (
                  <i
                    style={{
                      background: r.flag
                        ? "#e7a022"
                        : n < 0
                          ? "#d55045"
                          : "#008679",
                      height: (Math.abs(n) / range) * 100 + "%",
                      bottom: ((Math.min(0, n) - min) / range) * 100 + "%",
                    }}
                  />
                ) : (
                  <b>—</b>
                )}
                <small>
                  {fy(r.year).slice(2)}
                  {r.flag ? " ⚠" : ""}
                </small>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
function describe(e: Entry) {
  const r = e.raw;
  switch (r.form) {
    case "Accounts":
      return (
        "FY " +
        fy(e.year!) +
        " · Revenue " +
        amount(e.revenue) +
        " · " +
        (e.profit! < 0 ? "Loss " : "Profit ") +
        amount(Math.abs(e.profit!)) +
        " · " +
        e.status
      );
    case "Incorporation":
      return r.directors.join(", ") + " · Capital " + amount(r.capital_inr);
    case "Annual return":
      return "FY " + fy(e.year!) + " · " + r.shareholders + " shareholders";
    case "Share allotment":
      return number(r.shares) + " shares · Raised " + amount(r.raised_inr);
    case "Loan registered":
    case "Loan repaid":
      return r.lender + " · " + amount(r.amount_inr);
    default:
      return typeof r.name === "string" ? r.name : "See original filing";
  }
}
function Story({
  report,
  file,
  back,
}: {
  report: Report;
  file: File;
  back: () => void;
}) {
  const { company, events, entries, issues, rows } = report;
  const [selected, setSelected] = useState(rows.length - 1);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(30);
  const dialog = useRef<HTMLDialogElement>(null);
  const [sources, setSources] = useState<Entry[]>([]);
  function inspect(list: Entry[]) {
    setSources(list);
    dialog.current?.showModal();
  }
  const available = rows.filter((r) => r.source);
  const latest = available.at(-1),
    last = latest?.source;
  const incorporation = events.find((e) => e.raw.form === "Incorporation");
  const warning = rows.filter((r) => r.flag);
  const row = rows[selected];
  const previous = rows[selected - 1];
  const unresolved = issues.filter((i) => !i.resolved);
  const matches = entries.filter((e) =>
    e.id.toLowerCase().includes(query.toLowerCase()),
  );
  const links = (list: Entry[]) =>
    list.length > 0 && (
      <button className="link" onClick={() => inspect(list)}>
        {list
          .slice(0, 4)
          .map((e) => e.id)
          .join(" / ")}
        {list.length > 4 ? " + more" : ""} ↗
      </button>
    );
  const [headline, summary] = storyText(rows);
  return (
    <>
      <header>
        <Logo />
        <nav>
          {["Story", "Financials", "Timeline", "Data quality", "Sources"].map(
            (n) => (
              <a key={n} href={"#" + n.replace(" ", "")}>
                {n}
              </a>
            ),
          )}
        </nav>
        <button className="outline" onClick={() => download(file)}>
          Download JSON ↓
        </button>
      </header>
      <div className="report-layout">
        <main id="Story">
          <button className="link" onClick={back}>
            ← Open another file
          </button>
          <small>
            {" "}
            {file.name} · {events.length} of {entries.length} filings included
          </small>
          <h1>{company}</h1>
          <div>
            {incorporation &&
              "Incorporation filed " + date(incorporation) + " · "}
            {rows.length > 0 &&
              "FY " + fy(rows[0].year) + " to " + fy(rows.at(-1)!.year)}
          </div>
          <h2>{headline}</h2>
          {summary && <p className="story-summary">{summary}</p>}
          {last && (
            <>
              <div>
                FY {fy(latest!.year)} · {links([last])}
              </div>
              <div className="metrics">
                {[
                  ["Revenue", amount(last.revenue)],
                  ["Profit", amount(last.profit)],
                  ["Margin", margin(last)],
                ].map(([label, value]) => (
                  <div key={label}>
                    {label}
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
          <a className="warning" href="#Dataquality">
            {warning.length > 0
              ? "⚠ Verify " +
                warning.map((r) => "FY " + fy(r.year)).join(", ") +
                " units before comparing years. "
              : ""}
            {unresolved.length} items to review →
          </a>
          <section id="Financials">
            {row ? (
              <>
                <div className="scroll">
                  <div style={{ minWidth: Math.max(280, rows.length * 32) }}>
                    {(["revenue", "profit"] as const).map((field) => (
                      <Chart
                        key={field}
                        rows={rows}
                        field={field}
                        select={setSelected}
                      />
                    ))}
                  </div>
                </div>
                <p>
                  — Missing or unresolved · ⚠ Unusual as reported ·{" "}
                  {available.length} of {rows.length} years available
                </p>
                <select
                  aria-label="Financial year"
                  value={selected}
                  onChange={(e) => setSelected(Number(e.target.value))}
                >
                  {rows.map((r, i) => (
                    <option key={i} value={i}>
                      FY {fy(r.year)}
                    </option>
                  ))}
                </select>{" "}
                {links(row.versions)}
                <p>
                  {row.source ? (
                    <>
                      {amount(row.source.revenue)} revenue ·{" "}
                      {amount(row.source.profit)} profit · {margin(row.source)}{" "}
                      margin. {row.flag ? "⚠ Verify reported unit. " : ""}
                      {row.source.status === "Revised"
                        ? "Revised accounts. "
                        : ""}
                      {previous?.source?.revenue && !previous.flag && !row.flag
                        ? "Revenue change " +
                          (
                            (row.source.revenue! / previous.source.revenue -
                              1) *
                            100
                          ).toFixed(1) +
                          "%"
                        : "Annual comparison unavailable."}
                    </>
                  ) : (
                    "No confirmed figures for this year."
                  )}
                </p>
                <details>
                  <summary>Compare statements in INR</summary>
                  {rows.map((r) => (
                    <div className="record" key={r.year}>
                      FY {fy(r.year)} {r.flag && "⚠"} {links(r.versions)}
                      <br />
                      {r.source
                        ? "Revenue ₹" +
                          number(r.source.revenue!) +
                          " · Profit ₹" +
                          number(r.source.profit!) +
                          " · " +
                          r.source.status
                        : "Unavailable"}
                    </div>
                  ))}
                </details>
              </>
            ) : (
              <p>No comparable accounts available.</p>
            )}
          </section>
          <section id="Timeline">
            <h2>Filing timeline</h2>
            {events.slice(0, limit).map((e, i) => (
              <React.Fragment key={e.index}>
                {events[i - 1]?.date?.slice(0, 4) !== e.date!.slice(0, 4) && (
                  <h3>{e.date!.slice(0, 4)}</h3>
                )}
                <div className="record">
                  <small>{date(e)}</small> <b>{e.raw.form}</b> {links([e])}
                  <div>{describe(e)}</div>
                  {unresolved
                    .filter((issue) => issue.entries.includes(e))
                    .map((issue) => (
                      <small key={issue.message}>⚠ {issue.message}</small>
                    ))}
                </div>
              </React.Fragment>
            ))}
            {events.length > limit && (
              <button onClick={() => setLimit(limit + 30)}>More events</button>
            )}
          </section>
          <section id="Dataquality">
            <h2>Data quality</h2>
            {rows
              .filter((r) => r.source?.status === "Revised")
              .map((r) => (
                <Revision key={r.year} versions={r.versions} />
              ))}
            {[false, true].map((done) => (
              <details key={String(done)} open={!done}>
                <summary>
                  {done ? "Handled" : "Needs review"} ·{" "}
                  {issues.filter((i) => i.resolved === done).length}
                </summary>
                {issues
                  .filter((i) => i.resolved === done)
                  .map((issue, i) => (
                    <div key={i} className="record">
                      {issue.message} {links(issue.entries)}
                    </div>
                  ))}
              </details>
            ))}
          </section>
          <section id="Sources">
            <h2>Original filings</h2>
            <input
              type="search"
              placeholder="Find by filing ID"
              aria-label="Find by filing ID"
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(30);
              }}
            />
            {!matches.length && <p>No matching IDs.</p>}
            {matches.slice(0, limit).map((e) => (
              <div className="record" key={e.index}>
                {links([e])} {typeof e.raw?.form === "string" && e.raw.form} ·{" "}
                {e.date} · {e.status}
              </div>
            ))}
            {matches.length > limit && (
              <button onClick={() => setLimit(limit + 30)}>More filings</button>
            )}
          </section>
          <dialog ref={dialog}>
            <button onClick={() => dialog.current?.close()}>Close ×</button>
            {sources.map((e) => (
              <article key={e.index}>
                <h3>
                  {e.id} · {e.status}
                </h3>
                {e.revenue !== undefined && (
                  <p>
                    Revenue ₹{number(e.revenue)} · Profit ₹{number(e.profit!)}
                  </p>
                )}
                <pre>{JSON.stringify(e.raw, null, 2)}</pre>
              </article>
            ))}
          </dialog>
        </main>
        <Assistant report={report} inspect={inspect} />
      </div>
    </>
  );
}
if (typeof document !== "undefined")
  createRoot(document.getElementById("root")!).render(<App />);
