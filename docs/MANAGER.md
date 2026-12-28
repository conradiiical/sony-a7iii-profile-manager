# Try the offline manager

Use Node 22 or later. From the repository root run `node tools/build-manager.cjs`, then `node tools/preview.cjs`. Visit http://127.0.0.1:47831/ in Chrome. Leave the terminal open for initial loading and updates. The service worker saves the local assets. Wait for **Offline ready**. On a new build, close the old tabs after the update downloads, then reopen. Keep the same browser profile and address.

## A five-minute rehearsal

1. The first window shows **Demo mode**. Each landscape identifies a position. It does not simulate image processing. Choose M2 and select Everyday Mono. Return to Natural before the installation exercise. The PP4 Gamma and Color Mode combination illustrates how a partially supported look can block a review.
2. Choose **Advanced editor**, change PP3 Saturation for M2, then switch to **By Picture Profile**. The same cell should have focus. Use Undo to revert it. The bank you inspect and the active PP are independent.
3. Save a set. Choose one profile and try **Create A/S pair** with two different positions. Compare the preview, then cancel or apply. Undo covers the whole pair.
4. Select **Connect demo**, scan the synthetic files and compare each memory with its draft. The linked position uses its own template. Read the manual checks. A successful readback verifies only the proposed file. To see the blocked state, choose a simulated missing, damaged or inaccessible M4. Rescan to leave the diagnostic.
5. Review M1, M2 and M4. Choose the simulated interruption before M2 readback. Inspect omissions and the snapshot reference, confirm the simulated destination, then run. Expect M1 verified, M2 uncertain and M4 pending. M3 is unselected.
6. Reopen offline. Choose **Review recovery**. The fresh reading should match the plan on M1 and M2. Review the remaining M4 separately or restore the same-slot originals. There is no automatic retry.
7. Export a complete workspace under **Backups**. Choose **Demo mode** in the header to switch to an empty personal workspace. It uses another local database. Both workspaces have simulated readers only. Imports default to merge. Choose the incoming positions explicitly. Replacement keeps previous memory snapshots and a separate local safety copy.

## Scope and limitations

- Keep exports on your computer. Browser storage can be cleared or evicted. The archive is unencrypted JSON with integrity checks. It can contain notes and full simulated memory contents. Do not post it.
- Only a synthetic adapter ships. The candidate handle harness is for isolated tests. Physical writes require separate review of browser behavior, off-device storage, concurrent writers, exact file permissions, removable media and actual camera recall. No USB controls, photographs, flash presets, sign-in, telemetry or hosted application are included.
- Stored, inferred and observed settings are distinct. Read the [format notes](FORMAT.md). Some controls remain manual, including shutter recall, Continuous Mid, face priority and Standard ISO AUTO Min. SS. Exposure, lens limits and real-world color require on-camera verification.
- Banks use provisional shared labels. Each scenario holds its own values. The starter library contains original untested studies and research references. Shared white balance cannot guarantee a published recipe’s appearance. See Help for comparison guidance.
- A profile revision stores the complete draft. The two grid orientations, selective copy and variations modify local data. Revisions and sets keep their references until explicitly updated. Undo covers local editing actions. It never replays an installation.
- Network traffic is limited to the preview assets and service worker update checks. The viewer and private archives are outside the served directory. A clean checkout needs no original camera data.

## Tests

Use `npm test` for the Node checks. With Playwright resolvable by Node and desktop Chrome installed, run `npm run test:chrome`. Browser tests use separate temporary profiles or isolated contexts on loopback. They never need a reader.
