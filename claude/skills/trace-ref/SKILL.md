---
name: trace-ref
description: Trace a metascript-recompiler bug, design question or root-cause question against its reference — Nim for the core, typescript-go and tsc for the TypeScript surface, paper/ULTRALOCK.md for what crosses threads, a repo's own named reference elsewhere — until the session can answer it from evidence it read or ran, or has exhausted every traceable source and asks the person only for the facts left, as one structured question block. Answers "what happens, why, did we diverge from the reference, was it on purpose, and what is the fix?" Use when a bug needs root-cause tracing, before changing a compiler mechanism, when asked whether a fix reaches the root, or when the user types /trace-ref (formerly /trace-nim).
---

# Trace Ref

The metascript recompiler ports Nim's compiler core (memory management and move
semantics, transforms, codegen, generics, macros) under a TypeScript surface. A trace
exists so the session can **answer the question itself, with certainty**: what the program
does, why, whether we diverged from the reference, whether on purpose, and the one fix that
returns to it.

**The trace ends in one of two states, never a third:**

- **Answered.** The answer is a claim, and every premise it rests on was read or run this
  session (or carried forward with unchanged inputs, named as such).
- **Exhausted.** Every source and probe that could settle the question was read or run, and
  what remains is a fact only the person holds (intent, a product choice, permission,
  access) or one no available source can settle. The report then asks those, as the
  structured block in §The report, so the person fills in the gaps and the next step is
  determined.

