# Launch day runbook

**Launch:**  
**Launch window (UTC):** start __ / end __  
**Launch lead (single DRI):**  
**Status:** draft | go | no-go | live | rolled back  

Use this for the day itself: who does what, in what order, and what makes you stop. Fill every threshold before the go/no-go meeting. A line that still reads `__` on launch day is a no-go. The planning questions (eval results, comms plan, who is affected) belong in the other templates; this one links to them.

## Roles on the day

| Role | Name | How to reach | Backup |
|------|------|--------------|--------|
| Launch lead (decides go / no-go / rollback) | | | |
| Release engineer (runs the ramp) | | | |
| On-call engineer (pages, rollback) | | | |
| Monitoring owner (watches dashboards, calls breaches) | | | |
| Support lead (customer-facing, ticket triage) | | | |
| Comms owner (status page, customer and internal messages) | | | |

One person may hold two roles. Nobody holds three.

## T-minus timeline

| When | Action | Owner | Done |
|------|--------|-------|------|
| T-5 days | Rollback drill: turn the flag off in staging, confirm the old path serves, time it | release engineer | [ ] |
| T-2 days | Dashboards and alerts exist with the thresholds below; a test alert reaches each person listed | monitoring owner | [ ] |
| T-2 days | Support brief sent: what changes, known limitations, how to escalate | support lead | [ ] |
| T-1 day | Comms drafted and approved: announcement, holding message, rollback message | comms owner | [ ] |
| T-1 day | Code freeze on the launch path; the build that ships is named here: `__` | release engineer | [ ] |
| T-2 hours | Go / no-go meeting, 15 minutes, using the criteria below | launch lead | [ ] |
| T-30 min | Launch channel open; everyone in the roles table has confirmed they are online | launch lead | [ ] |
| T-0 | Ramp step 1 | release engineer | [ ] |

## Go / no-go criteria

All must be true. The launch lead records the decision and the time in the log at the end of this document.

- [ ] Build `__` is deployed to production behind the flag and serves to an internal test group.
- [ ] Rollback drill passed within the last 7 days; measured time to old path: __ minutes.
- [ ] Error rate and p95 latency on the launch path have been at or below the thresholds below for the last 24 hours with internal traffic.
- [ ] Alerts route to the people named above, verified with a test alert.
- [ ] Support brief acknowledged by the support lead.
- [ ] Comms approved, including the rollback message.
- [ ] No open incident on a system the launch depends on.
- [ ] No other launch, migration or maintenance window scheduled in the next __ hours.
- [ ] Every role has a named person and a backup online for the whole window.

**No-go** means the launch moves to the next window, not that the ramp starts "carefully". Record who decided and why.

## Feature-flag ramp

| Step | Audience | Hold for at least | Advance only if | Owner |
|------|----------|-------------------|-----------------|-------|
| 0 | Internal accounts | 24 h (before T-0) | no threshold breached | release engineer |
| 1 | __% of traffic, or named accounts: __ | __ min | no threshold breached and at least __ requests observed | release engineer |
| 2 | __% | __ min | same | release engineer |
| 3 | __% | __ min | same | release engineer |
| 4 | 100% | until T+24h review | same | release engineer |

Rules for the ramp:

- Advance only by the steps in this table. If a step is skipped, the launch lead records why.
- The flag changes are logged with time (UTC), step and who made the change.
- Between steps, the monitoring owner posts the current values of every threshold in the launch channel, even when nothing is wrong.
- Never ramp during the last __ hours of the launch window, so a breach is caught while people are online.

## Monitoring checks and thresholds

The monitoring owner checks every row at each ramp step and every __ minutes while a step holds. "Breach" means the value crosses the threshold for the sustained period, measured against the control (the old path) where there is one.

