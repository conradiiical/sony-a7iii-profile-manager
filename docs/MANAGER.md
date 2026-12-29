# Use the desktop Profile Manager

Run `node tools/build-manager.cjs` and `node tools/preview.cjs` from the repository root with Node 22 or later. Open http://127.0.0.1:47831/ in desktop Chrome. This preview uses simulated memories. It cannot access a physical SD card or camera.

## Memory Manager

Each column is one memory, M1 through M4. The header stays in view as you scroll. Demo and Local have separate browser storage. Switch using the workspace button at the top. Demo has example profiles. A new Local workspace starts with four empty memories and two example Picture Profile packages.

1. Choose **New profile** under M1. The starting settings include aperture priority, f/4, JPEG and PP Off. Or select a saved profile from the dropdown. The colored dot beside each name matches its profile color.
2. Select the circle beside M1 to give the profile a color. The other columns show the same color whenever they load that profile. Color changes on a named profile are saved immediately. On an unnamed draft the color stays with the draft until you name it.
3. Change shooting settings directly in the column. Expand a section or use **Advanced**. A question mark explains a disabled field and takes you to its controlling setting. A conflict must be resolved before saving or simulating a write.
4. Under **Picture Profile**, choose a package and an active look, or Off. Selecting a different package keeps the same active number, exposure and white balance. Look parameters are edited separately.
5. Scroll to **Save profile**. Enter a name for a new profile. For a named profile this updates the saved settings. A second column using the previous save keeps its own settings until you choose the updated profile there. If you save an older copy, the app asks before replacing newer work.

**Saved locally** includes the current drafts. **Edited** means the column differs from the library. Use **Save profile** to make the changes available in the other dropdowns. Undo and Redo cover draft edits and replacements. They never replay a simulated installation. Profile saves retain previous revisions internally.

### What Save verifies

Before saving a shooting profile or package, the editor checks setting ranges and combinations. It encodes the mapped values in a temporary in-memory fixture, computes and checks the Sony checksums, and decodes the result. Missing values use the fixture defaults. Package checks use a synthetic M1 envelope because packages have no slot of their own. The fixture is discarded. The editor also compares SHA-256 digests of the complete intended record and the record read back from local browser storage.

A successful save confirms local integrity. A separate write review checks the actual simulated destination, applies only verified changes, recalculates checksums and verifies readback. Some settings can require manual changes or block that write. Only a camera test can establish recall.

## Picture Profiles

Each colored tab contains a complete PP1–PP10 package. Start with **Indoor Film** or **Everyday Film**. Click **+** for a new tab with factory settings. Click the circle beside Name to set the tab color. Colors save locally as you pick them and appear in the PP package dropdown in Memory Manager. Shooting profiles have their own independent colors.

Switch tabs by clicking or using the left and right arrow keys. Each tab keeps its draft, including after an offline restart. **Draft** indicates edits that are still private to the editor. Give the package and each look a name, then edit the 25 settings in each of PP1 through PP10. Select a PP number to jump to that column. **Copy parameters** transfers selected values or an entire bank. Resetting a bank preserves its name.

Choose **Save** and return to Memory Manager. Select the saved package in each memory that should use it. Existing assignments keep their own copy until you choose the new save. This lets two memories use different versions of the same look. Color Mode and Gamma appear under each name in the editor. Example looks remain untested on a camera.

## Rehearse a single slot

The arrow points out of the SD card for Read and into it for Write. Both actions use simulated files. The number on each button identifies the memory.

If the column has unsaved edits, choose **Save and read** or **Save and write** to save the local profile first. For an unnamed draft, supply a name. Alternatively, read without saving to replace the draft, or write without saving to keep working on it. Cancel leaves both untouched. The separate write review still requires confirmation. Cancelling the review keeps any prior local save.

- **Loaded** means the column still matches a read from that slot. **Current** means every modeled value agrees with the verified simulated memory. **Review** opens the differences when a write retained some values. Editing a setting restores the action buttons. Color and name changes leave those settings intact. Transfer indicators are local to the simulated files and cannot be imported as evidence.
- **Read M1** loads the simulated file into M1. The app asks before replacing unsaved profile edits. A unique match against the latest available saved profiles restores the name and color. Every modeled value must agree, including inactive banks and unknown values. Unmapped bytes, names and colors are outside the comparison. If no profile or multiple profiles match, use **Save profile** to name the draft.
- **Write M1** checks all four simulated files and reviews only M1. Review the included bank, retained banks, manual steps and untouched slots. A pending change gets a verified backup of all four positions before confirmation. Cancelling retains the backup. A blocked or unchanged review cannot write.
- The library holds all ten banks. The simulation applies verified changes for the active bank and supported shooting settings. A successful readback can still require manual adjustments, including shutter speed. For that reason a later read may differ from the saved profile. Technical report shows the [mapping evidence](FORMAT.md), byte changes and hashes.
- **Backups** keeps simulation history, export, import, recovery and same-slot restore. An interrupted simulation separates recorded progress from fresh observations. No automatic retry runs.

## Offline and existing workspaces

Wait for **Offline ready** before going offline. After starting an updated local server, reload once, wait for **Saved locally**, close all manager tabs and installed windows, then reopen in the same browser at the same address. Check the build in the sidebar or Help. Keep site data intact.

Use **Export workspace** under Backups before clearing browser data or changing computers. Exported JSON is unencrypted. Keep it private and away from camera media. Version 5 includes package colors and drafts for all tabs, as well as shooting profile colors and unnamed column drafts. Versions 1–4 remain readable. Imports default to merge. Select incoming assignments explicitly. Replacement keeps prior snapshots and a workspace safety copy.

Existing sets, comparisons, profile revisions and extended tools are retained behind the simplified interface. There is no user-facing switch. A profile’s display color belongs to the local library and exports. It does not affect the image or simulated file.

## Tests

Run `npm test` for the Node suites. With Playwright resolvable by Node and desktop Chrome installed, run `npm run test:chrome`. That command builds the default app and tests the viewer, offline behavior, resilience and the new column workflow. It then runs `npm run test:retained` against a separate in-memory preview of the hidden workflows. The second preview leaves the six default assets intact. No private camera data is needed.
