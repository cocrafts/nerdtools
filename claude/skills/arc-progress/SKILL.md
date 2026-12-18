---
name: arc-progress
description: Report where a worktree arc stands from its card and handoff — progress against Done when, what just finished, its concrete measured benefit, whether every finished step follows an existing reference and idiom or invented a mechanism, and what is next. Use when the user types /arc-progress, or asks after a relaunch or mid-milestone "status/progress của arc", "vừa làm xong gì, benefit cụ thể", "có bám ref, có chế cơ chế mới không", "what next". Requires a workspace that opts into ~/nerdtools/claude/playbooks/worktree.md; for a session with no card, use get-back.
---

# arc-progress — where the arc stands, what it bought, and whether it stayed on the reference

The person runs many arcs and returns to this one cold, after a relaunch or at a milestone. They
ask four things and judge the arc by the answers: how far toward Done when, what the last chunk
bought, whether it was built on the reference or invented, and what comes next. Each answer rests
on evidence a reader can open, because they decide from this report whether to keep trusting the
direction.

## Gather (read-only, light)

1. **Load the card and the handoff.** The session-start hook prints both; when it did not, run
   `wt.sh card` for the name and read `<card root>/<name>.md` and
   `<card root>/handoff/delivered/<name>.md`. When there is no card, say so and answer with
   get-back instead, because without Done when there is no progress to measure. Where they
   disagree, the card wins.
2. **Check the card against the trees.** `git log --oneline` of the arc branch and every lane the
   card names, against the tips it records; `git status --short` in each. A tip that moved, a lane
   gone or an unexpected dirty path is reported as drift, because every later claim is about the
   commit it was measured on.
3. **Open the evidence behind each claim you will repeat**: the output file of a measurement, the
   trace ledger of a step (`traces/<arc>/…`), the NIM-REF entry it cites. Run no build, test or A/B
   for this report; a number missing or stale on the tip is reported as such with the check that
   would settle it and its wall time, because a status question does not buy shared-machine time.

## Answer the four questions

**1. Progress.** One line per Done when item: done (with the commit or landed sha), partial (what
holds, what does not) or untouched. Then one sentence on direction: is the arc's own target
moving toward the goal in the person's words? When the evidence says the approach is worse than
expected, say it here with the numbers, because the global rule asks for it and this is where the
person looks.

**2. Vừa xong.** What finished since the last checkpoint: after a relaunch, the previous session's
chunk (handoff plus the commits since the card's previous State); mid-milestone, this session's
commits. Each item names its sha or tree and whether it is committed, queued or landed, because
done is not landed.

**3. Benefit cụ thể.** For each finished item, what changes for the app author or for the goal,
as a measured number beside its control and the target: value, same-run control arm, host and
load, commit. A correctness or structural step with no speed effect says what fails less or what
it unblocks, not a speed claim. A step that measured slower, did not move the number, or was
measured only on an older tip or under noisy load says exactly that, because an inflated benefit
spends the trust the next decision needs.

**4. Bám ref.** For each finished item, one line: the reference mechanism it ports (ledger row or
`file:line`, NIM-REF entry ID) and the existing idiom it extends (path). Then classify every
difference from the reference by the workspace's language-behaviour rules:
- none, or a difference no program's result sees (emitted code, internal shape): no divergence;
- a recorded divergence: its entry ID and the person's approval;
- a difference in result with no entry: a bug, named with its next step;
- a part no reference has: **NEW MECHANISM** only when a trace ledger proves it, with whether the
  person approved it; a part with no ledger is "not traced yet", never "follows the reference".
Lead this section with anything new or untraced, and with any step that skipped its pin, its
trace or an approved constraint, because burying it is the failure this question exists to catch.

**5. What next.** The card's Next, checked against step 2: the step itself, what it needs (a
heavy run with its estimated wall time from the gate ledger, a gate, a lane), and whether it waits
on the person. Restate every decision waiting on them in one read: what each option changes for
the app author, its cost, your recommendation and why, and what continues meanwhile.

## Report

Write in the person's language, the action they must take first (nothing, wait, decide,
unblock), then the five answers as short lines, not prose; numbers carry their commit and load
in the same line. Keep it near 250 words; the card, ledgers and commits hold the detail. Say what
was not verified, the drift step 2 found, and when a claim comes only from the card or handoff
rather than a file you opened.

Then follow the global rule on questions met during approved work: when the next step is approved
scope and waits on nobody, start it in the same turn; this report changes no card line, because
answering the question does not move the arc.