| Signal | Dashboard / query | Threshold | Sustained for | On breach |
|--------|-------------------|-----------|---------------|-----------|
| Error rate on the launch path | | > __% (control + __ points) | __ min | rollback |
| p95 latency | | > __ ms | __ min | rollback |
| Availability of dependencies the launch adds | | < __% | __ min | rollback |
| Core business metric for the surface (for example checkout completion) | | < control − __% | __ min | pause, lead decides |
| Support tickets tagged to the launch | | > __ per hour | 1 h | pause, lead decides |
| Cost or usage of a metered dependency | | > __ per hour | 1 h | pause, lead decides |
| Data correctness check (for example a reconciliation job) | | any failure | immediate | rollback |

For AI features add the automatic rollback triggers from [`ai-launch-readiness.md`](ai-launch-readiness.md) (hard-failure rate, quality against baseline, latency) as rows here, with the same numbers.

**Pause** means the ramp stops at the current step and does not advance; it does not roll back by itself. The launch lead decides within __ minutes to resume, hold or roll back, and records it in the log. A pause with no decision in that time becomes a rollback.

## Rollback procedure

Anyone in the roles table may call for a rollback. The on-call engineer or release engineer executes it. Nobody waits for a meeting when a "rollback" row above is breached.

1. Post "ROLLBACK STARTED, <signal>, <time UTC>" in the launch channel.
2. Set the flag to 0% (or to the previous step if the launch lead explicitly asks for a partial rollback). Expected time to old path: __ minutes, from the drill.
3. Confirm the old path is serving: the launch-path error rate and latency return to control values within __ minutes.
4. If the flag does not resolve it, redeploy build `__` (the previous release), owner: __. Expected time: __ minutes.
5. Check for side effects that a flag does not undo: queued jobs, cached responses, data written in the new format. Each has an owner here: __.
6. Post "ROLLBACK COMPLETE, <time UTC>" with the values that confirm it.
7. Open an incident if customers were affected; the postmortem uses [`postmortem.md`](postmortem.md).

The launch does not resume on the same day after a rollback. It returns to the go / no-go step with the cause fixed and the drill repeated.

## Comms triggers

| Trigger | Audience | Channel | Owner | Message |
|---------|----------|---------|-------|---------|
| Go decision | launch channel, stakeholders | chat, email | launch lead | launch is on, window, where to watch |
| Ramp step reached | launch channel | chat | release engineer | step, time, current threshold values |
| Pause | launch channel, support | chat | launch lead | what breached, decision deadline |
| Rollback started | launch channel, support, stakeholders | chat | comms owner | what customers may have seen, old path restored by __ |
| Customer-visible impact lasting more than __ minutes | affected customers | status page, in-product | comms owner | holding message, next update time |
| Rollback complete | same audiences as "started" | same channels | comms owner | resolved, follow-up by __ |
| 100% reached and T+24h review passed | all customers (if announced), internal | changelog, email | comms owner | announcement |

Use [`customer-impact-onepager.md`](customer-impact-onepager.md) if customer-visible impact lasts long enough to need a cadence, and [`stakeholder-comms.md`](stakeholder-comms.md) for the exec update after a rollback. Drafts for every row exist before the go / no-go meeting; on the day only the times and values change.

## Post-launch checkpoints

| When | Check | Owner | Result |
|------|-------|-------|--------|
| T+1h | Every threshold row at the current step; any ticket tagged to the launch read by the support lead | monitoring owner, support lead | |
| T+24h | Thresholds over the full day, against control; ticket volume; cost; decision to keep at 100% or roll back | launch lead | |
| T+7d | Business metric against the pre-launch baseline; retention or adoption signal from the launch brief; close the launch channel; remove the flag, or record why it stays | launch lead | |

At T+7d, the launch is either closed, with the flag removed and the old path scheduled for deletion, or it is converted into an open issue with a named owner. A flag that stays "temporarily" is a rollback path nobody tests.

## Decision log

| Time (UTC) | Decision or event | By | Note |
|------------|-------------------|----|------|
| | go / no-go | | |
| | ramp step | | |
| | | | |

## Links

- Launch brief or [`experiment-brief.md`](experiment-brief.md):  
- [`raci-launch.md`](raci-launch.md):  
- Dashboards:  
- Flag:  
- Incident doc (if opened):  
