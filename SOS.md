# SOS attachments and optional Slack alerts

Apply [sos-attachments.sql](./sos-attachments.sql) once after `crew.sql`, or use the ordered Supabase migrations. No Slack calls are enabled by the migration.

## Sharing

In a mission, open **SOS**, preview **SOS snapshot · code and last error**, remove any sensitive data from the editor and opt in before sending. This captures the draft, not the last passing solution. The last failed test or execution error is cleared when you edit or rerun. A saved draft opened from **My teams** may have no error. Limits: 20,000 characters of code, 1,000 of error text. The preview and captain views display text, never execute it.

- **Personal:** The snapshot stays fixed until you close SOS. With automatic sharing, it goes only to the connected captain. Without it, confirm the recipient and attached missions when sharing the report. Switching captains does not transfer attachments. Close and reopen to attach a replacement. Closing keeps your note; share the updated report if automatic sharing is off.
- **Project:** Start a project route or use **My teams**, select the mission and check **SOS**. The learner and current project captain can see the snapshot. Sending again without opting in removes it. Closing SOS clears it; leaving the project removes the conversation. Ordinary team progress never includes code, notes or errors.

Removal affects current records after synchronization. It cannot retract copies already read, cached, backed up or retained in private profile history.

## Slack setup (optional, administrator only)

1. Inform participants and create a Slack incoming webhook for a **private staff channel** authorized to see alerts for all captains. Alerts contain scope, mission link and the visible crew card or project call sign. Missing, hidden or unsupported names appear as Pilot. Never use a public channel. Private report names, notes, code and errors are not forwarded.
2. In Supabase **Edge Functions → Secrets**, configure `SLACK_WEBHOOK_URL` (the `https://hooks.slack.com/services/...` URL), `SOS_SITE_URL` (the public HTTPS site including its project path and trailing slash) and `SOS_WEBHOOK_SECRET` (a random secret of at least 32 characters). Never put these in browser code, migrations, tracked files or logs.
3. Deploy `supabase functions deploy sos-slack --project-ref <project-ref> --no-verify-jwt`. The function checks its own shared header instead of an end-user JWT.
4. Under **Database → Webhooks**, create a single **INSERT** webhook on `public.qa_sos_alerts` targeting `https://<project-ref>.supabase.co/functions/v1/sos-slack` via POST. Set `Content-Type: application/json`, `x-sos-secret` to the same secret, and a timeout over 5 seconds. **Do not** hook reports or project notes directly. Rotate the secret in both places together.

The database creates an alert when an SOS opens or reopens, not on autosaves, replies, edits to an open request or closure. Alert metadata older than a day is pruned on subsequent report or note writes. Delivery is best effort: check webhook and function status codes for failures; delivery retries can duplicate messages. Disable the database webhook to stop forwarding. When releasing missions, update the allowlist in `supabase/functions/sos-slack/notify.mjs`. Links use `#mission=id` and respect normal unlock rules.

Run `node --test sos.test.cjs` for local checks using a stub Slack transport.
