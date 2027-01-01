# Sony α7 III Profile Manager

Inspect and compare the four M1–M4 shooting memories saved by a Sony α7 III (ILCE-7M3). This project began with a practical question. Could a photographer keep a familiar RAW setup for Lightroom and recall a few finished JPEG looks for family photos?

**Available now** · [Download the offline viewer](https://github.com/conradiiical/sony-a7iii-profile-manager/raw/refs/heads/main/viewer.html) · [Memory file format](docs/FORMAT.md) · [Field map](docs/FIELDS.md) · [Development journal](JOURNAL.md)

**Start without a card** · Open Memory Manager, choose **New setup** and save your first setup with a name and color. A green **Saved** button means the column matches its saved version. Edit a setting to enable **Save** again. Choose **Download a backup** for a portable copy. [First visit and recovery](docs/MANAGER.md#first-visit-and-recovery) covers returning to the app, moving to another computer and reconnecting a paused backup.

**[Update a setup after a shoot](docs/MANAGER.md#update-a-shooting-setup)** · Read the slot you changed on the camera. For an unnamed draft, choose **Save → Update existing setup**. Pick the destination by name and color, then check the differences. Open **Version history** in a setup’s menu to bring back an earlier save.

**[Library](docs/MANAGER.md#unified-library)** · Find a saved set, expand its slots and see which version of a shooting setup each slot uses. Search for a look, check where it appears, then open it in the appropriate editor. You can do this offline without connecting a card.

**[Choose a look](docs/MANAGER.md#slot-look-picker)** · Each column has a shooting setup and a look selector. Choose a Creative Style recipe or pick a numbered look from a Picture Profile set. Use **Browse Looks** to inspect the collection.

**[Indoor stills](docs/FIELDS.md#indoor-exposure-check)** · The manager now supports f/4.5, an Auto ISO ceiling of 12800 and an ISO AUTO Min. SS threshold of 1/60 s. In A mode with Auto ISO, open **Exposure → Advanced** to check all three. The threshold guides automatic exposure. In S or M the editor now writes the shutter command. Check the recalled speed on the camera.

**[Movie and S&Q](docs/MANAGER.md#mixed-memories)** · Read, edit and save stills, Movie and S&Q memories together. With [private camera templates](docs/MANAGER.md#changing-memory-type), the personal writer can also convert an existing slot between all three types. In the first [camera trial](docs/WRITE-TESTS.md#memory-type-conversion), one example of each conversion direction passed recall. Choose the recording format and rate together, or choose S&Q playback and capture separately. The mapping targets firmware 4.04 in NTSC mode. Start with **Read** to keep settings the camera already knows. [What was tested](docs/WRITE-TESTS.md#mixed-card-writer)

**Camera adjustments** · Open **Exposure → Advanced** for exposure compensation. When a write needs manual steps, the confirmation shows each setting, its requested value and which memories use it.

**[Memory sets](docs/MANAGER.md#memory-sets)** · Save and recall M1–M4 together from the top-left corner. **New set** starts four fresh setups. The set menu lets you rename, copy, archive and restore sets. **Read all** checks all four files before replacing drafts. In the personal writer, **Write all** backs up the originals and asks once before writing just the changed slots. Chrome passed a [four-slot write and restore](docs/WRITE-TESTS.md#memory-package-trial) on a disposable SD card.

**Personal SD writer** · Run `npm run personal` on the tested Mac configuration and follow the [pairing and recovery guide](docs/MANAGER.md#personal-sd-writer). Connect with view access. The header shows whether Chrome already allows edits. Each column’s **Write** button replaces only its own slot. Green **Loaded** and **Written** mean the writable settings already match the last verified card copy. Manual camera adjustments appear in the amber notification and beside the affected settings. Select **Details** in the bottom notification for the write or restore report. You can skip the confirmation after a successful write. Automatic backups and readback checks still run. Optionally [register cards](docs/MANAGER.md#registered-cards) for separate drafts and backup histories. [Setup with private templates](docs/MANAGER.md#set-up-missing-memories) creates only missing memories. Existing memories require a separate write or restore. The viewer and standard manager remain read-only for cards.

**First backup** · Keep the SD card inserted. Select the whole card and choose a dedicated backup folder on your computer. The app checks the saved copy before allowing card changes. [Backup location and optional removal check](docs/MANAGER.md#where-to-keep-your-backup) explains what Chrome can verify. Connected backup setup passed on a disposable card. The [new permission flow](docs/WRITE-TESTS.md#view-access-and-edit-access) passed a separate M1 write and restore on the disposable card.

**[Stage 8 card check](docs/WRITE-TESTS.md#stage-8)** · The personal app read M1, verified a separate Mac backup and restored M1 byte for byte on a disposable card. The test covered the files. Round M covers camera recall.

**Directory trial** · Run `npm run test:directory` to rehearse one folder selection, opt-in [card registration](docs/MANAGER.md#registered-cards) and multiple cards in isolated Chrome storage. [Scope and hardware gates](docs/WRITE-TESTS.md#directory-trial). Stop the personal launcher before running `npm run test:personal` to rehearse the regular workflow with generated files.

**Initialization experiments** · [Round J](docs/WRITE-TESTS.md#round-j) passed camera recall after creating M2–M4 alongside an existing M1. [Round K](docs/WRITE-TESTS.md#round-k) created the memory folders and all four memories on a freshly camera-formatted disposable card. All four camera checks passed and returned files matched byte for byte. These tools stay separate from the viewer and both regular launchers. Run `npm run test:initialize` with Chrome and Playwright for an isolated rehearsal without removable media.

**Rounds L and M** · The [integrated setup candidate](docs/MANAGER.md#integrated-setup-candidate) creates only absent memories, using current drafts, private templates or local originals. Run `npm run test:setup` to rehearse in isolated browser storage. The [Round M physical trial](docs/WRITE-TESTS.md#round-m) verified setup, registration, recognition and a reversible single-slot write on a disposable card. All four memories recalled after power cycling and matched the originals from before the temporary edit. No camera files or starter pack ship here.

## Open your own memories

1. Use a card reader to **copy** the files from `PRIVATE/SONY/SETTING/7M3N/` to your computer. Keep the originals intact.
2. Download [viewer.html](viewer.html) as a file and open it in a desktop browser. You can also download the [source ZIP](https://github.com/conradiiical/sony-a7iii-profile-manager/archive/refs/heads/main.zip), extract it and open viewer.html.
3. Choose **Open local profiles** and select one to four files, one per slot. Open a second batch to compare the same slot across saves. Choose a baseline, filter for differences and turn on **Show codes** to inspect offsets.
4. Reload the page to clear the session. The single-file viewer reads selected files locally. It has no network calls, persistent storage, card writer or photo access workflow.

## Live application

[Open the earlier hosted review build](https://sony-a7iii-profile-manager.vercel.app/) in desktop Chrome. The hosted and [local previews](docs/MANAGER.md) keep separate browser workspaces. Export a workspace under Backups to move it between them.

The [local manager](docs/MANAGER.md) puts M1–M4 side by side. Choose a saved shooting setup or start a new one in any column. Set a color to recognize it, adjust shooting settings and save it directly from that column. Selecting the same setup in another column brings its color with it.

**Save**, **Read** and **Review** stay under the setup name while you scroll. Save updates the local library. The personal writer shows **Write** for a paired card. Use the three-line menu beside the color circle to manage a named setup, apply its settings to another setup or review its versions. An empty column offers New setup directly.

Choose **Rename** in the setup menu to change its name across all saved versions and assigned memories. The larger setup selector shows up to two lines. Hover to read the full name. The header keeps its setup color while you edit. **Edited** and the reset arrows identify unsaved changes. Rename keeps your edits in their current columns and supports Undo and Redo.

Choose **Create a copy** in the setup menu to save the current column under a new name. Accept the suggested number or type your own name. The copy starts with the column’s edits, color, set and active look. Only that column switches to the copy.

In **Memory Manager**, choose **Archive** in the setup menu to hide it from new assignments. Assigned memories keep their versions and edits. Choose **Restore** in the menu of a loaded setup, or choose **Archived** at the top to bring back any archived shooting setup. These controls only change your local library.

**Picture Profiles** starts with two color-coded tabs. Each tab holds ten named looks and remembers its own edits. Use **+** for a new factory-based set and **Save** to make it available in Memory Manager. Use **Create a copy** for an independent duplicate of the entire tab, including draft edits. Use **Copy parameters** at the foot of a PP column to paste its settings and a numbered copy of its name into other looks across tabs. After copying, each destination offers **Copy** and **Paste** together. A green **✓ Pasted** identifies each completed paste. Use **Archive** to hide a tab, then **Archived → Restore** to bring back its edits and color. Existing memory assignments keep their looks.

Click a color circle to open the same swatch box in Memory Manager and Picture Profiles. Choose from 12 solid colors and 12 gradients. A check marks the current choice and dots indicate colors used elsewhere in the same library. The dropdowns show the matching color beside each saved name in desktop Chrome. Existing custom colors stay in place until changed. **The standard preview keeps card writes and restores disabled.** Review opens a read-only comparison and shows retained values and manual steps.

In desktop Chrome, open **Backups → Choose folder** to [automatically save a workspace copy](docs/MANAGER.md#automatic-folder-backup) outside the browser. Use a dedicated folder on your computer, away from camera media. The app verifies an unencrypted JSON file after updates. After clearing site data, use **Import archive** before connecting a new backup.

The standard local build opens your personal library with **No card selected**. Choose **Select card**. For narrower read access, choose **PRIVATE**. You can also select the card itself, SONY, SETTING or 7M3N. Chrome can read everything under your selection. The reader follows only the remaining Sony path and opens the four fixed memory filenames. **Read** loads one memory. **Backups → Back up M1–M4** saves the four original files in the browser. **Review** stages a comparison with a verified backup when changes qualify. It cannot install those changes. See [original backups and recovery](docs/MANAGER.md#review-a-slot-and-protect-the-originals).

In **Basic**, turn off Picture Profile and Picture Effect to use the Creative Style list. Choose any of 13 styles or six boxes. A box has its own base and adjustments. Choose **Advanced** in any section to see stored values. Blue **+** marks show what switching back to **Basic** will hide. Use **Basic** and **Advanced** in the top-left corner to change the whole page. Check **Edit inactive settings** in that section to edit alternatives across M1–M4. This permission resets when you collapse the section or reload.

Expand **White balance** and check **Edit inactive settings** to edit the stored shifts for all 15 presets independently. Amber/Blue uses half steps and Green/Magenta quarter steps. Local saves retain exact fractions. Rounds 52 and 53 confirmed [fractional values on six presets](docs/FIELDS.md#white-balance-precision). V19 expanded the preset checks. Individual untested shifts use the shared encoding. The manager also recognizes Auto ISO maximum 16000 and all three Flexible Spot sizes. Re-read previously imported files to recover fractions missing from older drafts.

Basic shows only settings you can change in each column. A blank cell means the setting is unavailable in that memory. A row disappears when no memory can change it. Hidden values stay saved.

Basic includes **Metering mode** under Exposure, **RAW file type** and **Aspect ratio** under Image quality, and **Temperature** under White balance. Select RAW or RAW + JPEG to see RAW file type. Select Temperature / Filter to see Kelvin. In Advanced, choose **Spot** to set the size and metering point, or **Multi** to set face priority. The other options stay visible and inactive. Rebuild with `npm run build`, reload and re-read any earlier Spot or Entire Screen Avg. imports to recover the camera values.

Rebuild with `npm run build` and reload the local app after updating. Use the current build to open [workspace backups](docs/MANAGER.md#library-backups) that remember which setup preceded an import. If an update is waiting, close all manager tabs after **Saved in browser**, then reopen the local address. Focus modes include the full name and abbreviation. A camera read shows **Check on camera** for unmapped Face/Eye AF settings and exposure compensation. Manual entries stay local. Under **Focus & drive**, choose Wide, Zone, Center, Flexible Spot S/M/L or Expand Flexible Spot. Round 55 confirmed Small. All three sizes work in the preview. Shooting setups ignore focus point position and proposed changes preserve destination coordinates. The [field map](docs/FIELDS.md) explains which bytes are preserved.

Save checks the Sony checksums in a scratch file in memory, then verifies local storage by reading back the complete saved record. Each **Read** button loads its own slot in one click. The app asks whether to save first only when reading would replace unsaved edits. In the read-only manager, **Loaded** reflects the last read. The standalone viewer remains read-only.

## Local manager development

When a change or restore preview is ready, close other memory editors before any future write. **Recheck originals** checks all four memories. If one has changed, the manager identifies the slot and disconnects the source. Save your drafts before reading the card again.

**Physical memory writes remain disabled in the standard build.** All four memories passed [Round B camera checks](docs/WRITE-TESTS.md#round-b). The [Round C qualification build](docs/WRITE-TESTS.md#round-c) now checks a separate backup while the test card is out, handles retained Chrome permissions and supports offline recovery. [Round D](docs/WRITE-TESTS.md#round-d) verified cancellation, four writes, exact restoration and camera recall. [Round E](docs/WRITE-TESTS.md#round-e) confirmed camera recall after another restore. The revised picker now handles alternating `PRIVATE` and `private` paths after a single parent check per connection. Native read-only selections passed for all four files. Run `npm test` and `npm run test:chrome` with Chrome and Playwright to rehearse using generated data only.

**Earlier tests.** A separate [disposable card trial](docs/WRITE-TESTS.md) verified an M4 change and exact restoration of the original bytes. A hidden macOS metadata file remained. The camera recalled both the restored and edited memory with that file present. A later supervised M4 edit also survived camera recall and a power cycle. The [four-slot workflow](docs/WRITE-TESTS.md#round-a) is available for automated qualification. Run `node tests/batch.cjs` and, with Playwright and Chrome, `node tests/batch-ui.cjs`. These tests use generated files and keep native card access out of the browser build. In a [local Chrome test](docs/WRITE-TESTS.md) another program could edit a file between the final check and Chrome’s commit. Both readbacks matched the planned output even though the other program’s changes were lost. Run `node tests/stream-recovery.cjs` for the separate browser-private interruption suite. No SD card is required.

Use Node 22+ and desktop Chrome. Run `node tools/build-manager.cjs` and `node tools/preview.cjs`. Open http://127.0.0.1:47831/ in Chrome. The preview serves six static assets on loopback. Keep that address stable for local storage. Use `node tests/boundary.cjs` for the synthetic permission checks and `node tests/offline.cjs` with Playwright available. The camera folder is read-only. Only the separate [workspace backup module](app/folder.js) can write its own JSON file. Check the running build in Help or the sidebar.

The [settings registry](app/settings.js) and [compiler](app/compiler.js) model drafts separately from tested mappings. The [library](app/library.js) includes untested starting points with independent look numbers. The [storage layer](app/storage.js) checks portable archives before merging. Run `npm test` and `npm run test:chrome` for the full test sequence, including numbered cross-tab paste, independent section views and undo. The browser suite tests interrupted cache updates, a cold offline restart, conflicts between windows and all 1,000 editable PP positions. The [walkthrough](docs/MANAGER.md) covers the release and its separate test harness.

## Build on the research

| Resource | Use |
|---|---|
| [Decoder](editor/web/a7iii/campro.js) | Read the file and inspect each field, offset, raw value, confidence and activation note |
| [Machine-readable map](docs/fields.json) | 387 stills settings rows with zero-based decimal offsets, including 25 controls in each of ten Picture Profile banks |
| [Factory reference](docs/factory.json) | Display values observed after resetting all ten banks on one body, indexed by decimal byte offset |
| [Application source](editor/web/a7iii/) | Comparison UI, decoder, historical M4 experiment and original archive test suite |
| [Synthetic tests](tests/decoder.cjs) | Exercise all four slots without sharing camera files |

From the repository root, run this example with Node.js and a copy of your own memory file.

```sh
node -e 'const {parseProfile}=require("./editor/web/a7iii/campro.js"); const p=parseProfile(require("node:fs").readFileSync(process.argv[1])); console.log(p.slot,p.issues); console.table(p.fields.slice(0,11))' ./CAMPRO01.DAT
```

The parser throws on an unexpected layout. Always inspect `issues` for integrity warnings. A clean result alone cannot establish camera acceptance.

### Rebuild and test

- Run `python3 tools/build.py` to regenerate the public viewer using only the files here. No private data or dependencies are needed for this step.
- Run `node tests/settings.cjs` to check the stills exposure mappings, mode restrictions, exact byte changes and reversibility. Restart `npm run personal` to pick up source changes in the personal build.
- Run `node tests/columns.cjs` to check setup updates, version recovery and import hints. Run `node tests/simple.cjs` with Chrome and Playwright to check the dialogs and transfer controls on an isolated origin.
- Run `npm test` for 20 Node suites, including a disposable local-file exercise. With Playwright and desktop Chrome available, `npm run test:chrome` rebuilds the manager and runs 18 browser suites across the release, viewer and isolated test previews.
- For full coverage, also run `npm run test:initialize`, `npm run test:setup`, `npm run test:directory` and `npm run test:personal`. Stop the personal launcher before its test uses port 47832. These checks use generated files.
- Run `node tests/mapped.cjs` to check the shared exposure and drive codes, supported recording combinations, backup migration and mixed-memory write limits.
- Run `node tests/video-batch.cjs` for the [six V13 experiments](docs/WRITE-TESTS.md#six-video-edits). This test runs in memory without a card.
- Run `node tests/video-trial.cjs` for the [V11–V12 video experiment](docs/WRITE-TESTS.md#isolated-video-trial). It uses synthetic memories in RAM. The trial module is excluded from both browser builds.
- Run `node tests/decoder.cjs` with Node 22+ and `node tests/video.cjs` for the synthetic decoder suites. After building both interfaces, run `node tests/video-ui.cjs` to check mixed memories offline in desktop Chrome.
- With Playwright available to Node and desktop Chrome installed, run `node tests/viewer.cjs` to exercise the viewer offline.

The historical [build.py](editor/web/a7iii/build.py) and [test.cjs](editor/web/a7iii/test.cjs) preserve the research workflow. They require the private 228-file archive, manifest and exact reference exports. The fixed-template Lamplight experiment depends on a specific M4 file. Its download function is excluded from the public viewer. Never install generated test data or publish an archive build. The original research files, photographs, machine paths and development credentials are excluded.

## Contributing

Report the camera model, firmware if known, two menu settings, changed offsets and what the camera recalled. Use synthetic fixtures. Keep real DAT files, photographs, serial numbers and full card listings private. Mark inferred interpretations clearly.

Independent research, unaffiliated with Sony. The comparison controls and hex display adapt [Camset at e79f387](https://github.com/camset-dev/camset/tree/e79f3871a08bd77dc3d80318313fa26d4686c2a5). The repository retains the [MIT license](LICENSE) and upstream notice.

See the [contribution guide](CONTRIBUTING.md) for reporting a mapping and the [change log](CHANGELOG.md) for updates. The [journal](JOURNAL.md) follows the experiments behind the software.
