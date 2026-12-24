"use client";

import { useState, useTransition } from "react";
import type { Book } from "@/lib/book-types";
import { ago } from "@/lib/format";
import { askQuestion } from "@/app/actions/investor";
import { answerQuestion } from "@/app/actions/founder";
import { Avatar } from "@/components/ui";
import { useBook } from "./useBook";

export function QA({ roundId, initial }: { roundId: string; initial: Book }) {
  const { data, mutate } = useBook(roundId, initial);
  const book = data ?? initial;
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canAsk = book.viewer.role === "INVESTOR" && (book.round.status === "OPEN" || book.round.status === "CLOSED");

  return (
    <div className="space-y-6">
      {canAsk && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await askQuestion(roundId, body);
              if (r.ok) {
                setBody("");
                setError(null);
              } else setError(r.error);
              mutate();
            });
          }}
        >
          <label htmlFor="q" className="label">
            Ask the founder
          </label>
          <textarea id="q" rows={3} className="field" maxLength={500} placeholder="Every bidder sees the question and the answer." value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="flex items-center gap-3">
            <button disabled={pending || body.trim().length < 5} className="btn-dark">
              {pending ? "Posting…" : "Post question"}
            </button>
            {error && <p className="text-sm text-danger">{error}</p>}
          </div>
        </form>
      )}

      {book.questions.length === 0 ? (
        <p className="text-muted">No questions yet.</p>
      ) : (
        <ul className="space-y-5">
          {book.questions.map((q) => (
            <li key={q.id} className="rounded-xl border border-line p-4">
              <div className="flex gap-3">
                <Avatar name={q.asker.name} src={q.asker.avatarUrl} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-muted">
                    <span className="font-medium text-ink">{q.asker.name}</span>
                    {q.asker.firm ? ` · ${q.asker.firm}` : ""} · {ago(q.createdAt)}
                  </p>
                  <p className="mt-1">{q.body}</p>
                  {q.answer ? (
                    <div className="mt-3 border-l-2 border-brand pl-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink">Founder</p>
                      <p className="mt-0.5">{q.answer}</p>
                    </div>
                  ) : book.viewer.isOwner ? (
                    <AnswerBox questionId={q.id} onDone={() => mutate()} />
                  ) : (
                    <p className="mt-2 text-sm text-muted">Awaiting the founder&apos;s answer</p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AnswerBox({ questionId, onDone }: { questionId: string; onDone: () => void }) {
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await answerQuestion(questionId, answer);
          if (!r.ok) setError(r.error);
          onDone();
        });
      }}
    >
      <textarea rows={2} className="field" placeholder="Answer once, every bidder sees it" value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Your answer" />
      <div className="flex items-center gap-3">
        <button disabled={pending || answer.trim().length < 2} className="btn-primary px-3 py-1.5 text-sm">
          {pending ? "Posting…" : "Answer publicly"}
        </button>
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </form>
  );
}
