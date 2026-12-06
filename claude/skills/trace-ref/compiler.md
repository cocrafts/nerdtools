# trace-ref in recompiler

Read this when the trace's subject is compiler or runtime behaviour, from recompiler or from a
consumer repo. It adds what the recompiler's mechanisms need to the steps in [SKILL.md](SKILL.md).

## The reference by layer

A session with no source to read falls back on memory and reports a guess as a trace. The rule and
its reasons are workspace `~/metascript/CLAUDE.md` §Language behaviour; checkout paths are
`paper/local.md`.

| layer | reference | role |
|---|---|---|
| core: DRC/ownership, transforms, codegen, generics and monomorphization, macros and the VM, overload ranking | Nim, `~/projects/nim/compiler/`, and its `lib/` for std behaviour | authority for the mechanism |
| TS-surface mechanisms Nim has no analog for: binder and flow narrowing, unions and literal types, TS-style inference, LSP | typescript-go, `~/projects/typescript-go/internal/` | authority for the mechanism; TS decides what the author's code means |
| formatter: `msc fmt`, LSP formatting edits | Biome, `~/projects/biome/crates/biome_formatter`, `biome_js_formatter`, `biome_lsp`; typescript-go `internal/format/` alongside | authority for the mechanism; Prettier (`~/projects/prettier`) shows the expected output |
| what crosses threads: custody on a move, views read on another thread, the pool and its waits, actors and pids, module state other threads read | `paper/ULTRALOCK.md` first, its law and §6 reference index; Nim's parts there (`compiler/spawn.nim`, `lib/pure/concurrency/threadpool.nim`, `compiler/isolation_check.nim`, `--mm:atomicArc`, `--mm:yrc`) for what they cover | ULTRALOCK is binding law; a Nim counterpart's divergence gets a NIM-REF entry; `PARALOCK*.md` is history (§7 maps it) |
| what none of the above covers: borrowing, comptime, toolchain | Pony (`~/projects/ponyc`), Swift, Rust, Zig (`~/projects/<name>`), unless the card names one as the arc's reference | prior art, not authority |

When Nim and TS both have a mechanism for one concern, TS decides what the author sees and Nim the
mechanism underneath, so the core does not drift from Nim. Within one thread (hooks, moves and
sinks, destroy injection, cursor and `lent`, the cycle collector's own work) the core stays on Nim,
even inside an async or actor program. When Nim's std refuses what TS allows (a `Table` mutated
while iterated asserts in `lib/pure/collections/tables.nim`), that is a `design` trace: the TS
meaning is kept when a probe shows it is safe, and refused with an error when it cannot be.

Where to read first. Nim: `injectdestructors.nim` (moves, scope destroys, `processScope`,
`moveOrCopy`, `destructiveMoveVar`, `pVarTopLevel`), `dfa.nim` (`constructCfg`, last-read/last-use),
`liftdestructors.nim` (`=destroy`/`=copy`/`=sink`/`=wasMoved` bodies). typescript-go:
`internal/binder/` (flow graph), `internal/checker/flow.go` (narrowing, loop labels, assignment
types), `internal/checker/checker.go` (types, inference, relations), `internal/ls/`.

## The reference, read and run

- **Name what was read and what was run separately**, because they are different builds. The Nim
  read is the checkout's commit (`git -C ~/projects/nim log -1 --format=%h`); the Nim run is the
  `nim` on PATH, a release (record `nim --version`); an option the release lacks (`--mm:yrc`) is
  read-only evidence.
- **Pull typescript-go and Biome before citing them** (`paper/local.md`), and name the commit read.
- **TS meaning is a run of `tsc` + `node`** (record `tsc --version`): the oracle for what the
  author expects. typescript-go is read for how; it is not the binary that runs.
- **Run the reference's equivalent program** unless the construct has no spelling there; name that
  construct in the row.

## Builds and probes

- **Probes live in `zprobe/` inside the worktree**, untracked, never committed: run-remote copies
  only the worktree's tracked and unignored files, so a probe in `/tmp` never reaches the build.
