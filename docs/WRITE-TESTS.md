# What happens when a save is interrupted?

**Status on 29 December 2026** · The personal loopback build supports guarded writes and restores. Standard builds keep both disabled. A second local program can update a file after the last comparison and lose its changes when Chrome commits. This happened in two tests. An exact match after saving cannot rule out that conflict.

## Memory package trial

30 December 2026 · The personal Chrome build read four camera-created memories on a disposable card. We saved a local package, rotated the ISO values across the four slots and saved a copy. Canceling Read all preserved all four edits. Canceling Write all left the tracked inventory unchanged.

Write all updated all four slots after one confirmation and a Chrome permission request. Independent comparison against predicted files found only the ISO byte at offset 401 and the corresponding checksum changes. Read all loaded the four new values. Undo returned the original drafts, and a second Write all restored the files. Another Read all confirmed the original values.

All four restored files matched the independent Mac backup byte for byte after Chrome closed. File timestamps changed and macOS added one hidden AppleDouble file per slot. Other tracked entries were unchanged. The trial excluded operating system indexing and event logs. It did not test in-camera recall of the temporary values.

## View access and edit access

**30 December 2026 · Isolated tests.** The personal picker asks for view access even when connecting from a slot. Chrome automation uses generated files and substitutes permission answers. It checks denial during registration, missing-slot creation and a multi-slot write, access changes on focus, review cancellation, restore, relinking an existing ID and reconnecting without an edit grant. The test checks for a user action at each edit request. The original backup, path, ID, file and checksum checks run independently of the status indicator.

**30 December 2026 · Native Chrome on a disposable card.** Read M1, backup to a separate Mac folder, linking the existing ID and review needed only view access to the card. Canceling review and then declining the edit request left the card readable and all 45 tracked entries unchanged.

In a second session, confirming Write M1 prompted for edit access. The indicator switched to Editing allowed. The temporary Auto white balance shift to A3 matched all 4,608 predicted bytes. Restoring M1 reused that permission. All four memories matched their originals byte for byte, as did the card ID and five photos. Two hidden macOS metadata files changed, along with M1 and directory timestamps. The ID metadata changed before the edit grant. The Mac archive passed verification after ejection. This check covered files and prompts. Camera recall was outside its scope.

## Backup setup with the card inserted

The personal directory workflow checks that the selected backup location is outside the whole selected card in both directions. It cannot establish physical drive identity. It keeps the original browser snapshot, rechecks the card around the backup write, and verifies archive contents and checksums before publishing the pairing. A new pairing never registers a card or creates memories. The older individual-file qualification harness still exercises the previous removal procedure.

The Chrome fixtures exercise a narrow selection, the selected root, a parent, a nested empty directory, DCIM, picker cancellation, a card disappearing before capture, a denied backup grant and a retry. The successful path reuses the original card selection. Disconnecting and pairing again creates a separate archive. A separate optional readback refuses a still-mounted card. Existing registration, interrupted write and exact restore tests use the new path.

**29 December 2026 · Disposable card passed.** In a clean Chrome session, canceling the backup picker kept M1 loaded. Choosing the card itself as the destination failed safely. A separate Mac folder accepted the archive while the card stayed inserted. An independent check matched all four originals and their checksums before and after ejection. All 39 tracked entries matched the mounted baseline at five checkpoints. That version still requested edit access on connection.

## Stage 8

On 29 December 2026 the personal launcher ran in an isolated Chrome window on a Mac with a registered disposable α7 III card. Cancelling the picker and denying the initial grant left the card disconnected. After permission was granted, Read M1 loaded just that column. A second read offered to save the draft. Cancelling preserved it. All 39 inventory entries matched the baseline before ejection. Protected Spotlight contents were excluded.

With the card removed, the manager and an independent check verified the exported originals. The same card reconnected with its existing grant. Linking reused the ID, and reloading recognized the card without another picker. Chrome grouped both folders under one Remove access control. We left that control alone. The backup-only permission interruption remains covered by the [isolated software test](../tests/setup-ui.cjs).

The preview showed one Auto white balance change in M1, from centered to two steps toward magenta. Amber remained at A3. The write matched the predicted file exactly. One setting byte and 21 check bytes changed. The restore preview matched the initial M1 digest. After restore, all four memory files, the ID and the other Sony files matched their original contents. Undo returned the retained local draft to its original settings. Four archive snapshots passed independent verification, including the temporary M1 captured before restoration.

