# ANSA LIVE — offline event storage and recovery

Scope: the **single-instance local multi-event store** using `REMEMBER_DATA_DIR`
(default `.remember-events.local`). This does not migrate or back up the
separate legacy/root `.remember-<EVENT_ID>.local` file, Redis/Upstash, any external
database, media, or configuration/secrets. Record those separately if used.
No operations should be performed against live event data from tests.

## Persistence behavior

- Existing event JSON is validated at startup, including the filename/event code,
  revision, date and core domain state shape. Invalid or unreadable event files,
  including symlinks, fail startup; data is never replaced with an empty fixture
  and no file is automatically repaired, deleted or quarantined.
- Each save validates the new state, compares the prior in-memory state against
  the on-disk snapshot and checks the sequential revision. This detects external
  edits even at the same revision. It uses a unique, exclusive temporary file,
  file fsync, atomic publication (hard link for creation without replacement;
  rename for updates) and directory fsync on supported POSIX filesystems.
- A failed save blocks subsequent event reads and writes until an operator
  verifies the data and restarts the server. In particular, if rename succeeded
  but directory sync failed, the outcome must be treated as uncertain.
- Existing unrelated files and orphan temporary files are left untouched and
  excluded from the event-file set. Recovery requires operator inspection.
- One server process/one writer only. The prior-state guard is not a distributed
  lock. Do not mount the same directory into two running instances or restore
  while the app is running. Local filesystem atomic rename/hard-link semantics
  are assumed; network or unsupported filesystems are not certified.
- Windows directory fsync is not portable in Node and unsupported errors are
  tolerated there. File fsync is still required. Test NTFS and crash/reboot
  behavior on the intended Windows machine before relying on power-loss
  durability. POSIX permissions are best effort on Windows: apply appropriate
  ACLs on the data and backup locations. The source folder should not be writable
  to unrelated processes or users.
- The previous-state comparison re-reads the event file on each mutation and
  adds synchronous disk work. Capacity/latency on production hardware and
  the intended audience load remain unverified.

## Offline backup and verify

1. Stop the event server cleanly, confirm no writer remains and identify the
   actual data directory from the server environment. Do not perform this
   against a production event without an agreed operational window.
2. Choose a **new, non-existing** backup directory outside the data directory.
   Its parent must already exist and be accessible. Run from the repository root
   with Node:

   ```sh
   node scripts/ansa/event-storage-cli.mjs backup .remember-events.local ./ansa-backup-20261222
   node scripts/ansa/event-storage-cli.mjs verify ./ansa-backup-20261222
   ```

3. A zero exit code means each event was parsed, validated and copied byte-for-byte,
   with file name, event code, revision, byte count and SHA-256 recorded in
   `manifest.json`. Every manifest entry is verified against the files. A second
   source read detects changes during initial capture but does NOT make this an
   online consistent snapshot; the server must remain stopped. An empty source
   is rejected to avoid accidentally backing up the wrong directory.
4. Keep backups private (they include participant IDs, requests and private
   suggestions). Use a separate approved storage location/disk with appropriate
   permissions and, if available, encryption at rest. The manifest detects
   accidental corruption or mismatches, not malicious tampering of both data
   and manifest. Do not commit backups or restore folders into Git.
5. On nonzero exit, do not use that output as a known-good backup. A failed
   copy may leave a partial destination; inspect it, and retry with a different
   new directory. No source or pre-existing destination is removed.

## Offline restore rehearsal and cutover

1. Verify the backup again, then restore to a fresh directory; never merge
   backups into or replace the active data directory in place.

   ```sh
   node scripts/ansa/event-storage-cli.mjs verify ./ansa-backup-20261222
   node scripts/ansa/event-storage-cli.mjs restore ./ansa-backup-20261222 ./ansa-restore-rehearsal
   ```

2. Check the successful exit code. The restore verifies each copied file
   against the validated snapshot. Do not point the server at a partial or
   failed restore.
3. Start an isolated loopback rehearsal with a distinct EVENT_ID, DJ_PIN
   and `REMEMBER_DATA_DIR` pointing to the restored directory. Ensure no public
   URL/Redis/production configuration is inherited. Verify event code/QR,
   revision, request and vote totals, cues, layout, replay/finish behavior and
   the second event. Never use real production data in a public rehearsal.
4. A real cutover requires admission/operation paused, server stopped, a verified
   copy of the pre-cutover directory, operator approval, then changing
   `REMEMBER_DATA_DIR` to an independently verified fresh restore. Preserve the
   original directory; rollback consists of stopping the writer and selecting
   the previous known-good directory with the operator accounting for any
   post-cutover writes. QR/public endpoint configuration is external to backup.

## Tests and remaining gates

```sh
node --test test-ansa-storage.mjs
```

The dependency-free temporary-directory suite tests sequential atomic writes,
isolation, unchanged originals on rejected writes, malformed state, unexpected
external changes, failed-closed module restart, exact backup/restore with
tampering/missing-file rejection, no-overwrite and CLI exit behavior. Tests do
not establish full filesystem crash consistency, physical-disk performance,
multi-process durability, recovery-point or recovery-time targets. Rehearsal
on the target Windows storage and bounded real-world load remain P0 gates.
