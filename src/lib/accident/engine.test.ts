import assert from "node:assert/strict";
import test from "node:test";
import {
  TOTAL_CODES,
  candidatesFor,
  everyCode,
  feedback,
  freshMatch,
  gradeGuess,
  isValidCode,
  recordVerdict,
  reduceMatch,
} from "./engine.ts";

test("codes are 5040 unique 4-digit strings", () => {
  const codes = everyCode();
  assert.equal(codes.length, TOTAL_CODES);
  assert.equal(new Set(codes).size, TOTAL_CODES);
  assert.equal(isValidCode("1234"), true);
  assert.equal(isValidCode("1123"), false);
  assert.equal(isValidCode("123"), false);
});

test("feedback counts dead and injury", () => {
  assert.deepEqual(feedback("1234", "1234"), { dead: 4, injury: 0 });
  assert.deepEqual(feedback("1234", "1243"), { dead: 2, injury: 2 });
  assert.deepEqual(feedback("1234", "5678"), { dead: 0, injury: 0 });
  assert.deepEqual(feedback("1234", "4321"), { dead: 0, injury: 4 });
});

test("a total miss is Great, not Brilliant", () => {
  const before = everyCode();
  const after = before.filter((code) => feedback(code, "5678").dead === 0 && feedback(code, "5678").injury === 0);
  const grade = gradeGuess({
    guess: "5678",
    before,
    after,
    dead: 0,
    injury: 0,
    earlier: [],
  });
  assert.equal(grade, "great");
  assert.ok(after.length < before.length / 2);
});

test("first-try solve is Brilliant with God Eye", () => {
  const rows = recordVerdict([], "self", "abcd1234", "1234", 4, 0);
  assert.equal(rows[0]?.grade, "brilliant");
  assert.equal(rows[0]?.flourish, "God Eye");
});

test("repeating a known-dead digit is a blunder", () => {
  const once = recordVerdict([], "self", "abcd1234", "5678", 0, 0);
  const twice = recordVerdict(once, "self", "abcd5678", "5679", 0, 0);
  assert.equal(twice[1]?.grade, "blunder");
});

test("host begin gives the host the first turn", () => {
  let match = freshMatch();
  match = reduceMatch(match, { type: "ready-self" });
  match = reduceMatch(match, { type: "ready-peer" });
  match = reduceMatch(match, { type: "begin", iAmHost: true });
  assert.equal(match.phase, "live");
  assert.equal(match.turn, "self");
  const guest = reduceMatch(
    reduceMatch(reduceMatch(freshMatch(), { type: "ready-self" }), { type: "ready-peer" }),
    { type: "begin", iAmHost: false },
  );
  assert.equal(guest.turn, "peer");
});

test("a verdict of four dead ends the match", () => {
  let match = reduceMatch(
    reduceMatch(reduceMatch(freshMatch(), { type: "ready-self" }), { type: "ready-peer" }),
    { type: "begin", iAmHost: true },
  );
  match = reduceMatch(match, { type: "stage-guess", id: "abcd1234" });
  match = reduceMatch(match, { type: "verdict", id: "abcd1234", guess: "1234", dead: 4, injury: 0 });
  assert.equal(match.outcome?.winner, "self");
  assert.equal(candidatesFor(match.rows, "self").length, 1);
});
