# Feature deprecation plan

**Feature / API / plan entitlement:**  
**Owner (single DRI):**  
**Announcement date:**  
**End-of-life date:**  
**Status:** draft | announced | migrating | removed | paused  

Use this when you are removing something customers rely on: a feature, an API version, an integration, or a plan entitlement. Agree the dates, the replacement and the exceptions policy **before** the first announcement. Moving a date after customers have planned around it costs more trust than the deprecation itself.

## Why we are removing it

- **Reason (one or two sentences, external-safe):**  
- **Cost of keeping it (maintenance, security exposure, support load):**  
- **What replaces it, or why nothing does:**  

## Who is affected

| Segment | Accounts / users | How we know (query or dashboard link) | Contract or revenue exposure |
|---------|------------------|----------------------------------------|------------------------------|
| Used it in the last 90 days | | | |
| Contractually guaranteed access | | | |
| API or integration clients | | | |
| Internal teams and tools | | | |

- **Owner of the usage query (re-run before each milestone):**  
- **Accounts that get a named contact (largest, most dependent, contractual):**  

## Timeline

| Milestone | Date | What changes for customers | Owner |
|-----------|------|----------------------------|-------|
| Decision recorded | | nothing | |
| Announcement (T-0) | | notice in docs, changelog and admin settings | |
| New adoption blocked | | cannot be turned on by new accounts | |
| Brownouts (optional) | | short scheduled outages that surface hidden dependencies | |
| End of life | | removed, or requests return a documented error | |
| Data deletion | | stored data deleted under the retention policy | |

- **Minimum notice required by contract or policy:**  
- **Runway chosen, and why it is at least that long:**  

## Migration path

- **Replacement, and what it does not do yet (parity gaps):**  
- **Migration guide:**  
- **Tooling we provide (export, automatic migration, compatibility shim):**  
- **Effort we expect from a typical customer:**  
- **Data: what is exported, converted or deleted, and when:**  

## Communications

| When | Audience | Channel | Owner | Message |
|------|----------|---------|-------|---------|
| Before T-0 | Support, sales, account teams | internal brief + FAQ | | dates, replacement, exceptions policy |
| T-0 | All affected admins | email + in-product notice | | announcement with dates and guide |
| T-0 | API clients | changelog + `Deprecation` / `Sunset` response headers | | deprecated endpoints and end-of-life date |
| Midpoint | Accounts still using it | email | | reminder that includes their own usage |
| T-30 days | Accounts still using it | email + named-contact outreach | | final notice |
| End of life | Everyone | changelog | | removed, and where to get help |

For API deprecations, the standard `Deprecation` and `Sunset` HTTP response headers let clients detect the change in code, not only in email. A written versioning policy, such as [ADR 0003](https://github.com/svdesilva/decisions/blob/main/adr/0003-api-versioning-and-deprecation-comms.md), keeps each deprecation from being negotiated from scratch. Use [`stakeholder-comms.md`](stakeholder-comms.md) for the internal decision update.

## Exceptions and extensions

- **Who can grant an extension:**  
- **Longest extension allowed:**  
- **Criteria (for example a contractual guarantee or a blocking parity gap):**  

| Account | Reason | Extended to | Approved by |
|---------|--------|-------------|-------------|
| | | | |

## Go / no-go for removal

- [ ] Usage is below the threshold agreed at announcement: __ accounts, or __ requests per day.
- [ ] Every account above the threshold has heard from a named person, not only from email.
- [ ] Remaining accounts have an approved extension or have confirmed they accept removal.
- [ ] Support has the FAQ and a response for "it stopped working".
- [ ] Removal is behind a flag and can be reversed for __ days; code deletion comes later.
- [ ] Data deletion date confirmed with legal / privacy.

If any line is unchecked on the end-of-life date, the decision is to slip, extend named accounts, or remove anyway. Write down which, and who decided.

## After removal

- **Errors and support tickets from the removed surface, for __ weeks:**  
- **Churn or downgrades among affected accounts, against unaffected accounts:**  
- **Code, docs and billing references removed by:**  
- **Lessons for the next deprecation:**  

## Sign-off

| Role | Name | Date |
|------|------|------|
| Product | | |
| Engineering | | |
| Support | | |
| Account management | | |
| Legal / privacy | | |
