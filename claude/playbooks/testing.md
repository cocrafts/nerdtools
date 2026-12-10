# Testing — a test runs in seconds

Read this before choosing, running or waiting on a check, in any project. It says how to keep a test short and what to do
when one is not. A workspace adds its own hosts, gates and suites on top of it.

## The budget

The person, 2026-12-10: tests that take hours are unacceptable waste; about 30 minutes is already too much; a normal test
is under 1 minute.

- **A check normally finishes in under a minute**, because the person waits on it and every session behind it waits on
  the same machines; a check that takes longer is a defect to fix, not a cost to accept.
- **More than a few minutes is critical.** That holds for every kind of check: an edit-loop check, a proof before a
  commit or a land, a rerun, a whole suite run by hand, a benchmark, a release check, a gate.

## Before a run: estimate, then choose the smallest check

Name the decision the check settles and estimate its wall time from a measurement (a previous run of the same check, the
job ledger, the suite's own timing lines), because an estimate from memory is how hour-long runs get started as routine.
Choose the smallest check that settles that decision: the one test or program the change reaches, against a compiler or
build you already have. When the estimate is past a few minutes, treat it as critical before starting it.

## When a test is critical

When a check you are about to run, are running or are waiting on will take or has taken more than a few minutes:

1. Start no further run of that kind, because repeating it multiplies the waste the person asked to stop.
2. Report it to the person at once, headed `CRITICAL: test time`, with: what runs, its estimated or measured wall time
   (say which), where the time goes if known, the smallest check that would prove the same thing, and the fix you
   propose for the test.
3. Ask them to decide: wait it out, cut the check, or fix the test first. Continue independent work meanwhile.
4. File the slow test where its repository keeps cards, with the measurement, so the next session does not pay it again.

## How a test becomes seconds

Prefer, in this order, the change that keeps what the test proves:

- **Test the unit where the contract lives**, in process, instead of through the whole pipeline; a contract of one
  function does not need a full build to show.
- **Build once and share it across cases.** Cases that each rebuild the same compiler, standard library or runtime pay
  the same minutes again; join many small programs into one build where they do not interfere.
- **Keep caches warm** and never disable them in a test unless the cache is what the test checks.
- **Wait on the event, not on the clock.** A fixed sleep or a poll that waits out a timeout is time spent proving
  nothing; wait for the signal with a bound that fails loud.
- **Run independent cases in parallel**, each in its own directory, sized to the cores the machine actually has.
- **Split an exhaustive sweep** (an oracle over every input, a whole corpus) into a fast representative core that runs
  every time and the full sweep in the release ladder, and say what the core no longer covers.
- **Judge a slow test by what it catches per hour**: one red it once caught is a reason to keep its coverage, not a
  reason to keep it slow.

A change to a test is reported like any other: what it proves now, what it stopped proving, and the time it went from
and to.
