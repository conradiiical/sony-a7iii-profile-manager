# Try the offline manager

Use Node 22 or later. From the repository root run `node tools/build-manager.cjs`, then `node tools/preview.cjs`. Visit http://127.0.0.1:47831/ in Chrome. Leave the terminal open for initial loading and updates. The service worker saves the local assets. Wait for **Offline ready**. On a new build, close the old tabs after the update downloads, then reopen. Keep the same browser profile and address.

The running build appears in the sidebar and Help. **Update ready** means the next build has finished downloading. Wait for **Saved locally**, close all manager tabs and installed windows, then reopen at the same address. An older build may need a reload first. Leave site data intact.

## Start a personal set

1. **Explore examples** opens Demo. **Build my first set** switches from Demo to Local. Each workspace has its own profiles, sets, backups and simulated files in this browser. Neither workspace reads the camera.
2. Under M1 choose **Start from scenario**, select Indoor Family, choose JPEG and check the look. You can also start blank or import a single profile JSON export. Edit the details and **Save and assign to M1**. Resume a pending edit from Shooting Profiles.
3. Change a setting in M1 and open **A/S pair**. The current draft is selected when valid. Choose a saved revision to discard local changes in the source. Review both destinations, name each memory and pick the S shutter. Keep the package checked for matching looks. Review the manual step before staging. Undo reverts both assignments.
4. **Save set** with M1 and M2 selected. Loading a partial set only replaces the chosen destinations. Remap each included memory to a distinct position. A precautionary save returns you to the pending load.
5. **Save draft** keeps unfinished work. **Save ready set** requires valid settings. Open a draft for repair, follow an ISO warning to the limits, then choose **Update set** and save it ready. Ready means the set passed consistency checks. The selected files still have to pass the installation review.

The heading identifies the current set, version and modified slots, even offline. **Update set** lets you keep, replace or remove each saved position. Check the before and after summary. **Save as** creates a separate set. A repeated name offers a copy or update. Memory Sets retains the last version. Restoring it creates a new version and leaves live drafts alone until loaded. Undo also works across sessions for the last 50 editing actions.

## Compare and edit memories

Each column stays with one M position. Basic shows editable controls in each section. Click a section title to expand it across all four positions. Advanced opens all sections. The column headings stay in view as you scroll. Use search for menu terms such as **Auto ISO** or **PP6 Saturation**. Jump to a section or select its hidden difference count to reveal stored values. **Active settings** shows rows used by at least one assigned memory. **All stored settings** includes inactive banks. Focus a question mark to read the reason for a locked control. Select it to reach the controlling setting. White balance shifts follow the selected preset.

Use **Differences only** to filter the visible rows. Use the arrow beside a setting or **Copy section** to preview changes from one memory to others. Copying an individual shift targets the selected WB preset in each destination. The whole WB section includes remembered presets. Copying the Picture Profile section includes all banks, names and the active choice. A package selection alone keeps the existing bank number or Off.

In **Compare Variations**, both reference and trial start with the saved revision. The optional override checkbox brings back destination edits. Check the final differences and the additional override table before applying. Both positions share one Undo.

## Build and reuse a package

1. Open **Picture Profiles**. Choose **New package** for the factory reference, **Duplicate as copy** for a new family or an existing version to revise. Give the package and individual looks recognizable names. PP1–PP10 stay in their numbered positions.
2. Edit the 25 controls per bank. Use the numbered shortcuts to reach distant columns. **Copy parameters** can bring in individual settings or a full bank with its name from another version. A bank reset keeps its name. **Compare versions** lists changed names and values against a reference.
3. Save the package. In **Memory Manager**, select **PP package** in one column and review the replacement. Choose the **Active look** separately. Changing packages leaves exposure and white balance alone. New versions are offered for review and existing assignments stay pinned.
4. Expand **Picture Profile** to edit any of the ten banks for just one memory. Select the bank name to rename it. **Edit this package** opens that memory’s pinned version with local edits. Apply to that memory alone, save a new version, or duplicate the draft for a new family. Return to the original M column from the editor. Saving a new version leaves other assignments unchanged.
5. Saving or assigning a shooting profile includes the ten banks and active choice by default. Clear **Include PP package and active Picture Profile** to save shooting settings alone or retain each destination’s current looks on load. A shooting-only profile always keeps those looks. Empty positions start with factory values and PP Off when looks are excluded.

