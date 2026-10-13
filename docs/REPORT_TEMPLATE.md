# Report e-mail to the owner

Every run that reports (see "Report to the owner" in `docs/STRATEGY.md`) sends exactly one e-mail in
**English** to asylbekbug@gmail.com with the Gmail connector: `htmlBody` with the layout below, and
`body` with the same content as plain text (no Markdown). App copy quoted in the e-mail may stay
German; everything else is English.

## Subject

- Normal: `[hyve up] Sun 11 Oct · <headline in 3–7 words>`
- Something needs the owner: `[hyve up] ACTION NEEDED · <what, in 3–7 words>`

## Rules

- Write for a non-developer founder: outcomes, not file names. "People can now sign up with a real
  account" instead of "added src/api/supabase.ts". One line per bullet, at most ~12 words where possible.
- Order is fixed. Leave a section out when it would be empty, except "Done tonight" and "Next".
- **Needs you** items are numbered, most urgent first, each with: what to do, why it matters, how
  long it takes, by when, and a link to step-by-step instructions (a file on GitHub or a page).
  Every Blockers row marked `Waiting on you` also appears here as an item, so nothing the owner has
  to do is only in the table (owner request 2026-10-13). When the owner already sent part of what
  an item needs, say what is still missing (e.g. "Impressum: only the phone number is missing").
- **Blockers** shows the 2–4 things currently blocking the next phase, with a status:
  `Waiting on you`, `In progress`, or `Done`. Keep it identical night to night unless something changed,
  so the owner can see movement.
- Links: GitHub links to files on the `nightly` branch
  (`https://github.com/AsylDevs/hyveup/blob/nightly/<path>`), the preview, the PR.
- Keep the whole e-mail readable in under a minute on a phone (about 25 short lines).

## Layout (htmlBody)

```html
<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:15px;line-height:1.5;color:#1d1d1f;max-width:600px">
  <p style="font-size:17px;margin:0 0 16px"><b>TL;DR:</b> one sentence with the most important news.</p>

  <!-- Only when something needs the owner -->
  <h3 style="color:#b00020;margin:20px 0 6px">Needs you</h3>
  <ol style="margin:0;padding-left:20px">
    <li><b>Create the Supabase project</b> (15 min, by Wed). Why: real accounts can't start without it.
      <a href="https://github.com/AsylDevs/hyveup/blob/nightly/docs/SUPABASE_SETUP.md">Step by step</a></li>
  </ol>

  <h3 style="color:#620CF6;margin:20px 0 6px">Done tonight</h3>
  <ul style="margin:0;padding-left:20px">
    <li><b>Product:</b> …</li>
    <li><b>Growth:</b> …</li>
  </ul>

  <h3 style="color:#620CF6;margin:20px 0 6px">Try it</h3>
  <ul style="margin:0;padding-left:20px">
    <li><a href="https://hyve-up-git-nightly-asylbekbug-gmailcoms-projects.vercel.app">Preview</a>: what to open and what to look for</li>
    <li>Drafts to review: links</li>
  </ul>

  <h3 style="color:#620CF6;margin:20px 0 6px">Blockers</h3>
  <table style="border-collapse:collapse;font-size:14px">
    <tr><td style="padding:2px 12px 2px 0">Supabase project</td><td style="color:#b00020">Waiting on you</td></tr>
    <tr><td style="padding:2px 12px 2px 0">Impressum details</td><td style="color:#b00020">Waiting on you</td></tr>
  </table>

  <h3 style="color:#620CF6;margin:20px 0 6px">Progress</h3>
  <p style="margin:0">Phase 0 "Make it real": 7 of 20 roadmap items done. Next milestone: …</p>

  <h3 style="color:#620CF6;margin:20px 0 6px">Next</h3>
  <ul style="margin:0;padding-left:20px">
    <li><b>Tonight 01:57 (product):</b> …</li>
    <li><b>Tonight 04:17 (growth):</b> …</li>
  </ul>

  <p style="font-size:13px;color:#6e6e73;margin-top:24px">
    <a href="https://github.com/AsylDevs/hyveup/blob/nightly/docs/NIGHTLY_LOG.md">Full log</a> ·
    <a href="https://github.com/AsylDevs/hyveup/blob/nightly/docs/ROADMAP.md">Roadmap</a> ·
    <a href="https://github.com/AsylDevs/hyveup/pull/NUMBER">Pull request</a>
    <!-- NUMBER = the open "Nightly work" PR (`gh api repos/AsylDevs/hyveup/pulls`); #1 is an old, merged one. -->

  </p>
</div>
```

Count "Progress" from `docs/ROADMAP.md` (ticked vs. all items in the sections that belong to the
current phase in `docs/STRATEGY.md`), so the number is comparable night to night.
