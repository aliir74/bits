import test from "node:test";
import assert from "node:assert/strict";
import { islands, questions, steps, checkFields, digits } from "../fraction-islands/math.js";

// Separate oracle: compare to the original operands directly, without using
// the game's fraction helpers or a floating-point string as the answer.
function expected({ op, a: [a, b], b: [c, d] }) {
  const x = a / b,
    y = c / d;
  switch (op) {
    case "+":
      return x + y;
    case "−":
      return x - y;
    case "×":
    case "area":
      return x * y;
    case "÷":
      return x / y;
    default:
      return x;
  }
}
function simplest([n, d]) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || n <= 0 || d <= 0) return false;
  for (let i = 2; i <= Math.min(n, d); i++) if (n % i === 0 && d % i === 0) return false;
  return true;
}
function fields(q) {
  const [n, d] = q.answer;
  if (d === 1) return [String(n), "", ""];
  if (q.toFraction) return ["", String(n), String(d)];
  return [n > d ? String(Math.floor(n / d)) : "", String(n % d), String(d)];
}
for (const island of islands) {
  test(island.id + " · course and 500 remix seeds", () => {
    for (let seed = 0; seed <= 500; seed++) {
      const round = questions(island, seed);
      assert.equal(round.length, steps);
      assert.deepEqual(round, questions(island, seed));
      assert.equal(new Set(round.map((q) => [...q.a, ...q.b].join())).size, steps);
      for (const q of round) {
        const [x, y] = q.answer;
        assert.ok(simplest(q.answer));
        assert.ok(Math.abs(x / y - expected(q)) < 1e-12);
        assert.ok(q.choices.every(simplest));
        assert.equal(q.choices.length, 4);
        assert.equal(new Set(q.choices.map(([n, d]) => n / d)).size, 4);
        assert.equal(q.choices.filter(([n, d]) => n * y === d * x).length, 1);
        if (q.op === "reduce") assert.equal(simplest(q.a), false);
        if (island.mixed) assert.ok(q.a[0] > q.a[1] && q.b[0] > q.b[1]);
        if (q.op === "area") assert.ok(q.a[0] / q.a[1] > q.b[0] / q.b[1]);
        assert.equal(checkFields(q, ...fields(q)), "correct");
        assert.equal(checkFields(q, ...fields(q).map(digits)), "correct");
        const wrong = q.choices.find(([a, b]) => a * y !== b * x);
        assert.equal(checkFields(q, "", ...wrong.map(String)), "wrong");
      }
    }
  });
}
test("pasted whitespace counts as an empty field, never a zero", () => {
  const fraction = questions(islands[0])[0];
  const whole = questions(islands[4])[0];
  assert.equal(checkFields(fraction, " ", " ۳", "۴ "), "correct");
  assert.equal(checkFields(whole, "۲", " ", " "), "correct");
  assert.notEqual(checkFields(fraction, " ", " ", " "), "correct");
  assert.notEqual(checkFields(fraction, " ", "۳", " "), "correct");
});

test("reject zero, incomplete, nonsensical and non-simplified answers", () => {
  const q = questions(islands[0])[0];
  for (const args of [
    ["", "۳", "۰"],
    ["", "3", ""],
    ["", "", "4"],
    ["3.4", "", ""],
    ["", "6", "8"],
    ["", "", ""],
  ])
    assert.notEqual(checkFields(q, ...args), "correct");
  assert.equal(checkFields(q, "", "٣", "٤"), "correct");
  assert.notEqual(checkFields(questions(islands[0])[4], "2", "8", "12"), "correct");
  assert.notEqual(checkFields(questions(islands[1])[0], "2", "1", "3"), "correct");
  assert.notEqual(checkFields(questions(islands[1])[1], "", "11", "4"), "correct");
  assert.equal(checkFields(questions(islands[4])[1], "", "8", "6"), "correct");
  assert.equal(checkFields(questions(islands[4])[1], "1", "1", "3"), "correct");
});
