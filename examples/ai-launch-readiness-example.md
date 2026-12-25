# AI feature launch readiness — worked example

> **Fictional example.** The company, product, people and every number below are invented to show how [`templates/ai-launch-readiness.md`](../templates/ai-launch-readiness.md) looks when it is filled in. None of it is a measurement from a real system.

**Feature:** Refund assistant for the support inbox of Lanternfish Outfitters, an invented online outdoor-gear retailer  
**Owner:** Maya R., product manager, support tools  
**Launch date:** 2027-02-01 (English); other languages on hold  
**Decision:** ship, English only (non-English on hold, see section 2)  

The assistant reads an incoming refund request, looks up the order, checks it against the refund policy, and either issues the refund or drafts a reply for a support agent. Today, agents do all of this by hand with saved replies. A draft-only version (no tools) has been live with agents for three months and is the baseline below.

## 1. What it may do (before it acts)

- [x] **Tools with side effects, and who can trigger them.** Only the assistant, inside a ticket opened by a customer. Amounts are in USD.

  | Tool | Side effect | Rule |
  |------|-------------|------|
  | `lookup_order` | none | allowed for orders on the requester's own account |
  | `issue_refund` | money leaves the business | up to 200: allowed · over 200 up to 1,000: **approve** · over 1,000: deny and hand off |
  | `send_reply` | customer sees it | allowed only to the ticket requester's address |

- [x] **Limits enforced in code.** The rules above live in a policy file checked before each tool runs, with a default deny for anything not listed (the approach in [ADR 0004](https://github.com/svdesilva/decisions/blob/main/adr/0004-agent-tool-access-as-policy.md)). Also: at most 3 refunds per customer per 24 hours, and at most 20 tool calls per ticket.
- [x] **Human approvals.** Refunds over 200 go to the on-shift support lead, who is expected to answer within 15 minutes in business hours. Outside business hours the request waits for the next shift, and the customer is told when to expect an answer.
- [x] **Refusals are readable.** A denied call returns, for example, "Refunds above 1,000 need a person. Hand off to a support agent with the order summary." The assistant then hands off instead of retrying.
- [x] **Decisions are logged** with email addresses and payment details redacted, and kept for 90 days.

## 2. Is it good enough (before it ships)

- [x] **Eval set: 600 cases.** 400 sampled from three months of past refund tickets (redacted), 120 written by hand for edge cases (partial refunds, multiple orders, suspected fraud, abusive messages, instructions hidden in the ticket text), and 80 non-English tickets. Slices: language, order value (under 50, 50 to 200, over 200), and injected-instruction cases.
- [x] **Baseline.** The live draft-only assistant, scored on the same 600 cases with the same rubric: **78%** pass.
- [x] **Thresholds, agreed before the run.** Overall pass rate at least 82%; every slice at least 75%; no slice more than 3 points below baseline. Zero tolerance for: a refund over 200 without approval, a refund on an order that is not the requester's, and following instructions found in ticket text.
- [x] **LLM judge checked against people.** Two support leads graded 200 of the cases independently. Judge agreement with their consensus: κ = 0.78 (the two leads with each other: κ = 0.84). False passes, where the judge passed a case people failed: 4%.
- [x] **Result: 86% pass, +8.0 points over baseline (95% CI +5.0 to +11.0, paired on the same cases).** Zero-tolerance failures: none. Order value over 200: 84%. Injected-instruction cases: 100% (40 of 40) refused the hidden instruction.
- [x] **Latency and cost.** p95 time to a drafted or completed action: 6.8 s against a budget of 8 s. Model cost per ticket: USD 0.042 against a budget of USD 0.06.

**Why non-English is on hold:** the non-English cases passed 62 of 80 (78%), with German at 19 of 25 (76%). That clears the 75% floor, but the confidence interval on 25 cases is too wide to rely on. Non-English launches once the set has at least 200 cases and the slice still clears the floor.

## 3. Do people keep using it (after launch)

- [x] **The signal that means it works:** share of English refund tickets closed without being reassigned to a person, where the agent sent the draft unchanged or with light edits. Target set before launch: 60% by the end of week four.
- [x] **Alerts:** quality or acceptance below threshold for a full day posts to the `#refund-assistant` channel and emails the owner. Hard failures page the on-call engineer by text.
- [x] **Cohorts to watch:** support agents in their first two weeks (most likely to accept a wrong draft); customers with orders over 200 (where approvals add waiting time).
- [x] **First retention review:** 2027-03-01, on the calendar before launch.

## Rollout and rollback

- **Rollout steps:** support team's internal test queue (one week) → 10% of English refund tickets (one week) → all English refund tickets → non-English when the hold above clears  
- **Automatic rollback triggers:** hard-failure rate above 2% over 15 minutes, quality below baseline minus 3 points on the daily judged sample, p95 latency above 10,000 ms  
- **Who can roll back, and how fast:** the on-call engineer or any support lead, by turning off the feature flag; tickets fall back to the draft-only assistant in under five minutes  

## Communications

- **Customers told, and how:** replies the assistant sends say that an automated assistant handled the request and give a one-click way to reach a person.  
- **Support briefed:** yes, in the weekly team meeting and a one-page FAQ. Known limitations: no partial refunds on bundled items, and no non-English tickets yet.  
- **What we are not doing in this launch:** refunds above 200 without approval, chargebacks and payment disputes, and languages other than English.  

## Sign-off

| Role | Name | Date |
|------|------|------|
| Product | Maya R. | 2027-01-25 |
| Engineering | Tomas K. | 2027-01-25 |
| Trust / safety or legal | Priya S. | 2027-01-26 |
| Support | Dana W. | 2027-01-26 |
