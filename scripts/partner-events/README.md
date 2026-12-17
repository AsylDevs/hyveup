# Partner events: from the organizers' websites into the app

For organizers who said yes in writing and have no account of their own. Replaces typing their
events in Verwaltung → Veranstalter (which still works, and is where the team changes or deletes them).

1. Read the organizer's own programme page (WebFetch; the cloud shell can't reach it) and add new dates to
   `events.json`. Facts only, in our own short words; leave `prices` out when the page names none (the
   app then says "Infos zum Preis auf der Website"). Link the event's own page in `url`. About eight
   upcoming events per organizer, public ones only.
2. `node scripts/partner-events/build.js` checks the file and lists what is new; `--write` makes the migration.
3. `npm run test:db` and `npm test`, then ship with "Nightly work". The migration only adds rows.

- `permission` says who agreed, when, and to what. No permission, no entry.
- `hold` keeps an organizer out until the reason in it is settled; delete the line to release it.
- An event that moved or was cancelled isn't updated by this: the team changes it in the app (`Event
  bearbeiten`). Runs report such changes to the owner. If an organizer withdraws, the team deletes the
  events in the app and the run puts a `hold` on the entry.
- Pictures are the app's own sample photos (`cover`); use an organizer's pictures only when allowed, in the app.
