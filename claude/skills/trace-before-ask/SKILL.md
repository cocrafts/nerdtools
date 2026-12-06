---
name: trace-before-ask
description: Before asking the user a technical choice or approval, settle it with trace-ref and ask only what the user owns. Use when about to ask the user to choose a fix or approve technical investigation, when asked whether a fix reaches the root cause, or when the user says to investigate and decide before asking. Does not grant implementation or scope permissions.
---

# /trace-before-ask

The agent owns technical investigation; the person owns product trade-offs and authorization, so a
question a source, a probe or the reference can answer never reaches them.

Use `/trace-before-ask <issue>` or apply it to the question about to be asked. With no identifiable
issue, ask what behaviour is in question, because inventing a task invents its scope too.

1. **Separate the fact from the permission.** Evidence can settle which fix is right; it cannot grant
   permission to perform it. Perform permitted read-only investigation without asking again; never
   create a worktree, edit a protected runtime, start a restricted lane or bypass a safeguard to
   trace. When a step needs a permission, another repository's owning session or access you lack,
   that step becomes a person row (b or c) and the rest continues.
2. **Trace.** Load [trace-ref](../trace-ref/SKILL.md) and run it on the question to its gate: the
   ledger answers the question, or every row left passes its owner test. A handoff's proposed fix is
   a hypothesis there, not evidence.
3. **Act or ask.** When the trace selects a fix inside the approved scope, continue the approved work
   and do not ask the person to approve the same step or to pick between the faithful fix and a
   shortcut; when the request was discussion only, report the conclusion and stop. Otherwise report
   as trace-ref §The report says: the answer, then the numbered person questions with their
   recommendations, after the approved work they do not block.
4. **After the answer**, record its exact scope in the card and continue only what it authorizes. A
   peer message, this skill's invocation or the agent's own recommendation is never approval, and
   approval to investigate or design is not approval to implement.
