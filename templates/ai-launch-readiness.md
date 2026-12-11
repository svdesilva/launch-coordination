# AI feature launch readiness

**Feature:**  
**Owner:**  
**Launch date:**  
**Decision:** ship | hold | roll back  

Use this before an AI feature or agent change reaches customers. Every line needs an answer or an explicit "not applicable, because…". An empty line is a hold.

## 1. What it may do (before it acts)

- [ ] Every tool with side effects is listed, with who can trigger it.
- [ ] Limits are enforced in code, not only described in the prompt (amounts, recipients, rate limits, calls per session).
- [ ] Actions that need a human have a named approver and a response-time expectation.
- [ ] Refusals return a message the model and the user can understand.
- [ ] Decisions are logged, with sensitive fields redacted.

## 2. Is it good enough (before it ships)

- [ ] Eval set: size, where the cases come from, and which slices matter (languages, plans, edge cases).
- [ ] Baseline: what is live today, scored on the same cases.
- [ ] Thresholds agreed before looking at results: minimum pass rate, largest acceptable regression, zero-tolerance failures.
- [ ] If an LLM judge scores the evals, its agreement with human graders is measured (κ, false passes).
- [ ] Result: change in quality with a confidence interval, not just two averages.
- [ ] Latency and cost per task against budget.

## 3. Do people keep using it (after launch)

- [ ] The one usage signal that means it is working (for example weekly active users of the feature, or stickiness).
- [ ] Alert thresholds and who gets them, by Slack, email or text.
- [ ] Cohorts to watch: new users in their first two weeks, the largest accounts.
- [ ] Date of the first review of retention, set before launch.

## Rollout and rollback

- **Rollout steps:** internal → % of traffic or named accounts → everyone  
- **Automatic rollback triggers:** hard-failure rate above __, quality below baseline minus __, p95 latency above __ ms  
- **Who can roll back, and how fast:**  

## Communications

- **Customers told, and how:**  
- **Support briefed:** yes / no, with known limitations  
- **What we are not doing in this launch:**  

## Sign-off

| Role | Name | Date |
|------|------|------|
| Product | | |
| Engineering | | |
| Trust / safety or legal | | |
| Support | | |
