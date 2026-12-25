# Launch coordination

Templates for when a launch stops being “a release ticket” and becomes a **cross-functional coordination problem**: experiments, customer promises, postmortems, and who owns what when the pager fires.

Everything here is **generic** (no customer names). Copy into your internal wiki or adapt for GitHub issues.

---

## What’s inside

| Path | Use |
|------|-----|
| [`templates/experiment-brief.md`](templates/experiment-brief.md) | Hypothesis, success metric, ethics/stop rules, rollout slice. |
| [`templates/customer-impact-onepager.md`](templates/customer-impact-onepager.md) | Who is affected, blast radius, comms cadence, rollback language. |
| [`templates/postmortem.md`](templates/postmortem.md) | Timeline, root causes, action items with owners. |
| [`templates/raci-launch.md`](templates/raci-launch.md) | Minimal RACI for eng / design / PM / support / legal touchpoints. |
| [`templates/stakeholder-comms.md`](templates/stakeholder-comms.md) | Exec update skeleton: decision, tradeoff, what we are **not** doing. |
| [`templates/ai-launch-readiness.md`](templates/ai-launch-readiness.md) | AI feature checklist: what the agent may do, whether it is good enough to ship, and whether people keep using it. |

---

## How to use

1. Fork or copy a template into a ticket / doc system.
2. Delete sections you do not need; **do not** leave empty boilerplate in customer-facing comms.
3. Link the filled doc from the release issue / incident thread.

---

## Worked examples

Filled-in templates for **fictional** products, to show the level of detail each section expects.

| Path | Shows |
|------|-------|
| [`examples/ai-launch-readiness-example.md`](examples/ai-launch-readiness-example.md) | AI launch readiness for an invented refund assistant: tool rules, eval results against a baseline, and a decision to ship in one language while holding others. |
| [`examples/postmortem-example.md`](examples/postmortem-example.md) | Postmortem for an invented pricing incident: a UTC timeline with sources, a fail-open root cause with contributing factors, and action items with owners and dates. |

---

## License

MIT.
