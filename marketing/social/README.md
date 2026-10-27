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
   ticked. The summary lists the queue and what would be posted; nothing is published.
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
- The post goes out at the first workflow run after `publishAt` (runs at about 08:17, 12:17 and
  16:17–20:17 München time in winter, an hour later in summer; GitHub can start scheduled runs a
  few minutes late). So `18:00` posts at about 18:17.
- At most one Reel per run. A post more than **48 h** late is skipped (a Thursday roundup must not
  appear on Sunday); give it a new date to post it.
- A Reel counts as posted when a post with the same caption is among the account's last 50 posts,
  so the queue file can stay. Captions in the queue must therefore differ.
- `npm run test:social` (also in CI) checks every queue file.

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