The card retained the same 39 paths. M1’s existing macOS metadata companion changed, as did filesystem event bookkeeping and timestamps. No temporary file remained. The card was safely ejected. This was a file-level check. See [Round M](#round-m) for camera recall.

## Round N

The regular personal launcher now uses the single folder workflow on port 47832. With locally prepared templates it includes the [Round M](#round-m) setup path. The standard read-only build excludes card registration, initialization and writing.

The personal Chrome suite rehearses a previous PRIVATE pairing, registration and restart, multiple cards, interrupted writes, per-slot restoration and draft retention. Setup checks saved names, unsaved recipe matches, modified values, skipped settings and readback. The local command `node tests/setup-ui.cjs --personal --local --running` checks the six assets of an already running prepared personal build before exercising it in a fresh browser context with substitute pickers. These are browser-storage tests. Round M remains the physical evidence. Continue to keep other editors closed and verify the target card yourself.

## Round M

The full manager trial ran in a regular Chrome tab with a disposable card formatted in the α7 III. The owner removed the card while the Mac backup folder was paired. The exported snapshot passed independent checksum verification. Canceling at final confirmation left the 25 original inventory entries unchanged. Protected Spotlight contents were excluded throughout.

A fresh confirmation created two directories and four 4,608-byte slot files from one saved profile and three drafts. All matched the precomputed outputs byte for byte. The Mac added six metadata companions. Each transient swap pair disappeared. All pre-existing Sony file contents stayed intact.

Registration added just the ID file and its Mac companion. Chrome recognized the card on reload without another picker. A temporary Auto white balance shift changed one M1 setting plus check bytes. The manager restored the exact pre-write M1 from a verified backup. M2–M4 and the ID file remained unchanged. Undo then returned the local draft to the same settings. The final independent comparison checked the four files, saved draft values, seven archived snapshots and the 39-entry inventory before safe ejection.

The owner confirmed all four in-camera tests passed, including switching slots, checking Creative Style and white balance, and recalling the memories after a power cycle. The temporary magenta shift was gone. Two read-only scans after reinsertion found all 39 entries. Each returned file matched its planned bytes and the backup made before the temporary edit. The ID file was unchanged. Only macOS filesystem event records differed.

This trial covers one camera, card, browser and Mac configuration. It does not establish visual matching, reliability during power loss or immunity to external writes. The personal rollout followed in [Round N](#round-n).

## Round L

The integrated candidate uses the full manager and a private template for each missing slot. The app checks the model, fixed paths, marker, active permission, original files, backup and controlling offline build. The initial setup snapshot labels proposed slots separately and has no camera restore authority. A fresh capture after complete readback qualifies as a local original. A competing application can still race the final check. Never use the app to format, delete or repair files.

`npm run test:setup` exercises all 15 nonempty missing-slot selections in memory, then drives the browser UI offline. Test fixtures model card removal and Mac metadata. A real browser stream in private storage cannot establish hardware behavior. Interrupted setup verifies the local record against the current files. It never automatically replays an operation or removes a partial entry.

The [Round M results](#round-m) cover the combined hardware trial.

## Round K

**Experimental, disposable media only.** The owner formatted the card in the camera. The same initial paths and sizes appeared as in the previous format. The new media XML had different contents and still reported ILCE-7M3. The Mac picker displayed lowercase private. Selecting the root resolved the actual path.

The short-lived loopback tool has a separate `--round-k` mode for a verified Mac folder of four originals and the SHA-256 digest of the freshly inventoried MEDIAPRO.XML. A browser review checks the observed root layout, camera model, digest, empty Sony indicator, separate backup and absence of an existing memory tree. It cannot identify physical hardware by itself. The operator must establish the destination independently. No settings or card IDs ship with the project.

After confirmation the tool creates only SETTING and 7M3N beneath the existing PRIVATE/SONY path, then creates each missing slot in order from the original of that number. It checks the card between operations and verifies the exact files against independent copies. No format, registration, deletion, rollback or automatic retry is offered. Other applications can race file creation. A stopped run may require manual inspection of a partial tree. Keep other editors closed.

Run `npm run test:initialize` with Node, Chrome and Playwright. Chrome exercises both trial modes on browser-private storage. Round K includes cancellation, wrong card metadata, unexpected entries, changed sources, directory conflicts, interruption, macOS companions and both observed folder spellings.

The hardware trial created both directories and all four memories. Each 4,608-byte file matched the verified Round J copy. No pre-existing Sony file contents changed. macOS added metadata companions for both folders and all four files. No browser swap files remained. The owner passed all four camera checks. Two scans after reinsertion matched the four originals, all six companions and all previous Sony contents. Only Mac filesystem event records differed.

## Round J

**Experimental, disposable media only.** Round I established the starting condition. After an in-camera format, saving M1 created `SETTING/7M3N/CAMPRO01.DAT` under `PRIVATE/SONY`. No other Sony file contents changed. On this card the app marker and DCIM were absent. A volume name or file match cannot prove hardware identity.

The standalone trial in `tools/initialize-trial.cjs` serves a separate page on an ephemeral loopback port for up to 30 minutes. It requires an explicitly prepared folder of four independently verified, slot-specific camera originals on the project disk. Only the hashes enter the generated script. The operator selects the originals for reading, then the whole disposable card for review. The browser grant is broad. The initializer requires an unregistered card with a matching M1 alone in the existing memory directory. A separate confirmation creates M2, M3 and M4 in order. There is no directory creation, registration, deletion or automatic recovery. No camera files are included here.

Run `npm run test:initialize` with Node, Playwright and Chrome. The tests cover unexpected siblings, wrong or conflicting originals, permission loss, cancellation, a competing file, interruption, readback failure and separation from the ordinary builds. Chrome uses browser-private storage for the automated checks.

On one disposable card, Chrome verified all four files. A second reader verified each byte and checksum, including unchanged M1 metadata. Only three new memories and their macOS metadata companions remained in the folder. The owner confirmed all four camera checks passed, including power cycling. All four returned files matched their originals. Round K covers creating the missing directories.

Close other editors. Chrome cannot atomically reserve a previously absent filename. An external process can race the checks, especially for an empty file. A failed run can leave empty or completed files. Inspect the card and backups independently before any recovery. The standalone trial stays separate. The personal launcher uses the later integrated setup.

## Directory trial

A separate build on loopback port 47833 uses a single directory grant. The generated Chrome test uses browser-private storage and replaces pickers. It covers refusal while the card is present, a verified separate backup, cancellation, an interrupted M2 close, remaining M3 and M4, exact restoration without reselecting files, unchanged photo and fifth-file decoys and offline reconnection. Node exercises the card root and all four folder levels, two spellings, decoys, duplicate paths and denied permissions.

The [Round M trial](#round-m) checked native grants, cancellation, write, restore and camera recall. The broader grant puts responsibility for photo protection in the app. Registration is optional. Paths and identical memories cannot establish physical identity.

## Registration

The personal launcher and directory trial include the marker writer. It requires a card root, explicit registration, a verified off-card snapshot, valid originals and the write lock. It checks the fixed name, rejects conflicting spellings, verifies an empty new file, stages the generated text in an exclusive stream, checks again and reads back the result. No automatic retry, deletion, replacement or repair. Interrupted creation can leave an empty file. Stop and inspect unexpected markers.

The browser API lacks an atomic create-only guarantee. An external program creating an empty file between the absence check and creation can race the app. Close other editors. The ID identifies a registration, not hardware. A byte-for-byte clone with a copied marker cannot be reliably distinguished. The app checks the ID throughout review and writing. Changed memories require a decision. Temporary sessions and imported data cannot confer another registration’s restore rights.

Generated tests cover case collisions, oversized and malformed markers, canceled and interrupted registration, changed files, workspace exports, two independent cards, marker substitution before commit, offline restart, re-linking, photo controls and restore isolation. These checks use generated data. See [Round M](#round-m) for real media results. Two distinct physical cards still need separate testing. Never format a card as part of this procedure.

## Round F

The supervised, time-limited candidate passed cancellation, four focus changes and exact restoration on a disposable ExFAT card. An uncertain early removal prompted a filesystem check before continuing. All final selections opened directly with uppercase PRIVATE. Four camera checks passed after restoration. Two return scans matched the original four files and all four Mac snapshots verified. A spelling change during a physical commit remains untested.

The separate personal build uses the same write path. It passed a generated-file Chrome rehearsal including interruption and recovery. This was not another physical card run. The exact browser and OS checks constrain compatibility. They cannot authenticate a computer, reader or volume.

## Round E

The supervised trial confirmed backup separation with the card removed, cancellation after four individual grants, all four planned focus edits and a byte-exact restore. Chrome and an independent reader verified both operations. The camera passed four checks after restoration. All four memories and their macOS companions matched on return. The earlier recovery flow required manual navigation when Chrome switched spelling again.

The revised picker keeps both verified directory handles in the current session. After the one-time parent check it resolves each new selection against the appropriate path. For a different spelling, the manager revalidates the single top-level entry, permissions, both directory identities, all four files and the exact selected slot. It compares the independently resolved file with the user selection at every batch check. Only the fresh user selection can receive an edit request. A conflicting sibling or a lost grant still stops the operation.

A read-only Chrome test on the returned ExFAT card alternated the starting handles between uppercase and lowercase. Chrome returned uppercase selections throughout. All four passed directly, including M2 and M4 from lowercase starts. The entire 36-entry inventory stayed unchanged. Run `node tests/private-path.cjs`, `node tests/batch.cjs` and `node tests/standalone-ui.cjs` for both spelling directions, mixed-slot simulated installation and restoration, a duplicate appearing before commit, and Chrome review through cancellation. Physical writing with this revision remains untested.

## Round D

The supervised disposable-card trial verified the Mac copy while the card was out. Cancellation after four grants left the inventory unchanged. A fresh review acknowledged retained grants and applied the four planned focus changes. Independent reads matched every output. A separate reviewed restore returned all four files to their exact original bytes. The owner reported all four camera checks passed after restoration. On return, the four restored memories and their metadata companions still matched. The camera checks covered the restored state. The intermediate focus changes were verified by file comparison.

Chrome supplied two spellings of the same ExFAT directory. The original trial stopped safely and required another pairing with consistent spelling. The [updated setup](MANAGER.md#disposable-card-qualification) checks M1 before ejection. If the pickers disagree, a separate read-only parent selection can verify both paths. The browser must resolve both under that parent, list exactly one matching name, independently reopen the directories, verify the four files through each path and match any picked file by identity and bytes. The parent stays in the session. A new review still requires fresh file selections. These checks cannot uniquely identify physical media.

Run `node tests/private-path.cjs` for both directions, changing permissions, identical copies and ambiguous siblings. The Chrome test models the single directory listing using browser-private paths. A subsequent native Mac picker check passed. Round E then exposed the repeated spelling change described above.

## Round C

The [qualification adapter](../app/standalone.js) runs inside Memory Manager with its normal IndexedDB workspace, automatic folder backup, compiler and offline shell. The standard build excludes the adapter, file picker and memory writer. The candidate exists in memory on a separate, time-limited loopback origin. The test configuration pins the reported Chrome and macOS versions, display mode, secure top-level window and required APIs. The app checks its controlling worker and asset hashes at setup, review and confirmation. This constrains accidental use. Browser metadata cannot authenticate a device.

- **Separate backup.** Snapshot all four originals. Require the user to safely eject and remove the card. Check that the same previously readable SONY directory now returns a missing-entry error while view permission remains. Refuse ambiguous errors. Verify the Mac folder archive against the current workspace and every original with the card still absent. Retain a read-only directory reference locally for comparison and forget it on disconnect. Only captures tied to the active pairing can supply a restore. No picked memory handles, pairing or approvals travel in exports.
- **File access.** Every changed file requires a separate fresh selection, exact relative path, entry and byte match, and explicit approval. A remembered grant gets a separate acknowledgement. Denied or changing permissions and writable directory-derived handles stop the review. No file stream opens before final confirmation. Recheck the independent copy and expected four-file state as each write progresses.
- **Tests.** `node tests/standalone.cjs` checks environment exclusions and build isolation. `node tests/standalone-ui.cjs` serves the candidate to Chrome and substitutes browser-private storage at the picker boundary. It exercises offline reload, a missing cache asset, unconfirmed removal, ambiguous I/O, folder and file cancellation, excessive permissions, a tab lost after M2 closes, fresh selection of M3 and M4 with retained grants, and exact four-slot restore. The test reports whether platform metadata matched or was modeled. All streams and file identities use browser-private handles. No native picker opens.
- **Outstanding.** Repeat the [supervised procedure](MANAGER.md#disposable-card-qualification) after changes to the picker flow. A browser handle may match a replacement at the same path. Simulated failures cannot establish behavior during physical removal or power loss. A late external edit can still be lost. Personal use and public distribution require separate decisions.

## Round B

A separate supervised four-slot trial stopped between closed files after M2. The recovery screen offered only M3 and M4. Chrome retained the previously granted M3 permission after reload. The earlier adapter stopped before opening M3. After the site permissions were revoked, independent verification of the midpoint and a new review allowed the two remaining files to finish. All four camera checks passed. Four memory files and their four macOS metadata companions matched their pre-ejection contents after reinsertion. The earlier trial used a separate observer and backup. The restart after M2 remains a generated-file test for the updated adapter.

## Round A

### What the camera confirmed

In a supervised single-use browser session, the owner cancelled after granting M4 access and the independent inventory stayed unchanged. In a fresh session the manager kept the three-step amber adjustment and added two steps toward magenta. All four checks passed on the A7 III, including switching slots and cycling power. All four memories and the existing macOS metadata companion matched their pre-ejection copies on return. This tested one M4 change on one setup.

### What the software confirmed

- `node tests/batch.cjs` drives the [batch engine](../app/batch.js) and [picker adapter](../app/qualified-picker.js) with generated handles. It installs and restores all 15 nonempty subsets. It also checks empty, duplicate and unchanged selections, one-use approval, the write lock, a mix of shooting modes, active and extra Picture Profiles, and retention of manual values.
- Decoys include an identical file from another tree, a mismatched internal slot, an additional extension, duplicate handles and 4,608-byte buffers with JPEG, TIFF, PNG or HEIF-like headers. The writer requires the fixed path, exact name, matching entry and validated contents. A checksum alone cannot establish provenance.
- The manager stages and rereads all four originals in the local database. It also reopens a separate linked JSON backup, checks its identity, hash and exact expected archive, and requires independent confirmation of the destination, backup, approved plan, neighboring entries and temporary files. A stale, inaccessible, full or overlapping backup blocks progress. Browser tests model separation using distinct directories on one test origin. They do not establish physical separation.
- Only the separately picked changed files can receive a grant. All grants precede a single final confirmation. The app journals attempts before stream creation, rechecks all slots before close and reopens the files for byte comparison, integrity checks and decoding after each close. A failed step stops later slots. Earlier writes may remain. The log records outcomes without retaining file grants or reusable approval.
- `node tests/batch-ui.cjs` uses temporary Chrome storage. After M1 verifies and M2 closes, it discards the tab before M2 readback. A new tab distinguishes M1 verified, M2 matching the plan despite an unfinished check, M3 unselected and M4 pending. Only M4 is requested again. A separate restore returns all four to the exact starting bytes. The suite also checks denial, cancellation, a modeled full drive, keeping current files and one four-slot write. Six neighboring controls retain bytes and modification times, including a same-name file elsewhere, a photo-like decoy, a metadata sibling and a pre-existing swap name.
- Other injected failures include lost permissions, failed progress storage, outside changes, a failed close, a swapped destination, a second interruption and damaged snapshots or receipts. An unexpected valid file and an invalid or inaccessible file both block guided replacement. Recovery never starts a write by itself. A retry uses the approved bytes from the journal, independent of later draft edits.

### What remained after Round A

The normal build omits the batch writer. The isolated test has no native card picker. Only test doubles supply the picker adapter's observer. A supervised multi-slot trial still needs independent evidence for the actual reader, off-card backup, file permissions, temporary entries, neighbors and camera recall. Simulated quota failures and closing a tab do not establish behavior on power loss or card removal. A separate program can still win a race after the final file check. Close other memory editors before a supervised trial.

## M4 write and restore on a disposable ExFAT card

On 29 December 2026 a separate, owner-authorized local diagnostic ran two single-file Chrome sessions on a Mac with a USB reader. The public app still has no physical card writer.

1. We compared the card with the previous inventory and saved fresh off-card originals. Only the separately picked M4 file received edit permission. The folder and all four folder-derived handles still required a prompt for editing.
2. We changed the Auto white balance amber/blue adjustment from centered to A3. An independent check matched the staged output before commit, then verified the result on disk. The browser reopened the source and checked all four slots. M4 differed at the requested setting, one header check byte and 21 trailer bytes.
3. We backed up that state and used a fresh session, selection and grant to restore M4. The restored bytes matched the original exactly. M1–M3 and unrelated entries remained unchanged through 18 inventory checkpoints.

**What remained on disk.** Both temporary swap files disappeared. A 4,096-byte AppleDouble file named `._CAMPRO04.DAT` remained after the first commit and again after restoration. The Mac reported source and quarantine attributes on M4. We left the sidecar in place. M4 had a new file identifier and modification time, and the enclosing directory timestamp changed. All 14 original files matched their starting contents.

### Camera recall with the metadata present

The owner tested the restored M4 with centered Auto white balance, then tested a fresh browser edit to A3 on a second camera visit. Both passed initial recall, inspection of the settings, switching from M1 back to M4 and recall after a power cycle. After each visit, all four memories and the hidden metadata file exactly matched that visit’s pre-ejection snapshot. The metadata changed during the second browser save. We left A3 installed. No cleanup is needed for this test. This result covers one camera, card, reader and browser setup.

## Memory Manager rehearsal

The hardware runs used a separate diagnostic. The [integrated Chrome suite](../tests/m4-ui.cjs) exercises the actual manager from Read through Review, backup, selection, permission, confirmation and readback. The next proposed change keeps A3 and adds two steps toward magenta on Auto WB. The M2 adjustment is a color shift in M4. Slot M2 is untouched.

- Use fresh browser contexts, generated files and a separate permission model. The only write stream in the trial workflow targets the fourth browser-private file. Chrome opens the stream in exclusive mode and keeps existing data until a successful close.
- Compare the proposed bytes to a second construction from the original with only offset 439 changed from 0 to 2 and the checksums refreshed. Require the reviewed version, backup, handles, all four inputs and permissions to remain valid.
- Reject the other three slots, an extra setting, a missing independent copy, a different handle with the same name and broader permission. Cancel selection, deny permission and cancel after a grant. Check that none opens a stream.
- Interrupt after staging or after close. Reopen the workspace and inspect the original or planned file before acknowledging. Revoke permission or change a neighboring memory during staging. Abort without overwriting the conflicting change. Unexpected bytes must remain blocked.

The browser fixture uses real private file streams and modeled picker responses. It cannot verify native prompts, ExFAT commit behavior, physical interruption or recall of the new shift. No test establishes protection against a last-instant edit by another program.

## Cancellation on a disposable ExFAT card

On 29 December 2026 a separate local diagnostic used Chrome on macOS and a USB card reader. The release still has no card writer. We compared all four memories to verified off-card backups, cancelled a file picker and confirmed there was no edit grant. We then selected the existing M4 separately. Only its picked handle received edit permission. The folder and the handles reached through it still required a prompt.

The first attempt stopped because the observer expected one temporary file. A second opening identified a second temporary entry. Both streams were aborted and the original files were verified. The final run allowed exactly the following pair while a stream was open.

| Temporary entry | Observed contents |
|---|---|
| `CAMPRO04.DAT.crswap` | 4,608 bytes identical to the original M4 |
| `._CAMPRO04.DAT.crswap` | 4,096 bytes with an AppleDouble header |

We aborted once immediately after checking the open stream and again after staging the **same original bytes**. Chrome removed both temporary entries after each abort. No existing file was deleted, replaced or edited. The observer checked the contents, file identifiers, sizes and modification times of all 14 existing files. The only lasting difference in the inventory was the modification time of the containing `7M3N` directory.

To check this result independently, compare the complete inventory at selection, during each stream and after abort. Require both temporary paths to be absent at the start and end. Treat other names or changes as unverified and stop. Do not clean up files on the card. This is evidence for cancellation on one setup. A completed save, power loss, unexpected removal and camera recall remain untested by this trial.

## Test on a Mac

The native tests used Chrome 159.0.8154.113, macOS 27.0.1 and internal APFS storage. We ran once in an Incognito window and once in a regular window. Each run used a new randomly named 4,608-byte binary file, a single-file edit grant, and seven neighboring controls. The browser had no directory write grant. A separate local process inspected file contents and identity between operations. The controls included two existing swap filenames, a same-name file in a second folder and photo-like decoys.

The tests used `createWritable({mode:'exclusive', keepExistingData:true})`. Chrome documents [the stream and close operation](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access). The following details are observations on this setup.

| Point observed | Result |
|---|---|
| Open stream | Chrome made a temporary sibling ending in `.2.crswap`. The existing `.crswap` and `.1.crswap` files stayed intact. |
| Stage new bytes | The temporary file contained the new bytes. The target still contained the original. |
| Try another exclusive Chrome stream | Chrome refused it with `NoModificationAllowedError`. |
| Abort or stop the worker before close | The original remained and the temporary sibling disappeared. |
| Complete close | The new bytes appeared at the target path. Its filesystem identifier changed. |
| Stop the worker after close | The complete committed file remained. |
| Close a regular tab with data staged | The observer saw the temporary file disappear. The target kept its original contents. |
| Outside edit before the final comparison | A fresh read saw the outside change. Aborting preserved it. |
| Outside edit between comparison and close | The outside edit succeeded. Chrome then replaced it with the planned bytes. Both runs showed the same conflict. |

Across 25 and 30 observation points respectively, all seven controls in each run retained the same content, modification time and file identifier. At the end both disposable targets matched their starting bytes. No new temporary files remained. These results do not cover process crashes, power failure, removable media, ExFAT or a camera. Temporary naming and cleanup may differ on other systems.

## Repeatable checks without a card

Run `node tests/stream-recovery.cjs` with Playwright and Chrome available. The test uses a new browser context for each case, browser-private files and the manager’s IndexedDB storage module. It does not open a file picker. The experimental writer stays in Node and uses test doubles for identity, permission and environmental checks.

1. Interrupt a tab after opening the stream, after staging, while close is outstanding and after close returns. Close the other observing tab and reopen the workspace.
2. Verify the four files and the persisted operation. Before close, expect original bytes. After close returns, expect the complete plan. If close was dispatched without a result, compare against both and reject any third result.
3. Block another operation until a fresh recovery review is acknowledged. Reconciliation must issue no new grant or write. A separate case checks that a competing browser stream is refused.

Run `node tests/boundary.cjs` for controlled invalidation. Introduce a different but checksum-valid memory during permission, during staging, after commit and while the user reviews recovery. Verify that unexpected content stays unresolved. A separate case supplies a simulated loss of exclusive control at close. Even matching output must stay unverified when that observer reports a conflict.

## Warning and conflict checks

Run `node tests/card-ui.cjs` after `npm run build` with the same Chrome setup. A generated M2 change during M4 review, an M4 change during restore review and an M3 change during Read should each identify the changed slot and disconnect the source. The read-only preview offers no physical confirmation. In the isolated rehearsal, `node tests/simple.cjs` checks that the warning appears before confirming either action.

The test writer checks permission before making its final comparison through the path and the picked handle. The multi-slot tests in `tests/boundary.cjs` introduce a valid M2 edit while processing M1, both before and after commit. M4 must receive no permission request or write. The original backup and unresolved operation remain available for review. A change already committed to M1 can remain. No automatic rollback runs.

## Release decision

The browser’s exclusive stream did not exclude the other Mac process. A second comparison, a backup and successful readback are useful, but none prevents this lost edit. The observer in automated tests cannot stand in for enforceable exclusion. For a single user, warn before saving and stop at the first detected conflict. This leaves a risk of losing an edit made to the same file in the final interval. Neither the warning nor these tests establish safe writes on removable media. Physical installation and restoration remain disabled. Any further physical trial requires separate approval.

## Isolated video trial

30 December 2026 · ILCE-7M3, firmware 4.04, NTSC. The [Node trial](../tools/video-trial.cjs) accepts two specific transitions. It has no filesystem access of its own. The [public test](../tests/video-trial.cjs) supplies synthetic data and a memory-only adapter. Neither browser app includes the trial.

V11 verified the model, embedded filename, both check bytes and 256 trailer words, then rebuilt the integrity data on copies of 80 original files. All 80 matched exactly. The normal compiler rejected changes to all 79 video memories. Across 20 four-slot sets and two trial requests per set, only the two expected requests qualified. Each required an adjacent camera-made reference with exactly the requested difference in the settings region.

| V12 target | Reference | Settings change | Other changed bytes |
| --- | --- | --- | --- |
| A M2, S&Q 60 fps to 30p | A M1 | AF drive Slow to Fast at `0488` | 14 trailer bytes |
| B M4, Movie HD 30p 50M | B M3 | PP2 to Off at `0313` | Check byte `0035` and 28 trailer bytes |

The private adapter checked both card identities and verified eight local backups. An independent implementation reconstructed the proposed files using the destination headers and reference settings. Both local rehearsals rejected stale contents. Each physical edit used a single fixed-size in-place write followed by a flush, reopen and comparison. In-place writes can be interrupted by power loss. The adapter never retries automatically.

All eight files matched the expected readbacks, including six unchanged memories. The other tracked files and directory entries matched across 74 entries, excluding hidden items at the volume roots. Both cards ejected successfully. This test did not use the Chrome writer. Edited camera recall, persistence and recorded clips still need checking.

## Six video edits

30 December 2026 · V13 retained the two V12 edits and used the remaining six slots. The [batch module](../tools/video-batch.cjs) checks the original four-slot context, including the matching settings regions of the V12 control pairs. It constructs only three fixed changes per card. The complete preview must match before the adapter runs. It checks all four memories after each write and stops on any discrepancy. A failed batch can leave earlier changes in place. It never retries or restores automatically.

| Slot | Intended result | Earlier camera file used for the changed fields |
| --- | --- | --- |
| A M1 | S&Q 120 fps capture, 24p playback | V1 A M4 |
| A M2 | Preserve the V12 Fast drive trial | Unchanged |
| A M3 | S&Q 8 fps capture, 30p playback | V8 B M2 |
| A M4 | Manual focus, retained autofocus preferences | V9 B M4 |
| B M1 | XAVC S 4K 24p 100M, retained HD bank | V2 B M2 |
| B M2 | HD 30p 50M, proxy on | V6 B M4 |
| B M3 | HD 30p 50M, audio off, level 31 retained | V6 A M4 |
| B M4 | Preserve the V12 PP Off trial with audio on | Unchanged |

Each original from the 80-file research set passed a no-change round trip. None of those 20 sets qualified for either complete V13 batch. We backed up the two current cards and matched all eight files to V12. A separate implementation copied only the designated fields from camera originals onto the destination bytes and recalculated integrity data. All six predictions matched the compiler output and local rehearsals.

The private adapter verified both inventories after every in-place write. Six files changed as predicted across 74 tracked entries, excluding hidden items at the volume roots. The two control files matched V12 byte for byte. All eight files passed independent readback before ejection. No browser writer was involved. Edited recall, persistence, clip timing, audio and proxy creation remain unverified.

Run [the synthetic test](../tests/video-batch.cjs) with `node tests/video-batch.cjs`. It exercises wrong cards, integrity failures, unexpected changes, partial writes, cancellation, replay and both release exclusions. No real card data or physical adapter ships with these tests.

## Mixed card writer

31 December 2026 · Local personal build, desktop Chrome on macOS. The operator reported successful V13 recall in all eight slots. V14–26 then sampled recording and color controls and isolated fixed shutter, burst and metering data. The check below tested the integrated application on two registered cards using their V26 return files. No settings were saved on the camera during this check.

1. Check both card identities, inventory, model, slot and integrity. Keep exact originals off the cards. In an isolated browser workspace, link the existing ID, read all four memories with view permission and edit the test fields.
2. Prepare Write all. Open the computer backup separately and compare each source file and candidate to the independent reference. Grant edit access only for the intended card.
3. Read the written files back both in Chrome and independently. Compare against explicit reference bytes and recomputed integrity data. Check the other card and all tracked entries.
4. Restore the four originals from the backup in the app and verify both cards before switching. Repeat for the second card.

| Slot | Type | Test values |
| --- | --- | --- |
| A1 | S&Q | 30 fps capture at 24p, 1/125 s |
| A2 | S&Q | 30p playback at 30 fps, 1/500 s |
| A3 | Photo | ISO 800, 1/125 s |
| A4 | Photo | ISO 1600, 1/320 s |
| B1 | Photo | ISO 6400, 1/1000 s |
| B2 | Photo | ISO 10000, 1/1600 s |
| B3 | Movie | XAVC S 4K 30p 100M, audio level 19 |
| B4 | Movie | XAVC S HD 60p 50M, audio level 20 |

All eight outputs matched the predicted files. The restored memories matched all eight originals byte for byte. The first inventory comparison flagged four changes to existing AppleDouble files on the first card. We checked their size, headers and attributes separately. After both restores, eight existing 4,096-byte metadata files differed from baseline. The other 193 tracked entries matched, including the two registration markers and media. Volume-root hidden items were outside the inventory. Times and OS attributes can change after a restore.

The final display refinements reproduced the same eight outputs offline. The camera has not recalled these temporary edits. The trial tested card content, the app and recovery. It did not test clip quality or the effective settings during recording.

Offline checks used 425 archived inputs (261 Photo, 107 Movie, 57 S&Q), including the 80 original samples and 104 later returns. Each was checked for unchanged re-encoding, local save, a same-type edit, decoded output and transfer checks both ways. The archive is private. Run [the generated cases](../tests/mapped.cjs) with `node tests/mapped.cjs` to exercise the public fixtures.

## Memory type conversion

The [generated cases](../tests/conversion.cjs) cover every direction across M1–M4, missing and altered templates, conflicting selectors, invalid outputs, restore provenance and isolation from static assets. The [Chrome workflow](../tests/standalone-ui.cjs) uses browser-private files for cancellation, single and mixed writes, restored bytes and status checks.

A private offline pass compiled both alternate types for each of 425 inputs. All 850 results decoded with the requested type, passed reconstruction and produced no further writable differences on re-review. Manual settings stayed separate. Those checks establish file behavior only.

### 1 January 2027 · First camera trial

The camera owner reported eight passes on one α7 III running firmware 4.04 in NTSC mode. Each direction had one example. Two unchanged Photo memories served as controls.

| Slot | Conversion | Recall checklist | Result |
| --- | --- | --- | --- |
| A1 | Photo → Movie | XAVC S 4K, 24p 100M, audio level 14, Zone | Pass |
| A2 | Photo → S&Q | 30p playback, 120 fps capture, Center | Pass |
| A3 | Movie → Photo | P, JPEG Extra Fine, Single, Daylight, ISO Auto Min. SS 1/60 | Pass |
| A4 | S&Q → Photo | A, RAW + JPEG Extra Fine, Continuous Mid, Cloudy, ISO Auto Min. SS 1/125 | Pass |
| B1 | Movie → S&Q | 24p playback, 8 fps capture, Zone | Pass |
| B2 | S&Q → Movie | XAVC S HD, 60p 50M, audio level 22, Center | Pass |
| B3 | Unchanged Photo | RAW + JPEG, Night Scene | Pass |
| B4 | Unchanged Photo | RAW + JPEG, Light | Pass |

All eight slots started as Photo. We first staged Movie in A3 and B1 and S&Q in A4 and B2. We verified those intermediate files on the computer. The camera checks covered the final memories only.

Chrome ran **Write all** on private copies. A separate guarded Mac tool wrote the files to the cards and verified each write. Before ejection, all eight files matched Chrome’s output byte for byte. Only the six conversion targets changed across 361 tracked entries. This trial did not exercise Chrome’s native SD card permissions or test recorded clips.
