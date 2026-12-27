import assert from "node:assert/strict";
import { test } from "node:test";
import { annotatePatch, defuse, renderIssue, renderReview, sensitiveAreas } from "./lib.mjs";

test("defuse stops mentions, HTML, images and links", () => {
  const out = defuse("@jerdog <img src=x> <!-- x --> ![a](https://evil.test) [b][c] www.evil.test");
  for (const bad of ["@jerdog", "<img", "<!--", "](", "][", "://", "www."]) assert.ok(!out.includes(bad), bad);
});

test("annotatePatch numbers new-file lines across hunks", () => {
  const { text, commentable } = annotatePatch(
    "@@ -1,3 +1,3 @@\n one\n-two\n+TWO\n three\n@@ -10 +10,2 @@ fn\n ten\n+eleven\n\\ No newline at end of file",
  );
  assert.deepEqual([...commentable], [1, 2, 3, 10, 11]);
  assert.match(text, /^ {4}2 \+TWO$/m);
  assert.match(text, /^ {6}-two$/m);
});

test("sensitiveAreas sees a file moved out of a sensitive path", () => {
  assert.equal(sensitiveAreas([{ filename: "app/routes/home.tsx" }]).length, 0);
  assert.equal(sensitiveAreas([{ filename: "x.sql", previous_filename: "db/migrations/0001_init.sql" }]).length, 1);
});

test("renderIssue drops unknown types and invented duplicates", () => {
  const { labels, body } = renderIssue(
    { type: "pwned", accessibility: false, reply: "Thanks.", missing_info: ["Which browser?"], possible_duplicates: [3, 999] },
    new Set([3]),
  );
  assert.deepEqual(labels, ["needs-info"]);
  assert.match(body, /#3/);
  assert.doesNotMatch(body, /999/);
});

test("renderIssue keeps the type label an issue form set", () => {
  const result = { type: "bug", accessibility: true, reply: "Thanks.", missing_info: [], possible_duplicates: [] };
  assert.deepEqual(renderIssue(result, new Set(), ["enhancement"]).labels, ["accessibility"]);
  assert.deepEqual(renderIssue(result, new Set(), ["help wanted"]).labels, ["bug", "accessibility"]);
});

test("renderIssue replaces the catch-all form's question label with a clearer type", () => {
  const triage = (type, current) => {
    const result = { type, accessibility: false, reply: "Thanks.", missing_info: [], possible_duplicates: [] };
    const { labels, remove } = renderIssue(result, new Set(), current);
    return { labels, remove };
  };
  assert.deepEqual(triage("bug", ["question"]), { labels: ["bug"], remove: ["question"] });
  assert.deepEqual(triage("question", ["question"]), { labels: [], remove: [] });
  assert.deepEqual(triage("other", ["question"]), { labels: [], remove: [] });
  assert.deepEqual(triage("feature", ["question", "bug"]), { labels: [], remove: [] });
});

test("renderReview only comments inline on lines in the diff", () => {
  const { comments, body, labels } = renderReview(
    {
      type: "bug",
      summary: "Fixes it.",
      findings: [
        { severity: "minor", path: "a.ts", line: 99, comment: "outside" },
        { severity: "blocking", path: "a.ts", line: 2, comment: "inside" },
        { severity: "bogus", path: "a.ts", line: 2, comment: "dropped" },
      ],
    },
    { sensitive: ["CI"], commentable: new Map([["a.ts", new Set([2])]]), unreviewed: ["x.png"], sha: "abcdef0123" },
  );
  assert.equal(comments.length, 1);
  assert.equal(comments[0].line, 2);
  assert.match(body, /^\*\*Reviewed commit:\*\* abcdef0\n/);
  assert.match(body, /1 blocking, 1 minor/);
  assert.match(body, /outside/);
  assert.match(body, /x\.png/);
  assert.doesNotMatch(body, /dropped/);
  assert.deepEqual(labels, ["bug", "sensitive"]);
});

test("renderReview's outcome follows the findings that must be fixed", () => {
  const outcome = (severities, unreviewed = []) =>
    renderReview(
      { type: "bug", summary: "", findings: severities.map((severity) => ({ severity, path: "", line: 0, comment: "x" })) },
      { sensitive: [], commentable: new Map(), unreviewed, sha: "abcdef0123" },
    ).outcome;
  assert.equal(outcome(["blocking"]), "needs-fixes");
  assert.equal(outcome(["minor", "should-fix"], ["x.png"]), "needs-fixes");
  assert.equal(outcome(["minor"]), "ready-to-merge");
  assert.equal(outcome([]), "ready-to-merge");
  assert.equal(outcome([], ["x.png"]), null);
});

test("renderReview keeps an existing type label", () => {
  const context = { sensitive: [], commentable: new Map(), unreviewed: [], sha: "abcdef0123", current: ["enhancement"] };
  assert.deepEqual(renderReview({ type: "bug", summary: "", findings: [] }, context).labels, []);
});