A **direction** ("we should look into X", "probably Y", "consider Z", "needs further
investigation") is not an output, because the person then has to run the trace again: when
X can be read or run, read or run it now; when it cannot, it is a ledger row with what was
tried. Depth is the job: a trace that stopped at the first plausible mechanism is the
failure this skill exists to prevent.

## Choose the reference by layer

A session with no source to read falls back on memory and reports a guess as a trace. The
rule and its reasons are workspace `~/metascript/CLAUDE.md` §Language behaviour; checkout
paths are `paper/local.md`.

| layer | reference | role |
|---|---|---|
| core: DRC/ownership, transforms, codegen, generics and monomorphization, macros and the VM, overload ranking | Nim, `~/projects/nim/compiler/`; runnable as `nim` | authority for the mechanism |
| TS-surface mechanisms Nim has no analog for: binder and flow narrowing, unions and literal types, TS-style inference, LSP | typescript-go, `~/projects/typescript-go/internal/`; TS meaning runnable as `tsc` + `node` | authority for the mechanism; TS also decides what the author's code means |
| formatter: `msc fmt`, LSP formatting edits | Biome, `~/projects/biome/crates/biome_formatter`, `biome_js_formatter`, `biome_lsp`; typescript-go `internal/format/` read alongside | authority for the mechanism; Prettier (`~/projects/prettier`) shows the expected output |
| what crosses threads: custody on a move, views read on another thread, the pool and its waits, actors and pids, module state other threads read | `paper/ULTRALOCK.md` first, its law and its §6 reference index; Nim's parts there (`compiler/spawn.nim`, `lib/pure/concurrency/threadpool.nim`, `compiler/isolation_check.nim`, `--mm:atomicArc`, `--mm:yrc`) are the reference for what they cover | ULTRALOCK is binding law; a Nim counterpart's divergence gets a NIM-REF entry; `PARALOCK*.md` is history (§7 maps it) |
| another repository, or std/tooling/perf work | the reference the repo's `CLAUDE.md` or the card names; with none, say so, and the existing design plus a measurement stand in its rows | authority as that repo states |
| what none of the above covers: borrowing, comptime, toolchain | Pony (`~/projects/ponyc`), Swift (`~/projects/swift`), Rust (`~/projects/rust`), Zig (`~/projects/zig`) | prior art, not authority |

When Nim and TS both have a mechanism for one concern, TS decides the behaviour the
author sees and Nim the mechanism underneath, so the core does not drift from Nim.
Within one thread (hooks, moves and sinks, destroy injection, cursor and `lent`, the cycle
collector's own work) the core stays on Nim even inside an async or actor program.

**Divergence log:** `~/metascript/recompiler/paper/NIM-REF.md` holds every divergence,
Nim's and typescript-go's alike: an entry whose mechanism comes from typescript-go cites
it in a `TS:` field. `paper/TSG-REF.md` is a review register of proposals, not where a
divergence goes. NIM-REF §0: a difference is a divergence only when the observable result
differs.

## The ledger — the trace's working state

Before reading any source, write the question down and break it into the sub-questions its
answer depends on, because a trace without a list stops where attention ran out, and the
list is what makes "everything traceable was traced" checkable.

Keep it in `~/metascript/.wt/traces/<card>/<topic>.md` (no card: `traces/<topic>.md`) and
link it from the card's State, so a later `/trace-ref` on the same question continues it
instead of starting over. One row per sub-question:

| # | question | needs | status | evidence |
|---|---|---|---|---|
| 3 | Does Nim destroy a moved-from local on the raise path? | 1 | answered | `injectdestructors.nim:812 @a1b2c3d` read; `nim c -r probe/n3.nim` prints `destroy x` once |

A status is one of:

- **answered**: the evidence column names what was read (`file:line @commit`) or run
  (probe path and its verbatim output) this session. Evidence from an earlier session or
  another agent counts only when its inputs (tree, binary, flags) are unchanged; say so.
- **refuted**: a hypothesis the evidence excludes, with that evidence. Keep it: it is what
  stops the next session from re-trying it.
- **open**: names the next read or run. An open row blocks the report; work it.
- **needs person**: intent, a product or scope choice, permission or access, and what each
  answer would change.
- **unreachable**: no available source or probe settles it; lists what was tried.

New sub-questions appear while tracing; add them as rows. The question is answered when the
answer sentence (§Workflow step 7) can cite an answered row for each premise.

## What a complete trace covers

For each sub-question, these sources apply; the ledger shows each one read, run, or not
applicable with the reason, because a source skipped silently is where a confident wrong
answer comes from.

1. **The behaviour, run.** A bug: the repro on a HEAD-matched candidate, per backend the
   question touches. A design question (no bug yet): the small programs that distinguish
   the candidate answers, run on msc and on the reference. The TS meaning is a run of the
   same program under `tsc` + `node`, not a recollection of what TS does.
2. **The reference mechanism, read and where possible run.** Read the pass the layer table
   names, with its commit (`git -C <checkout> log -1 --format=%h`). When the reference can
   run the equivalent program (`nim c -r`, `tsc && node`), run it and quote the output,
   because a read can be misread and a run cannot.
3. **Our mechanism, all of it.** Every producer and consumer of the invariant, not only the
   site that fired (`rg` the function, its callers, the flag or field it sets), and the
   emitted C of the failing case beside its nearest passing neighbour.
4. **Why ours is this way.** `git log -L` or blame on the diverging lines and the commit
   that wrote them, the NIM-REF/TSG-REF entries, cards and `~/metascript/.inbox/` notes
   naming the site, docs that claim the behaviour. A divergence with a recorded reason is a
   different verdict from one without.
5. **What pins it.** Existing tests covering the behaviour (`rg` under `src/test`), and
   `src/test/known-red.json` rows that name it.
6. **The reach.** Other inputs and sites that share the root, and one of them run, because a
   fix sized to the reported case passes its own pin.
7. **Runtime prerequisites** of the reference's model (below, hard rules).

## Hard rules

- **TS → reference → Safety guides the decision, not a printed checklist.** Follow
  `~/metascript/CLAUDE.md` §Language behaviour and §Reporting: establish whether the TS
  author keeps their meaning on the reference's mechanism. Explain a divergence when one exists;
  distinguish missing reference coverage from a proven safety conflict. If TS behaviour cannot
  be made safe, state what the author loses and ask for the decision.
- **NEW MECHANISM is a finding the trace proves, never a label for an idea** — apply the
  workspace §Language behaviour rule of that name (split into parts, read Nim and
  typescript-go per part, a port or an emit-only change is no mechanism, "not traced yet"
  until read). Raise a proven one before implementation: it asks the person for scope.
- **Empirical, never recall.** A claim rests on what was read or run this session, because
  memory is how a guess gets reported as a trace. Confirm by emitting C (`msc build f.ms
  --emit=c`).
- **The reference is authority for the ALGORITHM, not the representation** (NIM-REF AN-4,
  §0): AST shape and type representation may differ; the algorithm and invariant follow it.
- **A model has to be earned by runtime prerequisites.** Before proposing "adopt the
  reference's model," confirm the runtime supports it (e.g. Nim's "always emit `=destroy`,
  moved values are zeroed, destroy-on-zero is a no-op" works only because `msDecref` is
  NULL-guarded — verify in `runtime/core/system.h`).
- **The fix is a verdict, not a menu.** The output is ONE verdict (SAME /
  DIVERGE-INTENTIONAL / DIVERGE-UNINTENTIONAL / DIVERGE-INCOMPLETE) and, when it is
  UNINTENTIONAL/INCOMPLETE, ONE fix: **follow the reference**, because a further divergence is
  the anti-goal, not a peer option. Surface a choice ONLY when (a) two paths are BOTH
  reference-faithful, or (b) a recorded DIVERGE-INTENTIONAL constraint applies and you choose
  *within* it. The hours a fix costs never decide between options (workspace §Language
  behaviour); a runtime cost counts only when measured.
- **A task-tracker's suggested fix does NOT override the trace.** BUGS.md, cards and handoff
  notes may propose a fix (often a convenient reuse of an existing mechanism). Re-derive the
  verdict from the reference source + NIM-REF this session; reject a proposal that diverges
  without a recorded reason, and say why.
- **Verify in your own worktree.** Other sessions work in parallel: list them with
  `~/nerdtools/claude/tools/wt.sh ls` (worktrees under `~/metascript/.wt/`, cards at
  `~/metascript/.wt/<name>.md`) and check a card's `Neighbours`. Probe in `/tmp` or your
  worktree; never edit another worktree or the main checkout, which only receives lands.
  Heavy probes run through `~/metascript/.gate-host/run-remote.sh` (workspace §Shared
  machines); the cost of a probe is never a reason to leave a row open.

## Workflow

### 0. Frame and open the ledger
Write the top question as the person would ask it and the shape of an answer that would
settle it ("`X` prints `Y` because `Z`; the fix is `W`"). If a ledger for it exists, read
it, fold in the person's answers and new facts, re-check rows whose evidence's inputs
changed, and continue from its open rows. Otherwise create it with the first sub-questions.

### 1. Establish the behaviour before opening any reference source
Make the behaviour happen on demand and pin exactly *when* it happens, because tracing a
mechanism that isn't the one firing burns hours.

1. **Build a HEAD-matched compiler.** A red can be a bug already fixed in the tree but not
   in the installed `msc`. Run the candidate build with the checks that use it in one
   run-remote call. Keep the object cache; suspect a stale cache only for a named
   stale-cache symptom. If the repro doesn't survive on a fresh candidate, there is nothing
   to trace.
2. **Minimal repro that RUNS, not just builds.** Print expected vs actual. Record both
   verbatim — the exact wrong value is evidence (e.g. `"noproc"` names which runtime path
   synthesized it). For a design question, the distinguishing programs play this role, and
   their `tsc` + `node` output is the expected value.
3. **Isolation matrix — vary ONE axis at a time** until the trigger boundary is exact. Sync
   vs async; with vs without a suspend point; `throw` in the try body vs in the catch body;
   `const x = await f()` vs `x = await f()`; direct vs cross-function. Build the neighbours
   that WORK too — a fix that doesn't explain why the neighbour works is not a root cause.
4. **Memory and lifecycle run on native C under `--mm=drc`**, which always collects cycles;
   `--gc=drc|orc` is gone and refused (`src/compiler/options.ms`). Add a variant where the
   value is reachable from a cycle, because the collector path is part of the one mode, and
   a JS or Raiser run alone never exercises DRC.
5. **Gate:** you can state the boundary in ONE falsifiable sentence — "A works, A+B fails" —
   and predict a case you haven't run yet. Only then continue.

The repro set (paths + one-line outputs) goes in the ledger; it becomes the pin (with a
variant on a second axis, workspace §Compiler boundary) or the guard in `nim-guard`.

### 2. Pin the mechanism
Emit C for the failing case AND for the nearest passing neighbour, then diff the emitted ops
on each control-flow path (`paper/DRC-PROBE.md`). State the bug as a violated **invariant**,
not a symptom (e.g. "destroy is skipped on a path where the value was NOT moved" — a
path-sensitive property stored path-insensitively).

### 3. Find the reference's analogous mechanism
Use the reference the layer table selects. In Nim: `injectdestructors.nim` (moves, scope
destroys, `processScope`, `moveOrCopy`, `destructiveMoveVar`, `pVarTopLevel`), `dfa.nim`
(`constructCfg`, last-read/last-use), `liftdestructors.nim` (`=destroy`/`=copy`/`=sink`/
`=wasMoved` bodies). In typescript-go: `internal/binder/` (flow graph),
`internal/checker/flow.go` (narrowing, loop labels, assignment types),
`internal/checker/checker.go` (types, inference, relations), `internal/ls/`. Across threads:
the ULTRALOCK requirement row and its §6 anchors. Read how the reference achieves the
invariant and **where** (compile-time decision vs runtime behaviour vs a separate pass), and
run the equivalent program on it when it runs. When no reference covers the layer, say so
and read the prior-art repos as evidence; whether that makes a NEW MECHANISM is decided by
the hard rule above, not by where the idea came from.

### 4. Diff — where do we deviate?
Line up the reference's mechanism against ours. Name the exact extra/missing step. Common
divergence shapes (Nim core):
- We added a **compile-time elision** Nim does at **runtime** (or in a later opt).
- We store a **path-sensitive** fact in a **path-insensitive** structure.
- Our **pending-flush / statement-boundary** model reorders vs Nim's explicit
  `sink; wasMoved` sequencing.

### 5. Classify the divergence — intentional or not
Grep `paper/NIM-REF.md` (and the ULTRALOCK row for a cross-thread part), and read the
history from coverage item 4:
- **Listed DIVERGE-INTENTIONAL** → read the rationale. The fix must RESPECT it: design inside
  that constraint. If the rationale no longer holds, say so and flag it for a decision.
- **Listed SAME but the code clearly isn't** → the smoking gun: an undocumented workaround
  crept in. Return to the reference.
- **Not listed** → compare observable results first, because NIM-REF §0 counts only a
  different result as a divergence. Same result on every backend → no divergence: no entry,
  no refactor. Different result → unintentional: return to the reference's model.
- **A new entry** is written only when the divergence is forced: the reference's behaviour
  breaks the safety rule, or the TS meaning cannot be carried on its mechanism. Show that
  evidence and write it in NIM-REF (a typescript-go mechanism cites it in `TS:`) after the
  person approves. A difference seen only where a type lies is a bug for an inbox card,
  because an entry reads as permission to every later session.

### 6. Try to refute the answer
Write the strongest other explanation that fits the same evidence, and the read or run that
would tell them apart; do it and record the row. Run at least one prediction the answer
makes that was not run before, on an input the report did not show. An answer that survived
no attempt to break it is a hypothesis.

### 7. Answer gate
Write the answer in one or two sentences as a claim. Point each premise at an answered row.
If a premise has no row, or any row is open, return to the step that settles it. Proceed
only when every remaining row is answered, refuted, needs person or unreachable, and the
coverage list is marked for each sub-question.

## The report

Lead with what changes for the app author, following `~/metascript/CLAUDE.md` §Reporting,
in this order:

1. **The answer**: the claim from step 7, app-visible first, and what it rests on ("pin red on
   main, green on the candidate; Nim's pass read at `file:line @commit`"). When a
   needs-person row bounds it, say so in the same sentence ("holds unless question 1 is A").
2. **The evidence**: the rows that carry the answer, compactly: the boundary sentence and its
   passing neighbours, the violated invariant, the exact divergence (reference
   `file:line @commit` vs our `fn` `file:line`), the verdict with the NIM-REF evidence, the
   refutation attempt and the prediction that held.
3. **The fix**: one return-to-reference plan, staged when risky (a minimal step that fixes the
   bug by moving toward the reference, then the full alignment that deletes the
   non-reference mechanism), its runtime prerequisite, the reach it covers and what it does
   not reach, and the edit-loop verification (`src/test/CLAUDE.md` §Edit loop: the pin red
   on the old compiler and green on the candidate in its backend variants, plus the check
   that guards the adjacent hard-won fix).
4. **Questions for the person**, only for needs-person and unreachable rows, numbered so
   they can answer "1: A, 2: yes". Each one carries, in this order:
   - what is already settled and by which evidence, so the question stands on its own;
   - the exact missing fact or choice, and what was tried to settle it without them;
   - the options, each with what the author's program does under it (a minimal program and
     its real output when the behaviour decides) and what it costs;
   - the recommendation and the criterion that selects it (TS → reference → safety);
   - what the session does on each answer.
5. **Not verified**: what was not checked, and why.

Every hedge ("probably", "seems", "might", "có thể", "có lẽ") either names the row that
would settle it, which then gets worked, or the question it waits on. A sentence that only
suggests where to look is cut, because it hands the trace back to the person.

## Delegated traces

When a subagent traces (`trans-am` lanes, a fork), its brief carries the ledger path and the
coverage list, and it returns the ledger, not a summary; the main session re-reads the rows
that carry the answer before acting on it (global `CLAUDE.md` §Audit by yourself), because
a subagent's confident summary is where a skipped source hides.

## Anti-patterns
- **Ending with a direction.** "Next: check whether X" when X was readable or runnable this
  session; "the fix is probably Y" without the row that proves it.
- **Stopping at the first plausible mechanism.** One read of the firing site, no neighbour,
  no history, no refutation attempt.
- **Opening reference source before the trigger boundary is pinned.** Reading
  `injectdestructors.nim` to figure out what the bug *probably* is matches Nim against a
  guessed mechanism. Step 1 first.
- **Trusting a repro that was never run**, only built — or one built on the installed `msc`
  with a warm cache. Both routinely produce phantom bugs.
- **Restarting a repeated trace from zero** instead of continuing its ledger, or re-reporting
  answered rows as findings.
- **Asking the person a technical fact** a read or a probe could settle, or a question that
  does not carry what is already settled and what each answer would change.
- **Framing the fix as "Option A vs Option B" when one option follows the reference and the
  other invents a new divergence.** The reference wins unless NIM-REF records an INTENTIONAL
  reason not to; picking the faithful path out of a lineup is the trace's job, not the user's.
- Refactoring toward the reference when every program already keeps its result.
- Inheriting a divergence because a task-tracker note recommended it.
- Proposing a special-case that pattern-matches the failing idiom (symptom patch) instead of
  restoring the invariant.
- Inventing a second branch-aware mechanism when the reference (and our own `optimize.ms`)
  already has the branch-awareness in one place.
- Declaring "root fix" before the predictions and the runtime prerequisite are confirmed.
- Editing shared analyzer files while another worktree holds them (`wt.sh ls`, then
  `git diff main...wt/<other> -- <paths>`).
