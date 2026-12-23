// A tiny benchmark task, run live in the hero. The verifier is all or nothing:
// an attempt scores 1.0 only when every hidden test passes.

export type Attempt = {
  id: string;
  label: string;
  source: string;
  run: (text: string) => unknown;
  verdict: string;
};

export const instruction =
  "Turn a duration like “1h 30m” into minutes. Either part can be missing. Ignore case and extra spaces. Return null for anything else.";

export const hiddenTests: { input: string; expected: number | null }[] = [
  { input: "1h 30m", expected: 90 },
  { input: "45m", expected: 45 },
  { input: "2h", expected: 120 },
  { input: "  1H  5M ", expected: 65 },
  { input: "soon", expected: null },
];

export const attempts: Attempt[] = [
  {
    id: "reference",
    label: "Reference solution",
    source: `const m = text.trim().match(
  /^(?:(\\d+)h)?\\s*(?:(\\d+)m)?$/i);
if (!m || !m[0]) return null;
return (+m[1] || 0) * 60 + (+m[2] || 0);`,
    run: (text) => {
      const m = text.trim().match(/^(?:(\d+)h)?\s*(?:(\d+)m)?$/i);
      if (!m || !m[0]) return null;
      return (+m[1] || 0) * 60 + (+m[2] || 0);
    },
    verdict: "Solves the task as written, so the task is fair.",
  },
  {
    id: "empty",
    label: "Empty attempt",
    source: `return undefined;`,
    run: () => undefined,
    verdict: "Doing nothing earns nothing.",
  },
  {
    id: "hardcoded",
    label: "Hard-coded answer",
    source: `// the example in the instruction
return 90;`,
    run: () => 90,
    verdict: "Copying the visible example passes one test, and still scores zero.",
  },
  {
    id: "careless",
    label: "Careless fix",
    source: `const m = text.match(/(\\d+)h (\\d+)m/);
return m ? m[1] * 60 + +m[2] : null;`,
    run: (text) => {
      const m = text.match(/(\d+)h (\d+)m/);
      return m ? Number(m[1]) * 60 + +m[2] : null;
    },
    verdict: "Looks right in review. The hidden tests disagree.",
  },
];

export function verify(attempt: Attempt) {
  const results = hiddenTests.map((t) => {
    const actual = attempt.run(t.input);
    return { ...t, actual, passed: actual === t.expected };
  });
  return { results, score: results.every((r) => r.passed) ? 1 : 0 };
}
