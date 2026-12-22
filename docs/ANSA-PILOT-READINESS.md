# REMEMBER LIVE — Ericeira pilot readiness

Audit: 2026-12-22 UTC. Base commit: `62d068633454574f21bf374b960237d71ec12a4c` (branch `codex/remember-live`). No changes to the pilot application or event assets. This branch adds an isolated test and evidence only.

## Verified in isolated environment

- `npm ci --no-audit --no-fund --ignore-scripts`: 32 packages installed from lockfile (local writable npm cache used).
- `npm test`: 6 passed, 0 failed. Catalogue/search, simulated audio recognition, request deduplication, private suggestions, candidate round and aggregate decade scoring.
- `python3 tests/ansa-pilot-http-test.py`: passed all six grouped checks against local Node server with random temporary event IDs, PIN and data directory: staff auth and two events; generated QR URL equality and routes; missing event/unauthorized staff operation/cross-origin rejection; SSE notification, repeated requests, votes and cross-event isolation; scene/layout state; restart persistence, manual now playing, close and a second event remaining open.
- No test used production data, public hosting, real DJ equipment or paid infrastructure.

The full browser suite `event-test.py` was attempted. It could not start because the installed Chromium wrapper points to a missing executable in the isolated container. Therefore browser E2E and render fidelity are **not verified** here. Source files were fetched from the exact base SHA; original binary media was not materialized in this environment. No claim is made about original artwork fidelity, mobile browser UX, physical equipment, real load or deployment readiness.

## Run on a full checkout

From the repository root with Node/npm and Python 3 (the HTTP smoke test uses only Python stdlib):

```sh
npm ci --no-audit --no-fund --ignore-scripts
npm test
python3 tests/ansa-pilot-http-test.py
# With Python Playwright and a working browser already installed:
CHROME=/path/to/chrome python3 event-test.py
```

The HTTP smoke test binds loopback and uses a temporary fixture; it does not change the production event. Run browser suite on a complete checkout including original media. These tests are complementary, not substitutes for rehearsal on equipment.

## Remaining go/no-go gates

1. Select the stable **HTTPS** public endpoint and persistent single-instance Node storage; verify public URL/QR and staff auth with a unique secret. Never expose a development port publicly. No paid upgrade without approval.
2. On two distinct physical networks, scan the final QR with mobile data, submit/vote, confirm same requested song at the booth and TV. Verify initial state, reconnect after Wi-Fi loss, no cross-event data leakage, and persistence after controlled restart.
3. Test the actual iPad/phone viewport and 16:9 venue output, including preview vs program, QR legibility, all original media and the manual now-playing fallback. Real equipment detection remains unverified until rehearsed.
4. Determine expected attendance, simultaneous guest/device target and practical resource budget; run a bounded load test against staging, verify response latency, SSE recovery, and write durability. Check operator SOP and backup/restore with a synthetic copy.
5. Rehearse the full night flow, including request closure, manual fallback, countdown and ending. Freeze known-good commit/config; preserve the real event art; keep an offline fallback screen and operator contacts. Do not mark the pilot live-ready until all blocking gates pass.

**Status: HTTP and unit checks pass on the isolated revision; browser, hosting, load and venue hardware gates outstanding.**