- **One remote call per candidate** builds it and runs every probe on it, because each call may
  land on another host (workspace §Shared machines):
  `~/metascript/.gate-host/run-remote.sh --cores 8 --job "<card>: <what>" -- bash -c 'msc build
  src/index.ms --danger --lto=off --output=msc && ./msc run zprobe/a.ms && ./msc build zprobe/a.ms
  --emit=c && sed -n "/^void main_/,/^}/p" out/debug/a.c'`. The emitted C stays on the host, so
  print what the row needs in the same call. Keep the object cache; suspect it only for a named
  stale-cache symptom.
- **A HEAD-matched build first**: a red can be a bug the tree already fixed but the installed `msc`
  lacks. If the repro does not survive on it, the trace ends by naming the commit that fixed it.
- **Outside recompiler** (a consumer repo), never write under recompiler: run the repro on the
  installed msc, record the `binary` line of `~/.metascript/BUILD`, and end the trace in a compiler
  card as `~/metascript/docs/COMPILER-HANDOFF.md` describes.
- **Memory and lifecycle run on native C under `--mm=drc`**, which always collects cycles; add a
  variant where the value is reachable from a cycle. JS skips DRC; the Raiser runs the injected ops
  on its VM; only native C exercises `runtime/core`.
- **The repro matrix** varies one axis: sync vs async; with vs without a suspend point; `throw` in
  the try body vs the catch body; `const x = await f()` vs `x = await f()`; direct vs
  cross-function. The repro set becomes the pin with a variant on a second axis
  (`COMPILER-HANDOFF.md`) or the guard in `nim-guard`.

## Mechanism and divergence

- **Pin the mechanism** by emitting C for the failing case and its nearest passing neighbour and
  diffing the ops on each control-flow path (`paper/DRC-PROBE.md`). State it as a violated
  invariant, not a symptom ("destroy is skipped on a path where the value was not moved").
- **Common divergence shapes**: a compile-time elision Nim does at runtime or in a later pass; a
  path-sensitive fact stored path-insensitively; a pending-flush model that reorders Nim's explicit
  `sink; wasMoved`. A second branch-aware mechanism beside the one in `src/analyzer/optimize.ms` is a
  divergence of its own.
- **The reference is authority for the algorithm, not the representation** (NIM-REF §0; AN-4 is an
  example): AST shape and type representation may differ.
- **A model is earned by its runtime prerequisites**: before adopting the reference's model, confirm
  the runtime supports it (Nim's "always emit `=destroy`, destroy-on-zero is a no-op" holds only
  because `msDecref` is NULL-guarded in `runtime/core/system.h`).
- **Classify** by comparing observable results first, because NIM-REF §0 counts only a different
  result as a divergence. Search NIM-REF by our function names and the reference's proc names, read
  the NIM-MAP row for the concept, and quote the entry ID or the searches that found none.
  - Same result on every backend: no divergence, no entry, no refactor, whatever the code looks like.
  - Different result, listed DIVERGE-INTENTIONAL or DIVERGE-NARROWED: the fix respects the recorded
    rationale; if the rationale no longer holds, that is a person row (b).
  - Different result, listed SAME or not listed: unintentional; return to the reference's model.
  - A new entry only when the divergence is forced (the reference breaks safety, or the TS meaning
    cannot ride its mechanism), after the person approves; a difference seen only where a type lies
    is an inbox card, because an entry reads as permission to every later session.
- **The verdict is one of** SAME, DIVERGE-INTENTIONAL, DIVERGE-NARROWED, DIVERGE-UNINTENTIONAL,
  DIVERGE-INCOMPLETE, with one fix: follow the reference. A choice exists only between two
  reference-faithful paths, or within a recorded intentional divergence.
- **NEW MECHANISM** is a finding the trace proves part by part (workspace §Language behaviour); until
  each part is read in Nim and typescript-go it is "not traced yet". A proven one is a person row (b).
- **A fix proposed by a card, BUGS.md or a handoff is a hypothesis**: re-derive the verdict; reject
  a proposal that diverges without a recorded reason, and say why.

## Fix and close

- Verification is the edit loop of `src/test/CLAUDE.md`: the pin red on the old compiler and green
  on the candidate in its backend variants, plus the check that guards the adjacent hard-won fix.
- Before editing a shared analyzer file, check whether another worktree holds it (`wt.sh ls`, then
  `git diff main...wt/<other> -- <paths>`).
- Source and comments never name the reference or its `file:line`; cite the NIM-REF ID.
- A report closing a fix ends with the workspace close line (`layer · kind · fix · mechanism`).
