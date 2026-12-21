# Instagram auto-posting

Reels are posted by GitHub Actions through the official Instagram API ("Instagram API with
Instagram Login"), not by a browser. The nightly runs prepare posts; nothing goes out before the
owner merges them into `main`.

```
nightly run ──> marketing/social/queue/<date>-<name>.json + public/social/<video>.mp4   (branch nightly)
owner merges "Nightly work" into main  ──>  Vercel serves the video at https://hyveup.de/social/<video>.mp4
"Instagram posts" workflow (7× a day)  ──>  posts the Reel once publishAt has passed
```

Account: **@hyveup.muc** (Creator). The cloud workspace of the runs can't reach Instagram; only
GitHub Actions can.

## Setup (owner, once, about 20 minutes)

1. **Meta app.** On <https://developers.facebook.com/apps> → *Create app*, use case
   *Manage messaging & content on Instagram* (the Instagram API with Instagram Login), name it
   "hyve up posting". It can stay in development mode: it only posts to your own account, so no
   App Review is needed.
2. **Token.** In the app: *Instagram* → *API setup with Instagram login* → *Generate access tokens*
   → *Add account* and log in as @hyveup.muc. If Instagram asks, accept the tester invite (Instagram
   → Settings → *Website permissions* → *Apps and websites* → *Tester invites*). Allow at least
   `instagram_business_basic` and `instagram_business_content_publish`, then copy the token (it is a
   long-lived token, valid 60 days).
3. **GitHub secret.** Repo → *Settings* → *Secrets and variables* → *Actions* → *New repository
   secret*: `INSTAGRAM_ACCESS_TOKEN` = the token. Never paste the token into a chat, a file or an
   e-mail.
4. **User ID.** *Actions* → *Instagram token* → *Run workflow*. The run prints
   "Token works for @hyveup.muc (…, user id 1784…)". Save that number as a second secret,
   `INSTAGRAM_USER_ID`.
5. **Test.** *Actions* → *Instagram posts* → *Run workflow* with "Only show what would be posted"
   ticked. The summary lists the queue and what would be posted; nothing is published. To check
   that Instagram accepts the videos, use the upload test below.
6. **Optional, so the token never runs out:** a fine-grained GitHub token
   (<https://github.com/settings/personal-access-tokens>, only this repository, permission
   *Secrets: Read and write*), saved as the secret `GH_SECRETS_TOKEN`. Then "Instagram token"
   renews the Instagram token every Monday. Without it, make a new Instagram token every ~55 days;
   a failed "Instagram token" or "Instagram posts" run (GitHub e-mails you) is the reminder.

## Queue format

One file per post: `marketing/social/queue/<YYYY-MM-DD>-<name>.json`.

```json
{
  "caption": "Text with emojis and #hashtags (max 2200 characters, 30 hashtags, 20 @mentions)",
  "video": "promo-A.mp4",
  "cover": "promo-A-cover.jpg",
  "publishAt": "2026-11-05T18:00:00+01:00",
  "shareToFeed": true,
  "hold": "Why it must not go out yet (delete the field to allow posting)",
  "note": "Anything for people reading the queue; never posted"
}
```

- `video` and `cover` are file names in `public/social/` (MP4, H.264, 9:16; cover JPEG). They become public on hyveup.de once merged, so put nothing private there.
- `publishAt` needs the offset: `+01:00` in winter (CET, from 25 Oct), `+02:00` in summer.
- The post goes out at the first workflow run after `publishAt`. GitHub starts scheduled runs
  hours late and drops most of them (seen 23–29 Oct: 2–3 runs a day, mostly around 13:10–14:15 and
  20:00–20:30 UTC), so the workflow has 14 `cron` lines for more chances; with them, 30 Oct – 3 Nov
  saw 3–5 runs a day, the evening ones at about 17:00–23:00 UTC. **Expect a Thursday
  18:00 Reel between about 18:00 and 21:45 in München** (Promo A: 21:16). If the evening run is
  dropped, it goes out the next afternoon (about 14:00–15:30).
- **December 2026: the delay grew to 12-20 hours.** From 9 to 15 Dec every run started between
  23:20 and 08:05 München time, so Roundup #6 (Thu 10 Dec) was never posted and nobody was told.
  Since 16 Dec the `cron` lines cover the whole day, and a missed Reel shows up as a "Missed: <id>"
  warning in the run's annotations for a week. That raises the odds, it doesn't guarantee a slot.
  **Sure way (owner, 1 minute):** *Actions* → *Instagram posts* → *Run workflow* with "Only show what
  would be posted" **unticked**, after `publishAt` and before 23:00. It posts the one Reel that is due.
- **Quiet hours:** a run between 23:00 and 10:00 München time posts nothing; the Reel waits for
  the next daytime run (`QUIET_HOURS` in `scripts/social/instagram.mjs`). So keep `publishAt`
  between 10:00 and about 19:00; a later slot will mostly land the next afternoon.
- At most one Reel per run. A post more than **48 h** late is skipped (a Thursday roundup must not
  appear on Sunday); give it a new date to post it.
- A Reel counts as posted when a post with the same caption is among the account's last 50 posts,
  so the queue file can stay. Captions in the queue must therefore differ.
- `npm run test:social` (also in CI) checks every queue file.

## Upload test (posts nothing)

*Actions* → *Instagram posts* → *Run workflow* with **"Test the upload instead"** ticked. Instagram
fetches and processes every queued video that isn't posted yet (held ones too), and the upload is
never published (it expires after 24 hours). A red run means Instagram can't take a file; the
summary says which one and why. Only videos that are on `main` can be tested, because Instagram
fetches them from hyveup.de. Meta's file rules for Reels: MP4 or MOV with the moov atom at the
front and no edit lists, H.264 or HEVC, 23–60 fps, AAC audio if there is a sound track, 3 s to
15 min, at most 300 MB.

A session can start it with
`gh api -X POST repos/AsylDevs/hyveup/actions/workflows/instagram-post.yml/dispatches -f ref=main -f 'inputs[test_upload]=true'`
(`ref=nightly` tests with the script on `nightly`, but still only the videos on hyveup.de).

## Reading the results from a run

The cloud workspace can't open job logs (they live on blob.core.windows.net), but it can read job
steps and annotations, and the script writes its results as annotations:

- Runs: `gh api "repos/AsylDevs/hyveup/actions/workflows/instagram-post.yml/runs?per_page=10"`, then
  `gh api repos/AsylDevs/hyveup/actions/runs/<run id>/jobs` for the job id and its steps.
- Results: `gh api repos/AsylDevs/hyveup/check-runs/<job id>/annotations` shows "Posted: <id>" with
  the Reel's link, "Upload test OK/FAILED: <id>", "Not posted: <id>" (video not live yet) or an
  "Instagram" error with Meta's message.
- Is Instagram connected? In the newest "Instagram token" run, the step "Check the token" is
  `success` when it is (it is `skipped` without the secret and `failure` with a bad token). Check
  this before telling the owner to connect it.

- How the posts did: the workflow "Instagram stats" (Tue and Sat morning, or by hand) writes one
  "Stats" annotation per Reel of the last 60 days (likes, comments; views, reach, saves and shares
  only if the token has `instagram_business_manage_insights`, otherwise a warning "Insights not
  allowed"). Results go into `marketing/social/experiments.md`.

## What the API can't do

- **No Instagram music.** The trending sound can only be added in the app, so API Reels go out with
  the video's own audio (the promo videos have none). For a post that needs a sound, post it by hand
  in the app instead and leave it out of the queue.
- No "Bezahlte Partnerschaft" label, no Trial Reels, no collaborators; for partner deals start the
  caption with `Werbung |` (see the rules in `marketing/content/plan.md`).
- TikTok is not connected (its posting API needs an app review); post there by hand.

## Rules for the runs

- They may add, change and delete queue files and videos on `nightly`; the rules in
  `marketing/content/plan.md` ("Rules that keep the account safe") apply to every caption and video.
- A post that needs something from the owner first (photo licences, a partner's OK) gets a `hold`
  that says what, and the item goes under "Needs the owner" in `docs/ROADMAP.md`.
- They never remove a `hold` the owner hasn't cleared, and never touch the GitHub secrets. The one
  exception is a hold a run set for its own re-check (it says so, e.g. "Set by the growth run …");
  the run named in it removes it once the check is done.
- Thursday roundups are rendered by `marketing/video/roundup.py` (events in `ROUNDUPS`, text-only
  cards, no venue photos) and queued with such a hold until the Wednesday re-check.
