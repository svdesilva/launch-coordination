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
| [`templates/deprecation-plan.md`](templates/deprecation-plan.md) | Removing a feature or API version: who is affected, runway, migration path, exceptions, go/no-go for removal. |
| [`templates/launch-day-runbook.md`](templates/launch-day-runbook.md) | The day itself: T-minus timeline, go/no-go criteria, flag ramp, monitoring thresholds, rollback procedure, comms triggers, T+1h / T+24h / T+7d checkpoints. |

---

## How to use

1. Fork or copy a template into a ticket / doc system.
2. Delete sections you do not need; **do not** leave empty boilerplate in customer-facing comms.
3. Link the filled doc from the release issue / incident thread.

---

## License

MIT.
