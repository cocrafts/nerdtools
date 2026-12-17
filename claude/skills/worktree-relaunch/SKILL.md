---
name: worktree-relaunch
description: End a worker session at a chunk boundary and hand its worktree to a fresh session. It rewrites the card as a lean State, writes a one-generation handoff file with the session's hot memory, and gives the kickstart line. Use when the user types /worktree-relaunch, after a sizable chunk of an arc is committed or landed, when a design question has gone to the person, or before a long investigation in an already heavy session. Requires a workspace that opts into ~/nerdtools/claude/playbooks/worktree.md.
---

# worktree-relaunch — a fresh session for each chunk of an arc

A large transcript makes a fresh session useful at a safe chunk boundary; no universal
300k quality ceiling has been measured. Compaction preserves the current investigation,
while a relaunch deliberately rebuilds its working context. An arc outlives its sessions:

- **code and commits** hold what was done;
- **tracked docs** hold what is known;
- **the card** holds where we are;
- **one handoff file** carries what the last session knew that is too hot to keep.

Relaunch on purpose at a chunk boundary. Before compacting the same session, run only step 3
(rewrite the card) and step 4 when hot state would be lost, then compact; skip settle, clear
and kickstart, because compaction keeps the in-flight step that a relaunch would discard.

**When:**
- a chunk is committed or landed and the next step is new work, at any context size, because the
  next work does not use the old context and every turn pays for it;
- a design question went to the person, and the session would otherwise idle on a large context;
- before a long investigation in a session that is already heavy.

**Not mid-step.** Finish or revert the step first.

## Where each kind of knowledge goes

| kind | lives in |
|---|---|
| what was done | commits and code — `git log` answers it |
| what is known: measured numbers, rejected approaches, why this shape | tracked docs (`playbooks/documentation.md`: a card is not a doc); the card holds them only until close-out, marked to move |
| where we are: goal, done-when, landed ranges, closed paths, questions waiting on the person, next step | the card |
| hot memory: local artifacts (caches wiped or warm, jobs still running), machine conditions, traps met this session, probe code from a scratch dir, the person's recent words, what not to trust | `<card root>/handoff/<name>.md` |
| a lesson that holds beyond this arc | memory, under the memory rules |

The test for each line: will it still be true, and still matter, after the next session? If yes,
it goes in the card, docs or memory. If it is true now and stale a generation later, it goes in
the handoff.

## Steps

1. **Re-read the rules, in order:**
   - the global `CLAUDE.md`;
   - the repository's `CLAUDE.md`;
   - the workspace `CLAUDE.md`;
   - `playbooks/worktree.md` and `playbooks/documentation.md`.

   Write to today's rules, not to your recall of them. Card location and required lines (a
   `Repo:` paragraph, `Layer`/`Kind`/`Mechanism`) differ by workspace.

2. **Settle the tree:**
   - Commit finished steps through the repository's commit procedure. Revert or finish a half step.
   - Stop every background job, or name it in the handoff with its process, path and output file.
     The next session cannot see a job it did not start. On Windows, kill the whole process tree.
   - Wait for running subagents instead of stopping them, and record each result in the card or
     handoff: a subagent reports only to the session that started it, so its work is lost to a
     cleared one.
   - Remove probe dirs that the gate would read as changed paths.
   - `git status --short` is clean, or every leftover is named in the handoff.

3. **Rewrite the card. Overwrite it, never append.**
   - **Goal and Done when:** keep the person's words. Strike done items (`~~…~~`). Mark dropped
     items with the reason.
   - **State:** use the worktree playbook's Verified, In flight, Blocked and Next contract.
     Name checked commits/trees, evidence paths and verification limits; label hypotheses.
     Keep only the landed baseline and closed-path pointers needed for the next decision,
     because a new session needs where we are, not a second history.
   - **Neighbours:** only live ones. Check that each branch and card still exists.
   - **Cut:** session narrative, step-by-step history, anything grep or `git log` answers, and stage codes.
   - **Size:** State ≤4,000 Unicode characters; whole card ≤8,000, per the worktree playbook.
     Count characters, not lines: long lines still consume context. Remove narrative and move
     durable findings to docs when over; never cut approved constraints to fit.

4. **Write the handoff.** Overwrite `<card root>/handoff/<name>.md`, where `<card root>` is the
   directory that holds the card. It lives for one generation. The subdirectory keeps it out of
   every tool that reads `<card root>/*.md` as cards.
   - The first line: what is in flight now, and what the next session must not start without the person.
   - Local state that is not in git: outputs deleted, caches cold or warm, the candidate built and
     at which sha, jobs running and where they write.
   - Machine conditions that decide whether a number is comparable.
   - Traps met in this session, each with the rule that avoids it.
   - Probe code that lived in a session scratch dir, inlined, since the scratch dir dies with the session.
   - The person's recent words and preferences picked up this session, verbatim where the wording matters.
   - What not to trust.

5. **Acceptance test.** From the card and the handoff alone, answer:
   - What is the goal, and how far along is it?
   - What is the next step, and what does it need?
   - What is waiting on the person?
   - What local state would surprise a fresh session?

   Every question you cannot answer is a hole. Go back to step 3 or 4.

6. **Report.** Three lines at most, then the global git line (it names the card and the handoff
   as edits outside the repo), then the kickstart line. It carries no prompt, because the
   session-start hook prints the handoff and card of any worktree `wt.sh card` resolves. When
   `wt.sh card` fails here (a branch other than `wt/<name>`), bind it first with
   `git config branch.<branch>.wtcard <name>`, or the fresh session starts without either:

       cd <worktree>; claude

   The person opens it and says "continue". Do not clear or exit on the person's behalf.

## The receiving session

`wt.sh context`, the session-start hook, prints the handoff when one exists and moves it to
`handoff/delivered/<name>.md`, so a later session start never reprints a stale one and no session
deletes it. Then it prints the card. The receiving session:
1. states the step in flight in one sentence;
2. verifies each local-state claim it will rely on, which is cheap (`git status`, the named paths).

If the handoff and the card disagree about what is in flight, the card wins.

## Traps

- **Appending to State.** The card grows into a transcript nobody reads. One reached 331 lines
  before this skill; the rewrite that replaced it was 90.
- **Hot memory in the card.** Cache state, machine load and pids go stale and mislead sessions
  generations later.
- **A durable decision only in the handoff.** It dies with the file.
- **A kickstart prompt.** The hook already prints the handoff and the card. A prompt that restates
  either one drifts from it.
- **Relaunching while a background job still runs, without saying so.** The next session either
  duplicates it or measures on top of it.
- **Session names and pids as addresses.** Identify work by its path. Processes die.
