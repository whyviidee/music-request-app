# P0: signed sessions and event-scoped operator access
Public hosting now requires SESSION_SECRET, independent of DJ_PIN. Generate a fresh high-entropy secret locally:
```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```
Keep the value in your hosting secret manager, never in Git, a frontend VITE_ variable, a screenshot or a public chat. Reuse the same secret across controlled restarts of the same event installation. Rotating it revokes all signed guest/staff credentials and issued DJ codes. A local no-PIN rehearsal uses an ephemeral secret by default; configure SESSION_SECRET if session continuity across restarts is needed. A PIN-only loopback rehearsal derives a local-only signing key; never expose it.
## Roles
- Admin: login with installation DJ_PIN; can create, list, operate, issue DJ codes and finish events.
- DJ operator: admin opens Festas and clicks Código DJ on one event. Pass the code privately to the assigned DJ; they enter it at the matching /dj/CODE. A code is signed, scoped to only that room and expires after 24 hours. An operator session expires within 12 hours and never after its parent code. Operators cannot create/list events, issue codes or finish events.
- Guest: server-signed anonymous device identity (24-hour expiry). Cookie forgery or token tampering creates a new device identity rather than accessing someone else's requests; a publicly viewed screen always has guest privileges even in an authenticated browser.
Admin credentials still govern the installation, not an actual tenant-bound account. Codes remain reusable within their expiry and do not support per-code revocation; rotating SESSION_SECRET invalidates all. Clearing cookies can still create a new anonymous device, so the rate/participation rules are not proof of physical attendance or one-person-one-vote. Future account-based tenancy, revocation/audit and bot prevention remain P0/P2 work. Proxy trust/rate-limit capacity must be tested at staging.
## Migration
Prior unsigned rmuser / PIN-signed rmteam cookies are intentionally not accepted. Existing stored votes/history are not removed, but a returning guest cannot reclaim the previous unsigned identity or suggestions; staff must sign in again. Roll this out in a fresh staging event or planned maintenance before opening the pilot, never silently mid-event. Keep old checkpoint/data backup for rollback.
## Validation
`npm test`: signed guest, tampering, scope, expiry, instance separation, public-role suppression. `npm run test:http`: two HTTP suites, including cross-room denial, admin-only issuing/finishing, operator room actions, guest identity forgery and private suggestion isolation. In cloud, the missing qrcode package was substituted by a temporary loader throwing on QR calls (not committed); the tested routes use real Node HTTP and real storage. QR and browser UI require full install and actual browser tests.
