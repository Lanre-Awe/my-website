import assert from "node:assert/strict";
import { test } from "node:test";
import { attempts, hiddenTests, verify } from "./duration-task.ts";

const byId = (id: string) => attempts.find((a) => a.id === id)!;

test("only the reference solution scores 1.0", () => {
  assert.deepEqual(
    attempts.map((a) => [a.id, verify(a).score]),
    [["reference", 1], ["empty", 0], ["hardcoded", 0], ["careless", 0]],
  );
});

test("the hard-coded answer passes exactly one test, as its verdict says", () => {
  const passed = verify(byId("hardcoded")).results.filter((r) => r.passed);
  assert.equal(passed.length, 1);
});

test("the code shown behaves the same as the code that runs", () => {
  for (const a of attempts) {
    const shown = new Function("text", a.source);
    for (const { input } of [...hiddenTests, { input: "" }, { input: "3h 0m" }]) {
      assert.equal(shown(input), a.run(input), `${a.id} on "${input}"`);
    }
  }
});
