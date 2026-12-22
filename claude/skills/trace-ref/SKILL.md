---
name: trace-ref
description: Trace a question to the bottom against its reference until the session can answer it with certainty — a compiler bug, a design or language-behaviour question, a performance gap, the choice of a model to follow, or a port — in recompiler or any ~/metascript repo. It identifies the reference (Nim, typescript-go, Zig, OpenSSL, Herdr, whatever the person, card or repo names), reads what we already have, runs the behaviour, decides by the criteria, and asks the person only what they own, as numbered questions they can answer without opening the ledger. Use when the user types /trace-ref (formerly /trace-nim), when a bug needs its root cause, before changing a compiler mechanism, or before asking the person a technical choice.
---

# Trace Ref

A trace exists so the session can **answer the question itself, with certainty**, and the person
does not have to send it back. It ends in one of two states, never a third:

- **Answered**: the answer is a claim, and every premise is a ledger row read or run this session
  (or carried forward with its unchanged inputs named).
- **Exhausted**: every source the question type requires is read or run, and what remains passes
  the owner test below; those rows go to the person as numbered questions.

A direction ("we should look into X", "probably Y", "do you want A or B?") is never an output,
because it hands the trace back. When X can be read, run, measured or fetched, do it now.

The person's recorded pushbacks show where traces stop short; each step below closes one: the
reference not identified (the arc followed Zig, the session said "no reference"), a reference not
fetched ("no checkout here"), our own mechanism not read (a hook designed without reading our
`.toString` protocol), a non-reference option recommended without proof ("why not follow Nim?"),
models not compared ("which BigInt model is best?"), and a decision the evidence selected asked
back as a menu.

## Owner test — who decides

Apply it to every question before it reaches the person, because asking what the session owns is
the failure the person meets most.

- **The session decides**: which reference or model to follow; the fix the criteria select; to
  measure before choosing; to fetch or update a reference; slice order; doc lines inside the arc;
  which probe settles a row (the cheapest that settles it, first), and to stop probing a row once
  it is settled, because a rerun on unchanged inputs adds nothing.
- **The person decides**, and only these:
  - **(a)** a product or scope choice: options that tie on the criteria and differ in what the
    author or user gets; or work outside the arc's goal.
  - **(b)** a permission: push, `--no-gate`, a known-red row, a NIM-REF entry for a forced
    divergence, a proven NEW MECHANISM, a new arc or repo, deleting others' work, spending money.
  - **(c)** a fact only they hold (intent, an outside constraint) that no searched source records.

The criteria are the repo's: for recompiler and any port of a reference, TS → reference → safety
(workspace `~/metascript/CLAUDE.md` §Language behaviour); elsewhere what the repo's `CLAUDE.md`
or the card states. The hours an option costs never decide; a runtime cost counts when measured.

## The ledger

The ledger is the trace's state, so the trace can be checked, continued on a repeat, and audited
when delegated. Keep it at `~/metascript/.wt/traces/<card>/<slug>.md` (`_nocard` when there is
no card); before creating one, `rg` the question's symbols under `~/metascript/.wt/traces/`, and
continue a ledger that exists. Link it from the card's State and name it in the report's git line.

```markdown
# <the question, in the person's words>

type: bug | design | perf | model | port
repo: <repo>
card: <card or _nocard>
asked: <date> "<the person's words, and each later pushback>"

## R1 <sub-question>
source: behaviour | reference | candidates | criteria | existing | history | pins | profile | decomposition | parity | ts-meaning | other
status: answered | refuted | open | person | unreachable
evidence: read <path>:<line> @<commit>
  run <probe or command> -> <verbatim output>
  carried <where from>, inputs unchanged: <tree, binary, flags>

## Answer
<the claim, citing rows as [R1][R3]>
```

- A `reference` or `candidates` row adds `searched:` (where the reference was identified).
- An `open` row adds `next:`; it blocks the report, so work it.
- A `person` row adds `owner: a|b|c`, `ask:`, `recommend:`, `meanwhile:`, then its options, each
  with what the program or product does under it (a minimal program and its real output when
  the behaviour decides). Write `ask:` for someone who has read neither the ledger nor the code:
  what the thing is, what it does and where they meet it, then the question, because the report
  is made from this line and a name from the code leaves them nothing to decide on.
- An `unreachable` row adds `tried:`, one line per read or run attempted. A missing checkout is
  fetched and a cost is paid, so neither makes a row unreachable. It is reported under "not
  verified", and goes to the person only when they hold the missing access.

`python3 ~/nerdtools/claude/tools/trace-ledger.py check <ledger>` refuses an open row, evidence
without its form, a required source with no settled row, a reference row without `searched:`, a
cheap unreachable, and an Answer resting on an unsettled row; it prints the person questions.

## Workflow

