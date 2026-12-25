# Postmortem — worked example

> **Fictional example.** The company, product, people, systems and every number below are invented to show how [`templates/postmortem.md`](../templates/postmortem.md) looks when it is filled in. The retailer is the same invented one as in [`ai-launch-readiness-example.md`](ai-launch-readiness-example.md). Nothing here describes a real incident.

**Incident title:** Clearance promotion applied store-wide for 47 minutes  
**Severity:** SEV-2 (revenue impact, no outage, no data loss; Lanternfish Outfitters internal scale)  
**Date (impact window):** 2027-03-13, 06:02 to 06:49 UTC  
**Authors:** Tomas K. (on-call engineer), Jonas F. (product manager, commerce), Dana W. (support lead)  

## Customer impact summary

- **Duration:** 47 minutes of unintended pricing; 59 minutes from first discounted order to confirmed recovery.
- **Who was affected:** every storefront checkout in the window. 312 orders were placed with an unintended 20% discount on products outside the clearance collection, about 8,400 USD below list price in total. No customer saw an error, and no order failed. 19 customers contacted support in the following 48 hours, 14 of them asking whether the "site-wide sale" would return.
- **SLA / contractual notes (if any):** none. Finance was told at 09:30 UTC the same day. The business decision was to honour every discounted order; no order was cancelled or re-charged.

## Timeline (facts)

| Time (UTC) | Event | Source (log link) |
|-------------|--------|-------------------|
| 2027-03-11 15:00 | Flag `promo-collection-picker` set to 100%. The new picker lets merchandising scope a promotion to a product collection instead of listing SKUs by hand. It had been at 10% (two merchandising users) since 03-09 with no issues reported. | flag audit log |
| 2027-03-12 17:40 | Merchandising creates promotion "Clearance 20", 20% off, scheduled to start 03-13 06:00 UTC, scoped to collection `clearance-spring`. | admin audit log |
| 2027-03-12 17:41 | Promotion saved with `scope: collection` and `collection_id: null`. `clearance-spring` was still in draft; the picker hides draft collections from the dropdown but the save path accepted the empty selection. The confirmation screen showed "Scope: collection" with no name. | admin audit log |
| 2027-03-13 06:00 | Scheduler activates the promotion. The pricing service evaluates `scope: collection` with a null id as "no filter" and applies 20% to all 4,180 live products. | pricing rule evaluation log |
| 06:02 | First order placed at the discounted price. | orders database |
| 06:17 | Average order discount on the storefront dashboard moves from 4% to 21%. No alert exists on this metric. | dashboard, read after the fact |
| 06:31 | Weekend support agent receives a chat asking whether the sale is real, checks the storefront, and posts in `#support`. | `#support` thread |
| 06:38 | Support lead declares SEV-2 and pages the on-call engineer through the incident process. | incident tool |
| 06:44 | On-call engineer finds the active promotion in admin and the null collection id in the audit log. | admin audit log |
| 06:49 | Promotion paused in admin. Prices return to list within one minute (price cache TTL is 60 seconds). Impact ends. | admin audit log, pricing cache metrics |
| 07:01 | Last order that could have been affected confirmed at list price; 312 affected orders counted by query. | orders database |
| 07:10 | Engineer confirms no other scheduled promotion has a null collection id. Flag `promo-collection-picker` turned off as a precaution. | flag audit log |
| 09:30 | Finance and merchandising lead agree to honour the discounted orders. Support given a reply for the "will the sale return" tickets. | incident doc |
| 2027-03-15 14:20 | Fix merged: the pricing service treats a null collection id as matching no products, and the picker refuses to save without a resolved collection. | pull request |
| 2027-03-16 10:00 | Flag back to 100% after the fix is verified in staging with a draft collection. | flag audit log |

## Root cause

- **Primary:** the pricing service interpreted a collection-scoped promotion with no collection id as unscoped. The missing value widened the promotion instead of disabling it. The service failed open.
- **Contributing factors:**
  - The picker filtered draft collections out of its dropdown but still allowed saving with nothing selected, and the confirmation screen did not make the empty scope obvious.
  - The flag went from 10% to 100% on a Thursday afternoon, and the first promotion created with the picker was scheduled to activate at 06:00 UTC on a Saturday, when nobody was online to see the result.
  - The 10% stage covered two users who never scoped a promotion to a draft collection, so the ramp held for two days without exercising the path that failed.
  - No alert existed on average order discount, a metric that moved 17 points within 15 minutes of activation.
  - Scheduled promotions activate with no preview of how many products they will affect, so the only check was the creator's reading of the confirmation screen.

## What went well

- The support agent treated a customer's question as a signal and escalated within seven minutes of reading it.
- The SEV process worked on a weekend: page sent at 06:38, engineer in admin by 06:44, impact over by 06:49.
- The admin audit log recorded the null collection id, which made diagnosis take six minutes instead of an hour.
- The decision to honour orders was made in three hours, by the people who own the number, with support briefed at the same time.
- The flag was turned off before anyone could create a second affected promotion.

## What went poorly

- Monitoring had the signal at 06:17 and nobody was looking at it. Detection came from a customer 14 minutes later, and the page went out 21 minutes after the metric moved.
- A change to what customers pay shipped to 100% without an alert on the money metric.
- The ramp was advanced on time spent, not on the paths exercised.
- Pausing a promotion had never been drilled. The on-call engineer found the control by reading the admin page under time pressure; it took longer than the fix itself.
- Nobody owned the scheduled activation. The promotion fired into an empty room.

## Action items

| Action | Owner | Type (prevent / detect / recover) | Due |
|--------|-------|-----------------------------------|-----|
| Pricing service: a scoped promotion with no scope value matches no products. Contract test added so the behaviour cannot regress. (Merged 03-15.) | Tomas K. | prevent | 2027-03-19 |
| Picker refuses to save without a resolved collection; draft collections appear greyed out with the reason, so the user knows why they cannot be chosen. | Lena O. | prevent | 2027-03-26 |
| Alert: average order discount above 10% for 15 minutes pages the on-call engineer and posts to `#commerce`. Threshold reviewed after one month of data. | Ravi M. | detect | 2027-03-23 |
| Scheduled promotions show "this will affect N products, M of them outside clearance" on save and in a message to the creator and `#merchandising` one hour before activation. Activation requires a named person reachable for the first hour. | Lena O. | detect | 2027-04-09 |
| Flag ramps for features that change prices, entitlements or billing: each stage advances only when the paths listed in the launch brief have been exercised, with a minimum of two business days at partial exposure and no advance after Thursday noon. Written into the launch checklist. | Jonas F. | prevent | 2027-04-02 |
| "Pause a live promotion" added to the quarterly rollback drill, timed, with the steps in the on-call handbook. | Owen T. | recover | 2027-04-30 |
| Affected orders tagged and reported to finance; honoured discount recorded as a promotion cost, not a pricing error, so quarterly reporting is consistent. | Hana L. | recover | 2027-03-17 |

## Lessons (for product / process)

- A missing value on anything that scopes money or access should narrow, never widen. "Null means all" is a default nobody chooses on purpose.
- A feature that changes what customers pay is not ready to ramp until a metric about money has an alert with a threshold, whatever the error rate says.
- Time at a ramp stage is not evidence. Two days at 10% proved nothing because the two users never took the path that failed. Advance on paths exercised, not on days elapsed.
- Scheduled activations are launches. They need the same window, the same named person online and the same first-hour check as a deploy.
- A customer asking "is this real?" is a monitoring signal. Support should keep treating it as one, and monitoring should get there first.
