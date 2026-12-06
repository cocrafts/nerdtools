import { expect, test } from "bun:test";
import { check, parse } from "./trace-ledger.ts";

const GOOD = `# A value is destroyed twice when a throw leaves the try body

type: bug
repo: recompiler
card: fix-double-destroy
asked: 2026-12-06 "trace kỹ"

## R1 Which value is destroyed twice, on which path?
source: behaviour
status: answered
evidence: run zprobe/d1.ms on candidate abc1234 -> "destroy s" printed twice
  run zprobe/d1b.ms (no throw) -> "destroy s" once

## R2 How does the reference destroy a local on a raise path?
source: reference
searched: workspace layer table (core: DRC), card names none
status: answered
evidence: read ~/projects/nim/compiler/injectdestructors.nim:812 @15dd34468
  run nim c -r --mm:orc zprobe/n2.nim (nim 2.2.2) -> "destroy s" once

## R3 Do we already have a path-sensitive moved flag?
source: existing
status: answered
evidence: read src/analyzer/optimize.ms:120 @b0f951fdd31

## R4 Why does inject.ms flush at the statement boundary?
source: history
status: answered
evidence: read src/analyzer/inject.ms:440 @b0f951fdd31

## R5 Which test pins destroy-on-raise?
source: pins
status: answered
evidence: run rg -l destroyOnRaise src/test -> none

## R6 Is it the collector instead?
source: behaviour
status: refuted
evidence: run zprobe/d1c.ms (acyclic) -> still twice

## Answer
The local is destroyed twice because the raise path replays the scope flush [R1][R4]; the reference
destroys once through its moved flag [R2], which we already keep [R3]. The collector is excluded [R6].
`;

const run = (text: string) => check(parse(text));
const swap = (from: string, to: string) => run(GOOD.replace(from, to)).problems.join("\n");

test("a complete bug ledger passes", () => {
  expect(run(GOOD).problems).toEqual([]);
});

test("an open row blocks the report", () => {
  expect(swap("status: answered\nevidence: read src/analyzer/optimize.ms", "status: open\nnext: read optimize.ms\nevidence: read src/analyzer/optimize.ms")).toContain("R3 (Do we already have a path-sensitive moved flag?): open; next: read optimize.ms");
});

test("a read needs path:line and a commit, a run needs its output", () => {
  expect(swap("read src/analyzer/inject.ms:440 @b0f951fdd31", "read inject.ms")).toContain("read without path:line and @commit");
  expect(swap(`run zprobe/d1c.ms (acyclic) -> still twice`, `run zprobe/d1c.ms`)).toContain(`run without "-> <output>"`);
  expect(swap("read src/analyzer/inject.ms:440 @b0f951fdd31", "I remember it flushes there")).toContain("starts with neither read, run nor carried");
});

test("every required source of the type needs a settled row", () => {
  expect(swap("source: pins", "source: other")).toContain(`required source "pins" for a bug trace has no settled row`);
  expect(swap("type: bug", "type: design")).toContain(`required source "ts-meaning" for a design trace has no settled row`);
});

test("a reference row names where the reference was identified", () => {
  expect(swap("searched: workspace layer table (core: DRC), card names none\n", "")).toContain(`a reference row without "searched:"`);
});

test("a missing checkout or a cost does not make a row unreachable", () => {
  const out = swap("status: answered\nevidence: read src/analyzer/optimize.ms:120 @b0f951fdd31", "status: unreachable\ntried: shdc source: no checkout on this machine");
  expect(out).toContain("fetch a missing source");
});

test("the answer rests only on settled rows", () => {
  expect(swap("[R4]; the reference", "[R7]; the reference")).toContain("cites R7, which does not exist");
  expect(swap("## Answer\n", "")).toContain(`no "## Answer" section`);
});

test("a person row carries its owner, question, recommendation and what continues, and is printed", () => {
  const person = `## R7 Should a Map iterated while mutated throw?
source: criteria
status: person
owner: a
ask: Keep TS's live iteration or refuse the mutation as the reference does?
recommend: live iteration, because TS decides what the author sees and the probe shows it is safe.
meanwhile: the fix for R1 proceeds.

## Answer`;
  const r = run(GOOD.replace("## Answer", person));
  expect(r.problems).toEqual([]);
  expect(r.asks[0]).toContain("R7: Keep TS's live iteration");
  expect(swap("## Answer", person.replace("owner: a\n", "").replace("meanwhile: the fix for R1 proceeds.\n", ""))).toContain(`without "owner: a|b|c"`);
});

test("an unknown heading fails loud", () => {
  expect(() => parse(GOOD.replace("## R6 Is", "## Notes Is"))).toThrow(`heading "## Notes Is it the collector instead?"`);
});