### 0. Frame
Write the person's question and every pushback on it into the header; read the card's quoted
words. Pick the type, because it fixes the sources the trace must settle (the checker enforces
the required ones):

| type | required sources | what settles them |
|---|---|---|
| bug | behaviour, reference, existing, history, pins | repro and isolation matrix on a HEAD-matched build; the reference read and run; every producer and consumer of the invariant; why ours is this way; the tests that pin it |
| design | behaviour, reference, existing, history (+ ts-meaning in recompiler) | the programs that distinguish the candidate answers, run on ours and on the reference; TS meaning run on `tsc` + `node`; our existing mechanism or protocol for the concern |
| perf | behaviour, reference, existing, profile, decomposition | measurement by flow; the comparison implementation read and run; a profile of both; the gap split into parts that add up to the observed ratio |
| model | candidates, criteria, existing, history | every candidate model read (and run where it runs), compared on the criteria in one table; one chosen |
| port | reference, existing, parity | the whole reference unit read; a parity probe per behaviour |

Seed rows for what happens, why, whether we diverged, whether on purpose, and the fix.

### 1. Identify the reference
Take it, in this order, from the person's words, the card and arc docs, the repo's `CLAUDE.md`
and docs, the workspace default by layer, then a search; record which in `searched:`. A
reference not on disk is cloned (`git clone --depth 1` into `~/projects/<name>`); one that is
stale is pulled; either way record the commit read. With several candidates, the type is
`model` or the comparison is its own rows: the choice is part of the answer.

### 2. Read what we already have
Before designing anything, find the mechanism, protocol or rule in our language, std or repo that
already covers the concern, and read why the code is the way it is (`git log -L` on the sites,
the card and its archive, `~/metascript/.inbox/`, NIM-REF and NIM-MAP in recompiler, the
person's earlier decision in the card or, when the card points to one, the conversation).

### 3. Establish the behaviour, then the mechanism
Run before reading the reference's internals, because tracing a mechanism that is not the one
firing burns hours: the repro and its working neighbours (bug), the distinguishing programs
(design), the measurement by flow (perf). Vary one axis at a time until the boundary fits one
falsifiable sentence ("A works, A+B fails") and predicts a case not yet run. Then read how the
reference achieves the invariant and where, run its equivalent program when the construct has a
spelling there, and name the exact step where ours differs.
In recompiler, read [compiler.md](compiler.md) first: probe placement, builds, reference
versions, the DRC specifics and the divergence classification are there.

### 4. Decide
The reference's exact behaviour is option zero. Recommend another option only with the run
program where the reference-exact result breaks the TS meaning or safety, because without it a
divergence is chosen, not forced. A fix restores the violated invariant; a special case that
matches the failing idiom is a symptom patch. Rejected options stay as refuted rows with their
evidence, so the next session does not retry them.

### 5. Refute
Write each other explanation the evidence still allows as a row, with the probe that tells it
apart, and run it. Run one prediction of the answer on an input the report will not show,
because a fix sized to the reported case passes its own pin. A root proven for one bug is not the
root of an arc's other bugs until each is traced.

### 6. Gate
Write the Answer citing its rows, run `trace-ledger check`, and return to the step that settles
whatever it refuses.

## The report

The detail lives in the ledger, so the report fits the person's ~150-word read (global
`CLAUDE.md` §Reporting):

1. **The answer**: the claim, app-visible first, and what it rests on ("the repro is red on a
   HEAD build and green on the candidate; the reference's pass read at `file:line @commit`").
2. **The fix** and what it does not reach; when the request included doing it, say it proceeds
   and do it, because the trace informs the approved work rather than pausing it.
3. **Questions**, one per person row, numbered so one reply answers all, each written as global
   `CLAUDE.md` §Working with the user "Ask a decision" says, plus what continues meanwhile. Bring
   what each option gives and costs them out of the row into the question, because the person
   answers from the report and does not open the ledger. When space runs short, shorten the answer
   before a question: the answer's detail is in the ledger, a question's is nowhere else they look.
4. **Not verified**, and the ledger path. A recompiler fix closes with the workspace close line.

## A repeat invocation

When the person asks what the thing is or for its context ("là gì", "hỏi có đầu có đuôi, full
context"), the question failed, not the trace: write it again as §The report says, from their seat.
Otherwise a second `/trace-ref` on the same question means the answer did not satisfy. Read the
person's words as naming a source the trace missed; reopen every unreachable row and every person row
whose question is technical; add a new other explanation and its prediction; report what changed
from the previous answer. Reprinting the previous answer is the failure the person complained of.

## Delegating

A subagent's brief carries the ledger path, the type and its required sources, and the subagent
returns the ledger, not a summary. Before acting, the main session re-reads the rows the answer
cites and every unreachable row (global `CLAUDE.md` §Audit by yourself), because a confident
summary is where a skipped source hides.
