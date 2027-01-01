# Change log

## Unreleased

- Record [eight camera recall passes](docs/WRITE-TESTS.md#memory-type-conversion) covering all six directions between Photo, Movie and S&Q plus two unchanged controls.

- Show the requested camera adjustments in single-slot and Write all confirmations. Group equal values by slot and move exposure compensation to Advanced.

- Edit and save Photo, Movie and S&Q setups together. The personal writer can convert existing slots in all six directions using a private template pack. Require confirmation for each conversion operation and support exact restoration from the paired backup. Keep the standard build read-only on cards and missing-memory templates photo-only.
- Use the fixed shutter command, all four burst rates, extended ISO controls, 13 NTSC recording settings, 23 S&Q pairs, Movie audio and linked stabilization fields. Distinguish inferred choices, unavailable values and manual camera actions. Fix the active white balance summary and ambiguous stills focus.
- Check the [mixed-card writer](docs/WRITE-TESTS.md#mixed-card-writer) against eight slots, restore originals and exercise archived profiles, conflicts and older backups.

### Earlier milestones

- Save an unnamed memory as a new shooting setup or update an existing one. Named setups can apply their settings to another setup. Preview differences, keep missing values and restore earlier settings as a new version. Only the source column follows the new save. Workspace formats 12 and 13 preserve the previous setup hint. Card writes remain separate.

- Recognize the camera-saved Auto ISO ceiling of 12800 and 1/60 s threshold in the offline viewer. Allow those values and f/4.5 in eligible stills transfers. Keep fixed shutter changes manual. Add exact-byte, restore, mode and offline browser tests.

- Verify six additional isolated video edits on two test cards, preserving the earlier two controls. Both browser builds still block video writes. Camera and footage checks are pending.

- Add an isolated Node trial for S&Q AF drive and Movie Picture Profile selection. Two physical slot edits passed readback. Camera recall and clip tests remain pending. Both apps keep video read-only.

- Identify Movie and S&Q memories before interpreting exposure or focus. Show read-only video columns, retained settings and raw codes in the manager, with mixed-file comparison in the standalone viewer.
- Require the stills type and cleared S&Q flag for editable settings, templates and changed transfers. Preserve all intact originals in backups. Refuse changed transfers to or from protected files, even during recovery.
- Add generated cases covering the 24 S&Q pairs, corrupt files, disagreement between stored values, mixed cards and offline draft preservation.

- Organize Library around Memory sets, Shooting setups, Looks and Cards & backups. Compare active looks in List, preview PP banks and recipe settings in Grid and trace saved uses in the inspector.
- Pick a look in each memory header. Browse saved PP sets before selecting a numbered bank, or apply a Creative Style recipe. Keep existing local versions, undo history and archive formats.
- Separate shooting and look controls in the table. Video settings show a planned outline only. No changes to card permissions, encoding or field eligibility.

- Browse saved memory packages, shooting profiles, card records, PP banks, Creative Style looks, starters and retained work in one Library. List and Grid share search, filters and a details pane.
- Inspect saved revisions and local changes before opening an editor. Copy the selected snapshot, assign a profile to one slot or load a partial package while preserving other positions.
- Save reusable Creative Style looks, preview changes and undo local applications. Full backups include custom looks and new favorites when used. See [archive compatibility](docs/MANAGER.md#library-backups).

- Keep the SD card arrows visible in narrow memory columns. Closing a color picker now uses a DOM-specific operation so the standalone file safety check can scan the entire bundle without an exception.

- Rename, copy, archive and restore memory packages from the Memory Manager menu. Archiving keeps current edits on screen.

- Use the profile picker for memory packages, with four slot colors per package. **New package** always starts from defaults.

- Bring named memory sets back as **Memory packages** in the grid. Add a four-color strip, package Save and recall, Read all with one undo step, and Write all with a single confirmation in the personal writer. Global status buttons reflect the current package and card. Individual column controls remain available.

- Show green **Loaded** alongside **Written** when a column matches the writable settings on the connected card. Both buttons become available again after a writable edit.

- Keep **Written** green when all writable settings match. Show manual camera reminders in the amber notification and beside the affected settings. Move write and restore results to a 12-second bottom notification with **Details** and **×**.

- **Read** loads one column and checks for unsaved changes before replacing it. Matching settings keep their local names, colors and package assignments. White balance reminders appear in the bottom notification.

- Each personal **Write** button now targets only its own memory. A single prompt names the card and slot. Choose **Don’t show this message again** for one-click writes after a verified save. Matching slots need no prompt. Backups, readback and separate restore and recovery reviews stay in place.

- Center the card selector and dropdown. Keep the connection indicator fixed on the right and card names in alphabetical order when switching. Show the disconnect button beside the active card in the dropdown.

- Show the memory folder path on hover over the card name. Keep **+ Connect SD card** inside the card dropdown and remove the separate + button.

- Use **My cards** to switch among connected card profiles and **+** to connect another card. Open **Backups → Advanced card manager** for offline editing, card names and colors, disconnecting, history and forgetting cards.

- Move draft and backup status to the bottom of the sidebar and remove the personal writer label from the top bar. Show save and backup progress immediately for at least half a second, with errors taking priority.

- Move notifications to the bottom of the window and add a dismiss button. Keep card controls steady during draft saves, backups and permission changes.

- Put a color picker and package menu on each Picture Profiles tab. Keep the Picture Profiles heading and Save in the fixed grid corner. Keep expanded navigation above both editors.

- Start Picture Profiles with package tabs and a compact toolbar. Keep PP labels and resets in the grid.

- Remove the recurring card selection tip from Memory Manager.

- Show Saved for unchanged Picture Profile packages. Update Save as you type a name or edit any of the ten looks.

- Connect with view access in the personal manager. Show current card permissions separately from backup status. Request card edits at final confirmation only when needed and keep a readable card connected after a declined request.
- Verify native view and edit prompts, denial and an exact M1 write and restore on a disposable card.
- Move the Memory Manager title and view controls into the grid. Choose a color when naming a profile. Show Saved on unchanged columns and enable Save again after an edit.

- Pair a computer backup folder while the SD card stays inserted. Continue directly to the editor or missing-memory review. Keep physical separation testing optional. Preserve the verified archive requirement, existing pairings and memory file boundaries.
- Document the personal writer’s Stage 8 disposable-card check and why backup pairing asks you to remove the card.
- Start in Memory Manager with optional guides, a first-save workspace download, browser-local tips and a visible backup status. Archive profiles and packages with Undo.
- Continue a disconnected Read in the requested slot. Recheck backup access before card operations. Preserve form choices when permission pauses and require fresh review after reconnection. Show verified personal results in the editor and keep diagnostic records expandable.
- Add first-use, transfer, interrupted permission and all-slot Read regressions using isolated Chrome storage. Camera mappings and write scope are unchanged.

- Bring single-selection card setup, optional registration and multiple-card management to the regular personal launcher. Load validated private inputs locally. Describe unnamed drafts during setup and identify differing drafts after restore. Keep the standard manager read-only for cards.

- Record the full manager trial on a disposable card, including setup from saved and unsaved profiles, registration, recognition, a reversible M1 change and successful in-camera recall after power cycling. Document draft behavior after restoring a card file.

- Integrate missing-memory setup, independent snapshot checks, recovery, optional registration and private Creative Style previews into an isolated full manager trial. Keep both regular launchers unchanged in scope. Record the successful return of Round K.

- Add isolated Round K initialization for an already camera-formatted card. Check the observed Sony layout, create only the two missing memory folders and four slot files, and verify readback. Record the successful return of Round J.

- Add a separate Round J browser trial for a card containing only M1. Check the original and three Mac templates before review, create only absent M2–M4 files, and verify all four. Record the physical file checks.

- Add optional PROFILE-MANAGER.TXT registration to the isolated directory trial. Provide card names, colors, offline drafts, verified history and device-specific recovery checks. Include saved cards in version 9 workspace archives. Keep registration out of both existing launchers.

- Rehearse a single directory connection for reading, writing and restoring four memories. Keep the wider browser grant isolated from the personal launcher until hardware qualification.

- Add an opt-in personal SD writer on a separate loopback origin and a generated-file Chrome rehearsal. Preserve standard build isolation, per-file approval, independent backup verification and recovery. Record Round F camera results.

- Keep both verified PRIVATE spellings for the current trial connection. Recheck file identity throughout review and commit. Record Round E restoration and native read-only picker results.

- Support the lowercase private folder when reading from a card root. Record the Round D camera and return checks. Add a read-only M1 check before ejection and an optional parent-folder check in the isolated trial. Keep per-file identity, approval, backup and review requirements.

- Record four successful camera checks and byte-exact readback in Round B. Add Round C's isolated offline candidate with verified backup pairing, explicit handling for retained file grants, recovery after restart and pairing-specific restore eligibility. Keep the ordinary release read-only for card files.

- Add isolated multi-slot review, backup verification, per-file permission checks, one confirmation, sequential readback and guided recovery. Exercise all 15 nonempty selections in both directions and interrupt Chrome between close and readback. Record the camera result for the supervised M4 edit. The normal manager still has no physical writer.

- Verify camera recall of centered and A3 Auto WB on M4 with macOS metadata present. Add an isolated Memory Manager test for a single M4 adjustment, scoped permission, confirmation, readback and recovery. The six release assets are unchanged.

- Record the disposable M4 write and restore, exact memory readback and persistent macOS metadata. Physical writes remain disabled in the app.

- Document picker cancellation and two aborted browser streams on a disposable ExFAT card. No release code changed.

- Warn about other memory editors before proposed writes and restores. Name the changed slot, disconnect a stale source and retain drafts. Test that a conflict also stops later slots in the isolated writer.

- Add browser-private stream interruption tests with IndexedDB recovery, concurrent browser writers, checksum-valid competing edits and stale recovery decisions. Document the outside edit lost in two Mac tests. Physical card writes remain disabled.

- Let the read-only picker follow the known memory path from the card or any folder on that path. Show where the connection starts and reject known photo folders.
- Model Chrome’s separate file permission in the excluded test writer. Verify both handles, require a new file selection for restore, and stop on permission loss or wider grants. Physical writes remain disabled.

- Recognize the lowercase `private` root returned by Chrome on macOS for read-only card selection. Keep exact child names, checksums and slot checks.

- Start with the personal workspace and no selected card. Isolate the simulator in a test-only build. Keep physical installation and rollback disabled.
- Add read-only slot and same-slot restore previews, verified four-file backups, original-file export and an explicit recheck. Restrict Gamma and Color Mode validation to selected banks during transfer review.
- Exercise a separately excluded file writer with per-file authorization, backup proof, one-use confirmation, interrupted recovery and independent disposable fixture checks.

- Add optional automatic folder backups under Backups and Settings. Maintain a verified workspace JSON file, report permission and integrity failures, and support recovery through Import archive. Keep camera access read-only.

- Keep Save, Read and Write in each memory header while scrolling. Group New profile, Rename, Create a copy and Archive or Restore in a small menu beside the color. Empty columns offer New profile directly.

- Rename a shooting profile across assigned memories and saved versions in one step. Undo and Redo preserve slot edits. Larger two-line selectors and two rows of controls make room for longer names and profile actions. Keep profile colors visible during editing and remove the orange highlight on the last column touched.

- Create an independent shooting profile from a loaded column, with an editable numbered name, current edits, color, assigned package and active look. Verify the copy through the same checksum checks as Save profile.

- Archive and restore named shooting profiles directly in Memory Manager. Keep pinned versions, edits, colors and Picture Profile packages. Support Undo and Redo.

- Pick from 12 colors and 12 gradients in a shared swatch box for shooting profiles and Picture Profile packages. Keep existing custom colors and mark other colors in use. Exports with gradients use version 8.

- Keep Copy available beside Paste across all ten looks and show a check mark for each pasted destination.
- Archive and restore package tabs with their edits, colors and saved versions. Preserve existing memory assignments. Workspace exports containing archived tabs use version 7.

- Show metering mode, RAW file type, aspect ratio and white balance temperature in Basic. Hide unavailable settings and choices per memory in Basic. Keep stored values and mark the affected cells in Advanced.

- Paste a numbered copy of the look name with all 25 parameters. Undo restores the prior name and values together.
- Select Basic or Advanced separately in each expandable section. Blue plus signs identify advanced-only rows or individual cells. Keep the two page-wide shortcuts.

- Duplicate a full Picture Profiles tab under a suggested or custom name. Keep draft changes, look names, tab color and independent saves.
- Copy a PP column’s 25 values across tabs, undo each paste independently. Physical writing remains disabled.

- Expand focus mode names, distinguish manual-only fields from camera readings, and label missing values by cause.
- Combine named styles and Boxes 1–6 in the manager. Highlight the active adjustments and verify both copies of the selected base on edits.
- Allow independent opt-in editing of inactive settings in six expanded sections. Keep physical SD writes disabled.

- Add Spot and Entire Screen Avg. metering to the manager and viewer. Activate size and point only for Spot. Keep focus coordinates intact.
- Verify stored metering during Save. Upgrade local drafts and older archives to support the new fields. Export version 6.
- Reproduce all four Round 57 camera saves in memory and check 228 archived files. Physical SD writing stays disabled.

- Confirm Multi, Center and Highlight and decode Face priority in Multi separately. Preserve inactive face priority in local profiles. Simulated changes apply the toggle only in Multi.
- Check both settings during Save and add a separate viewer row for the stored toggle. Verify 224 archived memories. Physical writes remain disabled.

- Confirm Flexible Spot S with an isolated size comparison. Allow all three sizes in simulation and preserve legacy training data.
- Correct the former temperature label to stored focus coordinates in the viewer. Keep position out of profile settings and matching. Preserve destination coordinates in simulation.
- Verify the private viewer against 220 backups. Physical writing remains disabled.

- Separate the three active focus area bytes from the three Flexible Spot size bytes. Preserve `0x01DD`. Add Zone, Expand Flexible Spot and Large, with Small available locally pending verification.
- Preserve inactive PP combinations during local shooting-profile saves with a warning. Keep active-look, package and transfer validation.
- Extend private regression coverage to 216 backups. Confirm retained white balance adjustments on the camera. Physical writing stays disabled.

- Confirm Auto ISO maximum 16000 and Flexible Spot: M. Leave conflicting focus codes unspecified.
- Add the eight Round 53 fractional shifts for Daylight, Shade, Custom 1 and C.Temp./Filter to simulated transfers. Continue to keep untested values manual.
- Verify the private viewer against 212 backups. Keep the browser source read-only.

- Correct white balance decoding across 15 presets. Store whole steps and signed fractional remainders separately for Save checks and simulation. Only six tested fractional settings qualify for simulation.
- Recognize Auto ISO maximum code 33 as an inferred 16000. An unknown upper bound no longer blocks a local profile save as if it were zero.
- Expand the private regression set to 208 archived profiles. The public tests use synthetic inputs. Physical writes remain disabled.

- Add a session-only PRIVATE folder selector across pages. Validate each memory before loading it. Keep physical writing disabled.
- Edit inactive white balance presets and retain half-step Amber/Blue and quarter-step Green/Magenta values locally. Label provisional camera-file interpretations and keep unverified changes manual.

- Verify the Sony checksums in memory on profile and package save, then compare the saved record read back from browser storage.
- Offer Save and continue, continue without saving, or Cancel before replacing or writing an edited memory. Keep separate confirmation for simulated writes.
- Track verified slot state across reloads. Show Loaded, Current or a review of differences. Restore transfer controls when the settings change.

- Edit PP1–PP10 as one package per colored tab. Use **+** to start from factory settings. Keep Read and Write in Memory Manager.
- Show the assigned colors in both the shooting profile and PP package dropdowns in Chrome.
- Preserve multiple editing drafts across tab changes, offline restarts and version 5 workspace backups. Versions 1–4 still import.
- Handle Save on the first click after editing a package or look name.

- Show SD card arrows pointing out for Read and in for Write on M1–M4, including in compact desktop windows. Both actions remain simulated.

- Simplify Memory Manager to four independent columns. Select, create and save a shooting profile in place. Keep only package and active look selection in the Picture Profile section.
- Replace illustrations with local profile colors. Version 4 exports preserve colors and unnamed drafts. Versions 1–3 remain readable.
- Give each column its own simulated Read and Write actions. Restore a name only on one exact saved settings match. Leave physical reads and writes disabled.
- Keep detailed PP1–PP10 edits in Picture Profiles. Hide the standalone shooting library, sets, comparisons and column menus. Keep previous data and test those workflows separately.

### Earlier desktop previews

- Start from an empty memory, save directly into it and build a named A/S pair from current edits.
- Distinguish factory banks from recipes. Preview shared label changes, switch favorite looks and open the assigned package version.
- Compare variations from a shared reference, preview retained edits and reveal differences in hidden controls.
- Separate draft and ready sets, support repairs, resolve duplicate names, preserve the previous version and resume a pending load after saving.
- Show manual camera steps before and after simulated readback. Summarize skipped, interrupted and completed operations with backup coverage.
- Display the build and waiting offline update. Read v1 and v2 exports and save v3 archives. Camera mappings and physical access remain unchanged.

- Edit M1–M4 in aligned columns with expandable sections, row copy and difference filters.
- Add a versioned ten-bank Picture Profile editor with local names, comparison, copy, reset and per-memory edits.
- Include the package and active look by default on shooting profile save and load. Support shooting-only profiles and version 1 archive imports.

- Separate reading evidence from the proposed setting.

- Verify offline assets, recovery boundaries and competing edits.

- Connect the manager, offline drafts and simulated recovery.

- Add complete draft settings, pinned profiles and portable backups.

- Isolate the offline shell and reader boundary.

### Repository maintenance

- Added a contribution guide and a verification checklist for future updates.
- Reserved the manager source directory. Hosting remains disabled.

### Initial public research snapshot

- Published the offline read-only viewer, JavaScript decoder, 380-row field map and PP reset reference.
- Included the historical application source and isolated its archive-dependent build.
- Checked the decoder locally against 204 archived profiles. Public tests use synthetic data.
- Documented the M4 File error, corrected check values and the unresolved shutter recall in the development journal.
