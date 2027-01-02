# Launch coordination

Templates for when a launch stops being “a release ticket” and becomes a **cross-functional coordination problem**: experiments, customer promises, postmortems, and who owns what when the pager fires.

Everything here is **generic** (no customer names). Copy into your internal wiki or adapt for GitHub issues.

**Fill them in your browser:** [launch-coordination.netlify.app](https://launch-coordination.netlify.app/) (suggested address; see [Website](#website)). Pick a template, answer its fields, and copy clean Markdown. Drafts stay in your browser.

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

## Worked examples

Filled-in templates for **fictional** products, to show the level of detail each section expects.

| Path | Shows |
|------|-------|
| [`examples/ai-launch-readiness-example.md`](examples/ai-launch-readiness-example.md) | AI launch readiness for an invented refund assistant: tool rules, eval results against a baseline, and a decision to ship in one language while holding others. |
| [`examples/postmortem-example.md`](examples/postmortem-example.md) | Postmortem for an invented pricing incident: a UTC timeline with sources, a fail-open root cause with contributing factors, and action items with owners and dates. |

---

## Website

The template studio in [`site/`](site) generates a form from each template's headings, labelled lines, checklists, empty bullets and tables, shows a live preview, and exports Markdown. Leaving a field blank keeps the template's wording, so an untouched export is the template itself. Answers are saved per template in the browser's local storage; nothing is sent anywhere.

Its only build step parses `templates/*.md` into `site/templates.json`, so the site always matches the templates here. With Node 20 or later:

```sh
npm run site:build                # writes site/templates.json
python3 -m http.server -d site 8000
npm test                          # parser, export round trip and drafts
```

Netlify builds and deploys it using [`netlify.toml`](netlify.toml) (build command `node scripts/build-templates.mjs`, publish directory `site`). There are no dependencies to install. The address above is the suggested Netlify site name and may differ if that name is taken.

### Writing a template the studio understands

- `**Label:**` lines become fields; `**Label:** a | b | c` becomes a choice.
- `` `<placeholder>` `` and `__` inside a sentence become blanks in that sentence.
- `- [ ]` lines become checkboxes with a note.
- Runs of empty bullets (`- ` or `1. `) become a list answer.
- Empty table cells become inputs; a table with an all-empty row lets people add rows.
- A question on its own line becomes a prompt the answer replaces.
- List every template in the table above; a test checks it.

---

## License

MIT.
