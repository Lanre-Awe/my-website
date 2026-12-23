"use client";

import { useState } from "react";
import { attempts, instruction, verify } from "@/lib/duration-task";

const show = (v: unknown) => (v === undefined ? "undefined" : JSON.stringify(v));

export function Verifier() {
  const [id, setId] = useState(attempts[0].id);
  const attempt = attempts.find((a) => a.id === id)!;
  const { results, score } = verify(attempt);

  return (
    <section className="verifier" aria-labelledby="verifier-title">
      <h2 id="verifier-title">Try to fool my verifier</h2>
      <p className="verifier-task">{instruction}</p>

      <div className="attempts" role="group" aria-label="Choose an attempt">
        {attempts.map((a) => (
          <button key={a.id} type="button" aria-pressed={a.id === id} onClick={() => setId(a.id)}>
            {a.label}
          </button>
        ))}
      </div>

      <pre tabIndex={0} aria-label={`Code for ${attempt.label}`}><code>{attempt.source}</code></pre>

      <table>
        <caption className="sr-only">Hidden test results for {attempt.label}</caption>
        <thead>
          <tr><th scope="col">Hidden test</th><th scope="col">Returned</th><th scope="col">Result</th></tr>
        </thead>
        <tbody>
          {results.map((r) => (
            <tr key={r.input} data-passed={r.passed}>
              <td>“{r.input}”</td>
              <td>{show(r.actual)}</td>
              <td>{r.passed ? "Pass" : "Fail"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="score" aria-live="polite">
        <strong data-score={score}><span className="sr-only">Score </span>{score.toFixed(1)}</strong>
        <p>{attempt.verdict}</p>
      </div>
    </section>
  );
}