Use the star beside Active look to add a shortcut for the shooting profile. Unpackaged banks use starter labels only on an exact recipe match, otherwise Color Mode and Gamma identify the bank. Custom names are retained. Check any monochrome label warning against the visible settings. Settings previews the scope of a shared name change. Names are local labels. Selecting a complete package for a draft does not select all ten banks for an installation. The simulated review starts with the active bank. Choose additional banks explicitly and check the manual steps.

## A five-minute rehearsal

1. The first window shows **Demo mode**. Each landscape identifies a position. It does not simulate image processing. Choose M2 and select Everyday Mono. Return to Natural before the installation exercise. The PP4 Gamma and Color Mode combination illustrates how a partially supported look can block a review.
2. In **Picture Profile**, choose **Compare banks**, change PP3 Saturation for M2, then switch to **By Picture Profile**. The same cell should have focus. Use Undo to revert it. The bank you inspect and the active PP are independent.
3. Save a set. Choose one profile and try **Create A/S pair** with two different positions. Compare the preview, then cancel or apply. Undo covers the whole pair.
4. Select **Connect demo**, scan the synthetic files and compare each memory with its draft. The linked position uses its own template. Read the manual checks. A successful readback verifies only the proposed file. To see the blocked state, choose a simulated missing, damaged or inaccessible M4. Rescan to leave the diagnostic.
5. Review M1, M2 and M4. Choose the simulated interruption before M2 readback. Inspect omissions and the snapshot reference, confirm the simulated destination, then run. Expect M1 verified, M2 uncertain and M4 pending. M3 is unselected.
6. Reopen offline. Choose **Review recovery**. The fresh reading should match the plan on M1 and M2. Review the remaining M4 separately or restore the same-slot originals. There is no automatic retry.
7. Export a complete workspace under **Backups**. Choose **Demo mode** in the header to switch to an empty personal workspace. It uses another local database. Both workspaces have simulated readers only. Imports default to merge. Choose the incoming positions explicitly. Replacement keeps previous memory snapshots and a separate local safety copy.

## Read the simulation outcome

Look first for **Camera check needed**. For example, M3 can request 1/1250 s while the file retains 1/250 s. The checklist shows manual steps, changes supported by the mapping, included and retained banks, and untouched slots. It repeats after readback. Technical report contains the full comparison, byte changes and hashes. Readback confirms the simulated file contents only.

Backups records a verified snapshot of all four files before confirmation when a review can change files. Cancelling leaves a backup marked **no install**. History distinguishes attempted changes, verified slots, unselected slots, interruptions and restores. Recovery shows recorded progress separately from the current reading.

## Scope and limitations

- Keep exports on your computer. Browser storage can be cleared or evicted. The archive is unencrypted JSON with integrity checks. It can contain notes and full simulated memory contents. Do not post it.
- Only a synthetic adapter ships. The candidate handle harness is for isolated tests. Physical writes require separate review of browser behavior, off-device storage, concurrent writers, exact file permissions, removable media and actual camera recall. No USB controls, photographs, flash presets, sign-in, telemetry or hosted application are included.
- Stored, inferred and observed settings are distinct. Read the [format notes](FORMAT.md). Some controls remain manual, including shutter recall, Continuous Mid, face priority and Standard ISO AUTO Min. SS. Exposure, lens limits and real-world color require on-camera verification.
- Packages and slot copies carry their own labels. Older profiles can use the default names in Settings. The starter library contains original untested studies and research references. Shared white balance cannot guarantee a published recipe’s appearance. See Help for comparison guidance.
- A profile revision records whether it includes looks. Version 3 archives include package history, the current editor draft and its target, the working set and its previous version. Versions 1 and 2 remain readable. The two grid orientations, selective copy and variations modify local data. Revisions and sets keep their references until explicitly updated. Undo covers local editing actions. It never replays an installation.
- Network traffic is limited to the preview assets and service worker update checks. The viewer and private archives are outside the served directory. A clean checkout needs no original camera data.

## Tests

Use `npm test` for the Node checks. With Playwright resolvable by Node and desktop Chrome installed, run `npm run test:chrome`. Browser tests use separate temporary profiles or isolated contexts on loopback. They never need a reader.
