import React, { useEffect, useRef, useState } from "react";
import { evidence, summaryQuestion } from "./ai";
import type { Entry, processFile } from "./engine";
type Turn = { question: string; answer: string; ids: string[] };
export default function Assistant({
  report,
  inspect,
}: {
  report: ReturnType<typeof processFile>;
  inspect: (entries: Entry[]) => void;
}) {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 960px)");
    function sync() {
      const chat = panel.current!;
      chat.close();
      if (!narrow.matches) chat.open = true;
    }
    sync();
    narrow.addEventListener("change", sync);
    return () => narrow.removeEventListener("change", sync);
  }, []);
  async function send(q: string) {
    if (!consent || busy || !q.trim()) return;
    setBusy(true);
    setError("");
    try {
      const body = JSON.stringify({
        ...evidence(report),
        history: history
          .slice(-3)
          .map(({ question, answer }) => ({ question, answer })),
        question: q.trim(),
      });
      if (body.length > 12000)
        throw Error(
          "This conversation or report is too large for the demo. Clear the chat or try fewer filings.",
        );
      const response = await fetch("./api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(30000),
      });
      if (!response.headers.get("content-type")?.includes("application/json"))
        throw Error(
          "AI needs a server with the Groq endpoint. Local analysis is still available.",
        );
      const reply = await response.json();
      if (!response.ok || !reply.answer)
        throw Error(reply.error || "AI unavailable. Try again later.");
      setHistory([
        ...history,
        { question: q, answer: reply.answer, ids: reply.ids },
      ]);
      setQuestion("");
      requestAnimationFrame(() => {
        if (log.current) log.current.scrollTop = log.current.scrollHeight;
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Connection failed. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="chat-launch logo"
        aria-label="Open Visualize chat"
        aria-haspopup="dialog"
        onClick={() => panel.current?.showModal()}
      >
        <i />
      </button>
      <dialog
        ref={panel}
        className="assistant"
        aria-label="Visualize chat"
        onCancel={(e) => {
          if (!panel.current?.matches(":modal")) e.preventDefault();
        }}
      >
        <div className="chat-heading">
          <strong className="logo">
            <i />
            Visualize chat
          </strong>
          <button
            className="link chat-close"
            aria-label="Close chat"
            onClick={() => panel.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="chat-body" ref={log}>
          <small>AI can make mistakes. Check the linked filings.</small>
          {history.length === 0 && <h3>What would you like to know?</h3>}
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => setConsent(e.target.checked)}
            />{" "}
            Allow sending filing details (including names and amounts), quality
            notes, my question and up to three previous exchanges to Groq for
            this report.
          </label>
          <div role="log" aria-label="Chat history">
            {history.map((turn, i) => (
              <article key={i}>
                <b>
                  {turn.question === summaryQuestion
                    ? "AI summary"
                    : turn.question}
                </b>
                <p>{turn.answer}</p>
                {turn.ids.map((id) => (
                  <button
                    className="link"
                    key={id}
                    onClick={() =>
                      inspect(report.events.filter((e) => e.id === id))
                    }
                  >
                    {id} ↗
                  </button>
                ))}
              </article>
            ))}
          </div>
          {!history.length && (
            <div className="suggestions">
              {[
                summaryQuestion,
                "What changed in the revised accounts?",
                "What needs verification?",
              ].map((q) => (
                <button
                  key={q}
                  className="outline"
                  disabled={busy || !consent}
                  onClick={() => send(q)}
                >
                  {q === summaryQuestion ? "Summarize with AI" : q}
                </button>
              ))}
            </div>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(question);
          }}
        >
          <input
            aria-label="Ask about the filings"
            placeholder="Ask about the company…"
            maxLength={600}
            value={question}
            disabled={busy}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button disabled={busy || !consent || !question.trim()}>Ask ↑</button>
        </form>
        <div role="status">{busy ? "Reading filings…" : error}</div>
        {history.length > 0 && (
          <button
            disabled={busy}
            className="link"
            onClick={() => {
              setHistory([]);
              setError("");
            }}
          >
            Clear chat
          </button>
        )}
      </dialog>
    </>
  );
}
