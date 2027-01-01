# Use the desktop Profile Manager

Run `node tools/build-manager.cjs` and `node tools/preview.cjs` from the repository root with Node 22 or later. Open http://127.0.0.1:47831/ in desktop Chrome. The manager opens the personal library with no selected card. SD card writes and direct camera control are disabled.

## Mixed memories

1. Connect your card with view access. Choose **Read** for a slot or **Read all** to bring its contents into the table. Check **Memory type** before editing. You can also prepare a local setup without a card.
2. For **Movie**, choose a format and recording setting together. Check audio, proxy, focus and stabilization under the relevant sections. When recording audio is off, the previous level can still be stored. For **S&Q**, choose playback first and then capture. At 120 fps capture and 30p playback, one second of shooting produces four seconds of footage. S&Q has no recorded audio.
3. Use **Save** for the library. In the personal build, **Write** applies the supported changes to the matching slot. You can write a mix of memory types together. With [conversion templates](#changing-memory-type), choose the new type directly. Reading again would reload the old type. New-card initialization still uses photo templates.
4. Use **View card settings** for a separate inspection of the source and **Show codes** for stored values. Unknown or conflicting types stay protected. A retained setting can differ from what applies when shooting. Automatic exposure, lens limits and manual adjustments need a check on the camera.

### Changing memory type

Choose **Memory type** in a column, edit the new settings, then use **Write** or **Write all**. Switching the dropdown only changes your draft. Skip **Read** after switching types because it reloads the version on the card. The [camera trial](WRITE-TESTS.md#memory-type-conversion) covered all six directions. A type change always shows the slot and direction for confirmation, even when routine single-slot confirmations are hidden. Cancel keeps your draft.

The writer carries over supported shared choices, preserves the card’s mapped Picture Profile banks and white balance shifts before applying edits, and fills newly available empty controls with defaults. Unmapped settings can change because the destination type supplies the base file. Check the listed manual settings and verify recall before relying on a conversion. To undo a write exactly, use **Backups** and select the original snapshot for the paired card. Switching types again creates a fresh conversion.

**Private build setup for developers** · Use three separate local folders of validated camera originals from your own α7 III, firmware 4.04 NTSC. Each must contain CAMPRO01.DAT through CAMPRO04.DAT of one type with successful recall. Confirm provenance independently. Run the preparation command once, with folders ordered Photo, Movie, S&Q.

```sh
node tools/conversion.cjs "$PHOTO_FOLDER" "$MOVIE_FOLDER" "$SQ_FOLDER"
npm run personal
```

Keep `private/conversion.json` local. The launcher verifies all twelve templates before serving the personal app. Missing pack means same-type writes only. Invalid packs stop launch. The ordinary static build contains no camera templates. See [conversion checks](WRITE-TESTS.md#memory-type-conversion).

Hover over shutter, ISO, Auto ISO limits and audio level to check for inferred values. A **Manual** label means the request needs camera input. For an older setup, read the card again to fill in newly decoded settings.

The [map](FIELDS.md#video-memories) covers firmware 4.04 in NTSC mode. The file alone cannot establish the region or firmware. Keep originals and check important settings on the camera before a shoot. The [offline viewer](../viewer.html) and standard browser build cannot write cards.

## Unified Library

Choose **Library** in the sidebar. Memory Manager remains the starting screen. List opens with memory sets expanded as a group. Use the arrow on a set to see M1–M4, or select a row to inspect it on the right. Grid shows the same collection with four position summaries on each memory set. Switch views without closing the selection. Use **Back** inside the pane to retrace a link, or Escape to close the pane.

- **Memory sets** contains saved M1–M4 assignments. A working copy can have different edits from the saved set.
- **Shooting setups** contains saved setups and scenario templates. A setup includes its current look.
- **Looks** groups Creative Style recipes, Picture Profile sets and factory defaults. Each PP set contains ten named banks. Grid previews three. Choose Details for all ten.
- **Cards & backups** leads to local assignments, card captures and workspace recovery. Earlier work appears when older records are available.

### Slot look picker

In **Memory Manager**, choose a setup and open the second selector in that slot. **Creative Style** lists your recipes and any supplied recipes. A custom recipe updates the draft, including its white balance and dynamic range settings, and switches off Picture Profile and Picture Effect. Supplied recipes in the personal build retain a preview. If multiple recipes match the draft, the selector shows its camera style. The picker marks matching recipes. **Browse Looks** opens the corresponding Library category.

Choose **Picture Profile**, browse a saved set, then select PP1–PP10. Changing sets inside the picker previews the choices. Escape cancels. Choosing a bank applies the set and active number together to that column. Choose **Picture Profile off** to keep the stored banks. Use **Undo** to reverse the local change. Saving a setup or writing to a card remains separate.

The table groups exposure, focus, drive and image quality under **Shooting settings**. **Look settings** covers white balance, Picture Profile, Creative Style, DRO / Auto HDR and Picture Effect. The detailed PP set row still lets you change the stored set while keeping the active number. For [mixed memories](#mixed-memories), recording controls appear in the relevant columns.

### Find a saved setup

1. Search for a set, shooting setup, look, slot or bank. The type filter can narrow a search to **Individual Picture Profiles** or **Slots**. A search for PP1 excludes PP10. Use **Include archived** to search hidden items too.
2. Select the right parent. Two sets can each have a PP2 called Vintage Warm. **Used in** follows stored references. **Same settings** is a value comparison. It cannot establish where a look came from.
3. Check the saved version. If a slot uses v3 and v5 is available, opening the slot keeps v3. Inspect slot changes and earlier saves before deciding what to reuse. The application retains one previous memory set save when available.
4. Choose **Open in Memory Manager** to load a set. Empty positions keep the current columns. For an individual setup, choose **Assign to a slot**, review its destination and decide whether to include any slot edits. Cancel a replacement to keep unsaved work. Undo reverses a completed load.
5. Open a current PP bank in **Picture Profiles**. A historical or embedded bank can be copied as a new ten-bank set. Renaming a PP set edits its tab draft. Save it in Picture Profiles to make a new version.

Use the item menu for the actions that apply to that selection. Archive hides a saved item. **Archived** lets you restore it without loading it. A star adds a favorite. **Recent** holds up to 30 explicit openings and saves in this browser. Clear recent removes those shortcuts. **Drafts** includes working assignments and parked edits. Older comparison and studio records can be inspected and included in a workspace export.

### Keep a Creative Style recipe

Select a shooting setup or a populated slot with Picture Profile and Picture Effect off. Choose **Save as Creative Style recipe** from its menu, check the listed fields and give it a name. A look stores the selected named style or box and its base, applicable adjustments, current white balance preset and shifts, temperature when applicable and the selected dynamic range settings. Custom white balance measurements remain in the camera.

Choose **Apply to a slot** on a look, select a populated column and review the differences. Turning off a PP or effect appears in the preview. Only the listed values change in the local draft. RAW stays RAW. If a setting requires a manual check, use the regular transfer review before relying on it. Use Undo to reverse the application. Supplied recipes appear only when available. User copies retain their own settings.

### Card evidence and backups

A card entry shows local assignments, including offline edits. An available last verified view uses a linked local backup whose four hashes match the recorded card hashes. It describes a past capture. Read the card in Memory Manager to see what is there now. **Manage cards** and **View backups** lead to the existing tools. No Library action writes camera files. Physical changes still go through the personal writer.

### Library backups

Full workspace exports and linked computer-folder backups can include favorites and custom looks. A workspace with a remembered pre-import setup uses version 12, or 13 with a card directory. Without that hint, Library additions use version 10 or 11. Simpler workspaces keep their earlier format. Older apps cannot open newer formats. Use the current personal build for a card-bearing archive. View preferences, recent activity, folder permissions and search text stay out of exports.

Export the full workspace to move a collection between computers. Merge keeps local assignments by default. Replacement requires confirmation and creates a safety copy. Individual shooting setup exports cover one revision. They do not carry an entire set or its history.

## First visit and recovery

You can edit without a card. **New setup** opens the first available column. **Read from card** lets you choose a slot. **Restore a backup** brings in work from another browser. Canceling setup leaves your drafts alone. **Help → Show setup tips again** brings back the shortcuts.

- Brief updates appear at the bottom of the window. Select **×** to dismiss one early.
- The bottom of the sidebar shows draft and backup status. Select the backup line to open **Backups**. Each progress message stays visible for at least half a second unless an error needs attention.
- **Saved in browser** means this browser has your draft. **Save** gives it a place in the local library. Selecting another tab or changing browsers does not sync libraries. Archive is reversible through Undo or Archived. Existing assignments keep their settings.
- **Browser only** means there is no linked automatic backup. **Backups → Download a backup** saves a portable workspace. Check Downloads and keep that file away from camera media. A download doesn't prove that automatic backups are working.
- **Last checked** records the most recent verification of the linked copy, even if no file changed. **Backup paused** means newer edits may exist only in the browser. Reconnect the original folder. A changed file requires review. A new folder requires new verification.
- To switch computers, download the workspace on the original computer. Restore it on the new computer before setting up a backup folder. Merge keeps existing work and offers incoming assignments individually. Replacement requires a verified local safety copy. Card restore eligibility and access permissions do not transfer.
- The app remembers setup choices in a separate browser database record. Resetting tips leaves library data, undo history and permissions alone. A different address, browser profile or cleared site data can look like a first visit.
- **Read M1** loads just M1 from the connected card. If you need to connect first, the read continues once the card is verified. Each registered card keeps its own drafts. A matching column keeps its name, color and Picture Profile assignment. If the new settings would replace unsaved edits, choose **Save and read**, **Read without saving** or **Cancel**. The app checks the file again before replacing the column. Reading never writes to the card.
- The personal launcher checks backup access before registration and review. **Reconnect backup** checks the original card and folder again. Restoring permission returns you to your choices. Review again before committing. An uncertain write requires checking the original card. Never unplug during a write.
- Check the card name in the header and use **Write** in the column you want to replace. After a write or restore, a notification appears at the bottom for 12 seconds. Choose **Details** for verified settings, backup information and camera checks, or **×** to dismiss it early. Eject through Finder before removing the card. Check recall separately on the camera.

## Personal SD writer

Run `npm run personal` from this repository with Node 22+ and keep the process open. Visit http://127.0.0.1:47832/ in a regular Google Chrome 159.0.8154.113 tab on macOS 27.0.1. Check the address and wait for **Offline ready** in the sidebar. Other versions, origins and installed app windows fail the write check. Requalify after updates. The server serves only six in-memory assets on loopback. Stopping it does not revoke permissions or clear the offline copy. Close the tab and remove Chrome permissions when finished.

This update keeps the same 47832 workspace and the existing verified Mac backup folder. Wait for **Saved in browser**, close all older tabs for this address and reopen it if Chrome shows an update. Keep site data. A registration created on the isolated 47834 trial is separate. Choose **Link this card** to recognize its existing ID in the regular workspace. The file stays unchanged. Export and merge setups between origins as needed. Browser grants and restore authority stay local.

1. Back up photos separately and close other card tools. Choose **My cards → + Connect SD card** and select the card itself once. The picker asks for view access. An existing Chrome edit grant can still apply to the entire selection, including photos. The app follows the Sony memory path, checks model metadata during setup and uses a single optional ID file. It has no photo editor, delete or format command. For narrower access to existing memories, choose the 7M3N folder. Registration and initialization require the whole card.
2. On first use, **leave the card inserted**. Use **Choose backup folder** in Memory Manager or Backups. Select a dedicated folder on your computer, for example a new folder in Documents. Check its name, choose **Enable backup** and allow Chrome to save changes. The app reads the saved copy and continues with the connected card. Existing valid pairings still work.
3. A complete card opens the manager. Choose **Use once** or [register it](#registered-cards). For an incomplete card see [missing memories](#set-up-missing-memories). On a clean checkout without private templates, register missing slots in the camera first.
4. **Read** loads a slot. **Save** changes the local library. **Write** applies that column’s current draft only to its matching slot, including the active Picture Profile. Other slots and inactive Picture Profiles stay as they are. You can write a draft without saving it as a named setup. If the writable settings match, no file is written. Check the result for any manual adjustments. Keep the card inserted until readback finishes. Eject safely before checking recall in camera.
5. The first write asks you to confirm the slot and card. Check **Don’t show this message again** and complete a verified write to use one click for future column writes on any card in this browser at this address. Canceling or declining permission keeps the prompt. **Settings → Show setup tips again** restores it. Each write still checks the card, backs up all four originals and verifies the result. Restores, setup, recovery and reconnecting a paused backup still require attention.
6. After interruption, reconnect the same card to review recovery. Restore only from a verified paired snapshot. Captures made before registration stay available for export. A restore leaves local drafts intact. The result lists restored slots with known differences. Save edits you want to keep before using **Read** in those columns.

In the personal writer, **Loaded** and **Written** turn green and become inactive when the column matches the writable settings in the last verified copy of this card slot. Editing a writable setting brings back **Read** and **Write**. Undoing that edit restores both green indicators. If a setting needs attention on the camera, the write notification turns amber and the field shows **Manual**. Select **Details** for the list. Both indicators stay green. **Saved** refers to the library. If you edit the card elsewhere, reconnect it to refresh the comparison.

The header shows **No card connected**, **Connected · Read only** or **Connected · Editing allowed**. It reflects Chrome’s permission for the selected folder. The manager checks permissions on connection and when focus returns. The backup indicator reports the computer folder separately. A green dot alone never authorizes an operation.

Reading, linking an existing ID, reviewing changes and copying the originals to a backup only need view access on the card. Chrome can ask to edit the computer backup folder independently. When you write, restore, create missing slots or register a new ID, the manager requests edit permission on the same card selection if needed. Declining stops that operation. You can keep reading while view access remains available. If Chrome blocks a later request, review the site’s file permissions and start a fresh review.

Chrome may ask for access again. Disconnecting in the app does not revoke its permissions. An external edit, power failure or identical-path card swap can defeat the last check. Multiple writes can stop partway. See [test limits](WRITE-TESTS.md#round-n).

### Where to keep your backup

Choose the top level of the card for initial pairing. A folder like PRIVATE does not let the browser check other folders on that card. The manager rejects the selected card, folders inside it, its parent folders and known camera directories. It accepts a dedicated folder containing only app backups or an empty folder. A new pairing creates a new file. A synced folder can copy that unencrypted file to your storage provider.

Chrome can compare folder relationships. It cannot reliably identify physical drives. Keep backups off **all** memory cards, including other cards in another reader. If automatic backups pause, check the folder or reconnect it before starting a new review. A separate verified backup remains mandatory for card changes.

**Optional backup check** is under **Backups → Automatic folder backup** when a complete card is connected at its top level. Start with the card inserted. Follow the prompt to safely eject and remove it, then choose **Check backup**. The app reads the saved workspace again without the card. Reconnect afterward if you want to keep editing the card. Normal setup skips this check.

## Set up missing memories

Keep a verified folder of four stills originals on the Mac, with one CAMPRO file of each number. Prepare the private input once with `node tools/integrated.cjs prepare "/path/to/verified-originals"`. An optional final argument is a private Markdown file with a fenced JSON array of named Creative Style patches. The preparer removes capture time, rebuilds checksums and validates each slot. Opaque bytes and personal settings remain sensitive. Protect the ignored `private/setup.json` and browser data. The application needs no source folder selection at run time.

Restart the personal launcher after preparing the file. A missing file leaves complete-card tools available. A malformed input stops launch. The private app and its offline cache contain your templates and optional pack. Keep this origin local. Never publish the generated assets.

1. Set up the four columns. Open the look selector and choose **Creative Style** to preview a supplied recipe when a pack is installed. Apply and use Undo as needed. Save to retain the named setup. A RAW-only draft stays RAW. Unnamed drafts show a matching look or a summary of current settings. Check the output and skipped settings before confirming.
2. Choose **My cards → + Connect SD card** and select the whole volume. Chrome grants broad access. The app checks the Sony layout, model metadata, card ID and existing slots. Setup requires the whole volume. A complete card goes to the existing manager.
3. If prompted, choose a backup folder on your computer with the card still connected. The manager verifies a snapshot and returns to the setup choices without creating any memories. An empty or partial card offers current drafts or a previously captured local backup. An unassigned column uses the corresponding private template. Review preserved slots and all omissions. Additional PP banks require explicit inclusion.
4. Close other programs using the card. Confirm only the missing slots. Setup may create SETTING and 7M3N. Wait for readback before ejecting. An interrupted operation requires inspection and a new review. A damaged or unexpected file blocks setup. Keep backups and check the card on camera.
5. Choose **Use once** or **Remember this card** after verification. Registration is separate. Formatting removes the ID. If a card comes back without one, deliberately choose the source of any restore and register it again. Never infer identity from a volume name.

## Integrated setup candidate

The [Round M hardware trial](WRITE-TESTS.md#round-m) used a separate two-hour session on port 47834. Personal use now runs on 47832. With Playwright and the qualified Mac Chrome version, stop the launcher before running `npm run test:personal` with generated files. `npm run test:directory` and `npm run test:setup` exercise the isolated test builds. Tests replace the pickers and need no physical card. Never install generated fixtures on a camera.

## Registered cards

Registration is optional in the personal manager. The standard manager and offline viewer cannot create identification files.

1. Choose **My cards → + Connect SD card** and select the whole card. For first use complete **Choose backup folder** with the card inserted. The app must find all four valid α7 III memories.
2. Choose **Use once** to skip registration. The app cannot identify a card from a subfolder alone. Choose **Remember this card** to create a small root file after the app verifies a fresh backup. Name it, choose a color, choose the starting drafts and confirm. A valid existing marker offers **Link this card** without rewriting the file.
3. Open **My cards** in the center of the header to switch between registered cards connected in this tab. The list stays alphabetical as the **Active** label moves. Check the connection and permission status to the right. Select **×** in the **Active** row to disconnect that card. Other connected cards stay available in the list. Hover over the selected card’s name to see the full memory folder path. Click the name and choose **+ Connect SD card** to add another card through Chrome. The app checks its ID and four memories when you switch. Only the active card can receive a write. Switching never writes to a card.
4. Use **Backups → Advanced card manager** to rename, recolor, disconnect, inspect backup history, forget a record or edit drafts offline. Each card keeps its four assignments. Shooting setups and Picture Profile sets remain shared. Switching preserves drafts and starts a new undo history. Offline selection disconnects the current target.
5. Reopen a card to verify its ID and all four current memories. The last active card can reopen on reload if access persists and the files match. If settings differ, review the physical card. Keep your drafts, replace the changed slots after confirmation, or use a copy once with separate restore eligibility. An interrupted operation locks switching until recovery on its original target.
6. **Forget locally** removes the record and drafts. It preserves the marker and archived backups. After formatting in the camera, set up missing memories in the app or camera, then register a new ID. You can copy the old drafts. Review any proposed changes separately.

Workspace export and automatic Mac backup include card names, colors, assignments, last verified digests and snapshot references in format 9. Import these archives in a compatible personal build. Merge retains existing local card drafts. Importing cannot grant permissions or restore authority. Selecting the root gives the site edit permission for the whole selection. Close other editors and maintain independent photo backups. See [registration constraints](WRITE-TESTS.md#registration).

## Read a memory folder

These instructions apply to the standard read-only manager on port 47831.

1. Choose **Select card**. Select **PRIVATE** on your SD card for narrower access. Chrome can read the entire folder you choose. You can also select the card (for example, Untitled) or any folder along `PRIVATE/SONY/SETTING/7M3N`. If Chrome blocks selection of the whole volume, open PRIVATE instead. Allow viewing only. Chrome may show `PRIVATE` as `private`. When starting from the card, the reader tries the lowercase spelling only if Chrome reports the uppercase entry missing. The Sony folders and filenames below it must match exactly. The bar shows the path from your selection and **Read only**. With a subfolder, the browser cannot verify the names above it. Check the volume yourself. A copied tree can also match.
2. The manager opens only `CAMPRO01.DAT` through `CAMPRO04.DAT` at that location, without listing other contents. It checks each slot’s name, size, structure and checksums. A failed slot is unavailable. Successful slots can still be read. Cancelling or choosing the wrong folder leaves the prior source in place.
3. In Memory Manager, use **Read** in M1 to load M1 into the working column. The app rechecks the file and its identity. If it changed, reconnect first. Only decoded settings enter the local draft. The app keeps file handles in memory for the session. In the read-only manager, **Loaded** reflects the last read. The personal writer also checks for matching settings when you connect a card.
4. Disconnect with **×** or reload. This ends the session. Use Finder separately to eject the card. Physical writes and restores are unavailable in the standard build.

## Memory Manager

Each column is one memory, M1 through M4. The header keeps **Save**, **Read** and **Review** in view as you scroll. Save updates your local library. Open the three-line menu next to a saved setup’s color to manage it. A fresh library starts with four empty memories and two initial Picture Profile sets. The earlier Demo database stays separate and is never merged automatically.

1. Choose **New setup** in an empty M1 or open the M1 menu and choose **New setup**. The starting settings include aperture priority, f/4, JPEG and PP Off. Or select a saved setup from the dropdown. The colored dot beside each name matches its setup color.
2. Click the circle beside M1 to open a box with 12 solid colors and 12 gradients. Click a swatch to apply it immediately. A check marks your selection. A dot means another setup or draft uses that color. You can still choose it. Use the arrow keys and Enter to select a swatch, or Escape to close the box. The other columns show the same color whenever they load that setup. Color changes on a named setup are saved immediately. On an unnamed draft the color stays with the draft until you name it.
3. Change shooting settings directly in the column. Choose **Basic** or **Advanced** in the section header. In Advanced, a question mark explains a disabled field and takes you to its controlling setting. A conflict must be resolved before saving or reviewing proposed changes.
4. Under **Picture Profile**, choose a set and an active look, or Off. Selecting a different set keeps the same active number, exposure and white balance. Look parameters are edited separately.
5. Click **Save** below the setup name. For a new setup, enter a name and choose a color or gradient. The current color starts selected. Cancel leaves the draft and its color unchanged. After saving, the green **Saved** button stays disabled until you edit settings. Undoing the change returns it to **Saved**. This indicator refers to the library. Writing to a card is a separate action. For a named setup this updates the saved settings. A second column using the previous save keeps its own settings until you choose the updated setup there. If you save an older copy, the app asks before replacing newer work.

**Saved in browser** includes the current drafts. **Edited** means the column differs from the library. Use **Save** to make the changes available in the other dropdowns. Undo and Redo cover draft edits and replacements. They never replay a simulated installation. Open **Version history** in the setup menu to review and restore saved versions.

Each header keeps the assigned color or gradient as you move between columns. Only the control in focus gets a keyboard outline. **Edited** marks a changed setup, and a reset arrow beside a setting restores the saved value.

### Check settings on the camera

For exposure compensation, switch **Exposure** to **Advanced**. The value stays in the setup as a reminder for the camera dial. It cannot be written to the card.

The single-slot and Write all confirmations list the adjustments to make after recall. A shared value appears once with the slots it affects. Different values get separate lines. **Review settings** shows the backup and write details. When all four slots will change, choose **Write all four**. Partial writes name the affected slots.

### Indoor exposure settings

In **Exposure → Advanced**, choose **A · Aperture priority**, **f/4.5** and **Auto** ISO to use both **Auto ISO maximum → 12800** and **ISO AUTO Min. SS → 1/60**. The threshold is available in P and A with Auto ISO. The camera can use slower speeds in low light. The aperture field is available in A and M. The lens determines the available apertures.

The [field tests](FIELDS.md#indoor-exposure-check) apply to stills only. Existing setups keep their values. Review the ISO ceiling before writing an older setup, since 12800 could previously remain a manual adjustment. Reading a card and saving a draft do not write to the card.

### Memory sets

The controls under **Memory Manager** apply across M1–M4. The four colors follow the setups in slot order. **Basic** and **Advanced** change the view for every section. You can still change one section at a time.

- The set picker shows four color dots in M1–M4 order. Choose **New set** and enter a name to start all four slots with their default settings. Cancel keeps your current drafts. Undo restores the previous arrangement after creation.
- Open the menu beside **Memory Manager** to rename the selected set or create a numbered copy with your current edits. **Archive** hides the set and leaves M1–M4 on screen. Use **Archived** → **Restore** to return it to the picker without loading it.
- **Create a copy** includes only assigned slots. Loading a partial set leaves the other columns alone.
- **Save** updates the selected set, including the current edits and Picture Profile assignments, or asks for a name the first time. It checks each assigned setup in memory and reads back the saved set. Individual shooting setups have their own Save buttons. Saving or loading a set leaves the card untouched.
- Choose a set to recall it. The app asks before replacing unsaved edits. You can undo the entire switch. A complete workspace export includes your memory sets.
- **Read all** checks M1–M4 together. If any assignment would lose unsaved edits, one prompt lists the affected slots. Cancel to keep them. If a file changes during that decision, the read stops and keeps all four drafts. Undo reverses a completed read as one action.
- **Write all** in the personal writer requires four valid assignments and a paired card. The app verifies the backup, names the destination and lists the slots that will change. Confirm once, even if you normally skip individual write prompts. The app skips matching files and verifies the result. Keep the card inserted until verification finishes. If interrupted, earlier slots may have changed. Follow the recovery instructions before trying again.

Green **Saved** tracks the local set. **Loaded** and **Written** reflect all four columns together. Manual camera adjustments still appear in the notification and beside the settings. Chrome passed a [four-slot write and restore](WRITE-TESTS.md#memory-package-trial) on a disposable SD card.

### Update a shooting setup

Suppose you usually keep **Family Portrait** in M1 and you saved your adjustments to M3 in the camera.

1. Choose **Read** in M3. A unique exact match can load a saved setup. A changed memory with no unique match opens as an unnamed draft. The draft keeps the slot color. Reading leaves the library and card alone.
2. In an unnamed draft, choose **Save → Update existing setup**. The picker puts the previous setup first if it is available. Choose **Family Portrait** explicitly. You can switch back to **Save as new** without losing the name or color you entered. An empty library starts with the new setup form.
3. If you already named your import, open its three-line menu and choose **Apply to another setup…**. Choose **Family Portrait**. To update the same setup after a local edit, use **Save** directly.
4. Review the changed settings against the latest saved version. Expand the list of retained values if the camera left some settings unknown. Choose **Update setup** or cancel to keep editing.

An update brings over known settings, including inactive banks. If the camera reports Continuous without a speed, a saved continuous speed stays in place. Shooting-only setups exclude the PP set. The destination keeps its name, color, notes, tags, favorites and Picture Profile labels. Its saved PP values can change independently of the original PP set in the library. Identical settings need no update. Archived destinations must be restored first.

M3 now uses the new version of **Family Portrait**. M1 and existing memory sets keep their assigned versions. To update M1 too, select the latest **Family Portrait** there. In the personal writer, **Write** only changes the corresponding card slot. It follows the same backup, permission and verification checks as before.

### Shooting setup version history

Open **Version history** from a named column. Choose a dated version to see how it differs from the latest save. Save or undo pending edits first. Choose **Restore as new version** to load the older settings in that column and make them the latest library version. For example, restoring v1 while v3 is latest creates v4. The earlier saves remain available. The current name and setup color stay with the setup.

Undo returns the column to its previous assignment. The new library version remains available. A full workspace backup includes the saved versions even after the 50-action undo window has passed. A single-setup export contains one version.

### Rename a shooting setup

Choose **Rename** in the saved setup’s menu in M1–M4. The dialog lists the affected slots. Type the new name and press Enter or choose **Rename**. Choose **Cancel** to leave it unchanged. Use a distinct name, including when another setup is archived.

All versions of the same shooting setup share the new name. Each slot keeps its version, edits and assigned looks. The color stays with the setup. Rename works on archived setups still loaded in a column. Undo and Redo also work after a reload. Use **Save** first to name an unnamed draft.

### Create a copy of a shooting setup

Open a named shooting setup’s menu and choose **Create a copy**. Accept the proposed name, such as **Indoor Family (2)**, or enter a different one and press **Save**. Numbering skips existing and archived names. A copy of **Indoor Family (2)** starts at **Indoor Family (3)**. Cancel leaves the column alone. Save an unnamed draft first.

The copy starts at version 1 and includes the loaded settings, current edits, color, active look and the assigned version of the Picture Profile set. It keeps all ten look names and settings. The set library stays unchanged. Only the selected column switches to the copy. A loaded earlier version or archived setup can be copied without updating or restoring the original.

Undo returns the previous assignment and edits to the column. The saved copy stays in the library. If two saved setups have identical settings, Read loads an unnamed draft until the match is unique. No copy operation writes to the card.

### Archive or restore a shooting setup

Select a saved setup in a column. Choose **Archive** in its menu. This hides all saved versions of that shooting setup from new assignments and automatic matches on Read. The name stays reserved. Every memory already using it keeps its own version, edits, look and color. You can keep editing a loaded setup. Saving it leaves it archived.

Choose **Restore** in the assigned setup’s menu or open **Archived** in the top-left controls of Memory Manager. The list shows each setup once, with its color and latest version. Restore returns that version to the dropdowns. Existing assignments keep their settings. Both actions support Undo and Redo.

The archive list is saved locally and included in full workspace exports. Shooting setups and Picture Profile sets have separate archives. Neither action reads or writes the SD card.

### Choose how much to display

Each expandable section has its own **Basic** and **Advanced** buttons. Select Advanced in Exposure to see Spot metering size without expanding the rest. Basic shows only settings you can change in each memory. Incompatible choices disappear from the menus. A control with no alternative disappears too. Blank cells keep the four columns aligned. If no memory can use a row, it disappears until a setting changes. A blue **+** by a row means the setting is only visible in Advanced. Different columns may use different formats, shooting modes or presets. A **+** inside an individual cell applies to that memory alone. Unmarked settings remain visible in Basic.

In the top-left corner of the grid, **Basic** and **Advanced** change all sections at once. Both views keep Picture Profile limited to the set and active look. Use the separate Picture Profiles editor for the ten looks.

### Edit stored alternatives

In **Basic**, choose **Off** for Active look and Picture Effect to use Creative Style. The 13 named styles come first, then Boxes 1–6. Choose a box to set its base. Contrast, saturation and sharpness belong to the selected style or box. Black & White and Sepia omit saturation. A change to Box 1 leaves the named style and other boxes alone.

Expand **Creative Style** to see all stored values. **Go to adjustments** scrolls to the highlighted rows in that column. **Edit inactive settings** unlocks the other styles across all four columns. It also lets you prepare stored adjustments while a Picture Profile or effect is active. Neither the checkbox nor an inactive edit changes which processing is selected. Monochrome saturation stays locked.

Exposure, Image quality, White balance, Creative Style, DRO / Auto HDR and Picture Effect each have their own checkbox. Selecting Basic relocks just that section. The global Basic button, workspace changes and a reload reset every checkbox. Saved settings survive. The checkboxes grant permission to edit locally. They never override the transfer checks. Simulation can apply verified inactive style adjustments when PP and effects are off. Inferred mappings still need manual review.

### Reading camera values

**Check on camera** appears when a file cannot tell the manager the value. Face/Eye AF priority, the Face/Eye subject and exposure compensation have no verified mapping. A manual selection is a local reminder. **Face priority in Multi** is a separate decoded setting. **Keep existing** leaves an older draft’s missing lens or noise setting alone. **Unknown · check camera** flags an unrecognized code. Reading the original memory again retrieves supported values. New drafts start with Normal High ISO NR, Long exposure NR On and Auto for all three lens corrections.

### Image quality

In Basic, choose **RAW file type** for RAW or RAW + JPEG. JPEG alone hides the saved RAW type. RAW alone hides JPEG quality and size. Choose **Aspect ratio** to switch between 3:2 and 16:9. The JPEG size display follows the ratio.

### Stored white balance

In Basic, choose **Temperature / Filter** for white balance to edit **Temperature** in Kelvin. Other presets hide Temperature and preserve its value. Choose **Advanced** in **White balance**, then check **Edit inactive settings** in White balance to change the other presets without activating them. For example, keep Auto selected, set Cloudy to A2.5 and G1.75, then save. Switching to Cloudy later brings up those shifts. **Active** marks the settings in effect for each column.

Both axes run from 0 to 7 in each direction. Amber/Blue changes by 0.5 and Green/Magenta by 0.25. A local save preserves exact values. The preview recognizes the [14 fractional values confirmed in Rounds 52 and 53](FIELDS.md#white-balance-precision) on their tested axes. A2.5 on Cloudy qualifies. G1.75 there still requires manual review. Unknown readings stay unspecified. To check the confirmed combination, use Cloudy A2.5 and G1.5 while Auto is selected.

### Exposure and focus

**Metering mode** in Basic offers Multi, Center, Spot, Entire Screen Avg. and Highlight. Select **Advanced** in **Exposure** to adjust the options for the selected mode.

- **Multi** enables **Face priority in Multi**. This controls exposure metering independently of autofocus.
- **Spot** enables **Spot metering size** (Standard or Large) and **Spot metering point** (Center or Focus Point Link). Linking follows the focus point without moving it.
- **Center**, **Entire Screen Avg.** and **Highlight** keep those options visible and inactive.

Save checks the mode and stored options. A metering preview changes only the active options and preserves inactive values in the destination. To reproduce Round 57, start in Spot with Standard and Center. Switch to Large, then Focus Point Link, then Entire Screen Avg., checking each change in order. Large and Focus Point Link should still be visible in the last step.

**Focus & drive** lists Wide, Zone, Center, Flexible Spot S/M/L and Expand Flexible Spot. The manager also recognizes **16000** under Auto ISO maximum. Mixed area codes stay unspecified. Flexible Spot also requires three matching size codes. Other areas keep the target's stored size. The viewer shows that size in the focus note. Small, Medium and Large are confirmed on the camera and available for review. Proposed size changes require a known starting size. Changing area leaves the unresolved byte at `0x01DD` alone.

The camera can remember a different focus point in each slot. Position is excluded from the manager’s shooting setups and matching. Two memories that differ only in point placement can match the same setup. Proposed changes keep the destination coordinates. Full-file backups still preserve every byte. The viewer shows raw X and Y for research only.

A camera memory can contain an inactive look that fails the editor’s Gamma and Color Mode checks. Save preserves dormant values. Review checks the requested active bank and any extra banks you include. An incompatible pair in an unselected bank leaves the destination bank untouched. Selecting the conflicting bank blocks that proposal. Saving an entire set still checks all ten looks.

If an earlier import missed an area, spot size or fractional shifts, read the file again to recover them. Old local drafts lack the original bytes. Save any edits you need before replacing a draft.

### What Save verifies

Before saving a shooting setup or set, the editor checks setting ranges and combinations. It encodes the mapped values in a temporary in-memory fixture, computes and checks the Sony checksums, and decodes the result. Missing values use the fixture defaults. Package checks use a synthetic M1 envelope because sets have no slot of their own. The fixture is discarded. The editor also compares SHA-256 digests of the complete intended record and the record read back from local browser storage.

A successful save confirms local integrity. A separate read-only comparison uses the selected original as its starting point. It verifies the proposed bytes in memory. Only a camera test can establish recall.

## Picture Profiles

Each colored tab contains a complete PP1–PP10 set. Start with **Indoor Film** or **Everyday Film**. Click **+** for a new tab with factory settings. Click the circle on a tab to choose its color. The three-line menu on that tab offers **Edit name**, **Create a copy** and **Archive**. Using either control selects that set. Choose **Apply** to change a draft name, then **Save** in the top-left corner of the grid to update the library. Dots here indicate other open sets. Existing custom colors remain until you change them. Colors save locally as you pick them and appear in the PP set dropdown in Memory Manager. Shooting setups have their own independent colors.

Switch tabs by clicking or using the left and right arrow keys. Each tab keeps its draft, including after an offline restart. **Draft** indicates edits that are still private to the editor. The green **Saved** button stays disabled until you change a parameter, a look name or the set name. Reverting all edits returns the button to **Saved**. Each tab tracks its own changes. Give the set and each look a name, then edit the 25 settings in each of PP1 through PP10. Scroll the grid horizontally to reach any of the ten columns. The reset arrow beside each PP number restores its factory settings and keeps the look name.

**Create a copy** duplicates the current tab, including unsaved changes, its ten look names, 250 parameters and color. Edit the proposed name, such as **Everyday Film (2)**, or accept it with **Save**. The new tab is a separate saved set. Existing memory assignments and the source draft stay as they were.

**Archive** hides the selected tab from the editor and new memory assignments. Use Undo to bring it back immediately. Its name stays reserved. Saved versions, color and unfinished edits stay together, even if you archive every tab. Any memory using the set keeps its assigned version with an Archived label. Choose **Archived** at the top right and select **Restore** to reopen a set. Undo and Redo also work for archiving and restoring.

**Copy parameters** at the bottom of a PP column captures its name and 25 values. Choose **Paste** under any other PP, including the same number on another set tab. A green **✓ Pasted** marks each destination while its name and parameters still match the paste. To change the source, choose **Copy** beside any Paste button. This replaces the copied values and clears the previous checks. Paste edits the draft only. The destination gets a numbered name such as Warm Film (2). Another copy in that tab becomes Warm Film (3). Copying a numbered look advances its number. If the source has no name, its PP number supplies the label. Use Undo to reverse a paste or paste again into another column. **Clear copy** ends the current copy session. Reloading, switching workspaces or importing a workspace also clears the copied values. There is no system clipboard access.

Choose **Save** and return to Memory Manager. Select the saved set in each memory that should use it. Existing assignments keep their own copy until you choose the new save. This lets two memories use different versions of the same look. Color Mode and Gamma appear under each name in the editor. Example looks remain untested on a camera.

## Review a slot and protect the originals

1. Start with an independent copy of the camera’s PRIVATE tree. Check **Read only**. Only the four expected existing 4,608-byte files are eligible. Missing, duplicate, invalid or known training files block a complete backup and review. Valid slots can still be read individually.
2. **Backups → Back up M1–M4** stores an exact snapshot of the four files, date, time zone, slot names, model and file digests. The browser stages and verifies the snapshot, commits it to the workspace and rereads it. A connected computer-folder backup receives it through the normal workspace update. Check **Last checked** separately. Use **Export originals** to download an independent JSON archive of locally captured snapshots. Keep it away from camera media.
3. **Read** loads decoded settings into a column. Save any edits you need first. A unique exact setup match restores its name and color. Otherwise use Save to name the draft. Reconnect after editing a card elsewhere to refresh the comparison.
4. **Review** lets you include additional Picture Profiles. **Preview changes** checks the entire folder again, proposes supported changes, including mapped patterns and reports unresolved or retained settings. A changed, unblocked proposal saves another verified four-file snapshot. A blocked proposal or exact match creates none. Expand the technical report for byte differences and digests. **Recheck originals** verifies that the four files still match the saved snapshot. No action in this dialog writes to the card.
5. Under **Camera originals**, choose **Review restore** and a slot. The preview compares only that same slot with the original bytes. No other slot can receive them. A different result triggers its own new backup. The receipt linking a snapshot to this local capture is never imported. Imported and historical snapshots remain recoverable as data in an export. They cannot authorize physical restoration.
6. When a proposed change has a verified backup, both change and restore previews warn about other editors. Use **Recheck originals** to compare all four slots, even for a single-slot proposal. A different file identity, digest or reported modification time stops the review and identifies the first affected slot. The app disconnects the source and keeps your drafts. Save any edits you need before reading a memory again.
7. A disconnected source, changed entry or failed readback ends the review. Check the files, reconnect the source and make a new review. No retry, cleanup or restore runs automatically. This app cannot identify the physical medium from an identical folder tree.

### Four-slot qualification

Run `node tests/batch.cjs` for the selection matrix and `node tests/batch-ui.cjs` with Playwright and desktop Chrome for the isolated Memory Manager workflow. Both are part of the regular suites. The browser test serves an in-memory build on a new loopback origin, redirects the backup chooser to a private test directory and supplies generated memories. It has no native picker or service worker. The standard preview has no batch module, permission prompts for memory files or runtime override.

In this test, enable automatic backup, read the desired slots and use **Review** to select one or more assigned slots. The active Picture Profile travels with the draft. You can include additional banks. Review lists manual settings and exact byte changes. Only changed files advance to individual selection and permission. One final confirmation names the files in order. Cancelling abandons the review. Check **Backups** to review a same-slot restore.

After interruption, reconnect and use **Review recovery**. Compare recorded progress with all four current files. Keep the current files, review the unchanged remainder or select a restore of the matching outputs. Every retry or restore requires a new snapshot and confirmation. A missing file, unknown version, mismatched destination or damaged recovery record blocks guided changes. Keep the original backup and export the workspace before troubleshooting. See [scope and limits](WRITE-TESTS.md#round-a).

### Local qualification only

[Mac save and interruption results](WRITE-TESTS.md) document a remaining risk from outside writers. A second exclusive Chrome stream failed, but a separate program could still change the target. The browser then overwrote a late edit. Keep the workspace backup directory dedicated to this app. Avoid editing its JSON file in another program while automatic backup is connected.

The default build excludes the transaction simulator and candidate writer. The in-memory browser lab is available to developers with `node tests/lab-preview.cjs` on a separate random loopback port. It rehearses confirmations, interruption and recovery using synthetic data. No lab feature can activate the candidate. Only the Node test harness drives the [candidate](../app/candidate.js), using test doubles and files generated in a fresh system temporary directory. No command accepts a target path.

The experimental writer accepts only the full path starting at PRIVATE (or the observed lowercase private). It rejects card roots and shortcuts. During a permission-only trial, Chrome confirmed that two handles pointed to M4, yet the edit grant applied only to the separately picked handle. The harness reproduces that distinction. It checks the selected file against the path, uses that one handle for the operation and requires a fresh selection even for restoration. It stops if any folder or directory-derived file gains write access. It never requests a directory grant.

The candidate binds confirmation to a single reviewed plan and checks permission scope, destination identity, backup proof and unrelated entries. It records attempted slots before opening a stream and reopens and compares all four files after each close. An interruption requires a new scan and explicit acknowledgement. The test harness supplies evidence for off-device storage and exclusive access. A separate [single-file trial](WRITE-TESTS.md) verified M4 write and restore on one card. The camera recalled both versions with the hidden metadata file present. The later [Round B trial](WRITE-TESTS.md#round-b) recovered from a controlled stop between files. Concurrent access, actual power loss and general release safety remain unqualified.

### Isolated M4 integration test

Run `node tests/m4-ui.cjs` with Playwright and Chrome. This builds a separate copy of Memory Manager in memory and opens generated files in temporary browser storage. The test controls permission responses. No real folder or file picker is used. Neither the normal build nor the simulator contains the [M4 test flow](../app/pilot.js).

Read M4, keep Auto WB at A3, change the Green/Magenta shift from center to M2, and choose Review. The test requires a verified four-file backup, a separate selection of CAMPRO04.DAT, permission for that file alone and one final confirmation. Another setting, an additional Picture Profile or a different slot stays in preview. The test compares all four memories after close. An interrupted operation blocks another attempt until a fresh read is reviewed. Unexpected contents remain blocked. See [test boundaries](WRITE-TESTS.md#memory-manager-rehearsal).

## Automatic folder backup

1. In desktop Chrome, use the personal library. Open **Backups** or **Settings** and select **Choose folder**.
2. Choose an empty, dedicated folder on your computer. Use a folder outside camera media. Chrome does not reliably identify the underlying drive. The app rejects known camera folders, folders overlapping a connected PRIVATE tree and folders containing anything except manager backup files and macOS .DS_Store metadata.
3. Check the folder and workspace in the confirmation, then choose **Enable backup** and allow Chrome to edit the folder. If it already contains earlier copies, **Start new backup** creates a separate file. To recover old work first, cancel and use **Import archive**.
4. Wait for **Last checked**. The app keeps its browser database and maintains one unencrypted `A7III-Local-…json` file per connection. A folder monitored by a sync service may be copied by that service. Check the filename and verification time under **Backups**. **Back up now** rechecks it.
5. **Backup paused** means the folder copy may be out of date. Continue working in the browser, then use **Reconnect and retry** to catch up after a permission or storage problem. If the file was deleted, replaced or edited elsewhere, protect your current work with **Export workspace** before reviewing the other copy. **Disconnect** forgets the link and leaves the file in place.

This file uses the full workspace export format. It includes setup revisions, saved sets and drafts, working memory settings, preferences, colors, sets, comparisons, saved memory snapshots and their history. It excludes browser permissions, undo stacks, previous replacement safety copies, the live simulated card and in-progress transfer state. Changes update the same file, including manual snapshot removals. Use **Export workspace** for a separate point-in-time copy.

### Recover a workspace

After clearing site data or changing computers, open the intended workspace and use **Backups → Restore a backup** to select the verified JSON. Choose **Replace workspace** for a full recovery into a fresh workspace, or **Merge** to combine libraries and select assignments. Review before confirming. Reconnect automatic backups after recovery. A new connection never reuses another file. Chrome may ask for folder access again when the app reopens.

On macOS, Chrome first asked to view the folder and then to save changes. After the last tab closed, the next visit showed **Backup paused**. **Reconnect and retry** offered **Allow this time** and **Allow on every visit**. We tested the first option. The edit made while paused reached the file on reconnect. Check for **Last checked** before relying on that copy.

## Offline and existing workspaces

Wait for **Offline ready** before going offline. After starting an updated local server, reload once, wait for **Saved in browser**, close all manager tabs and installed windows, then reopen in the same browser at the same address. Check the build in the sidebar or Help. Keep site data intact.

Use **Download a backup** under Backups before clearing browser data or changing computers. Exported JSON is unencrypted. Keep it private and away from camera media. [Library backups](#library-backups) and registered card records use newer versions. For earlier workspaces, exports containing gradients use version 8. For other exports, a workspace containing archived sets uses version 7. Import these files in a build supporting the corresponding feature. A merge keeps each existing set’s local visibility. Newly imported sets retain their archive status. Other exports still use version 6, which adds Spot size and point. It includes set colors and drafts for all tabs, as well as shooting setup colors and unnamed column drafts. Versions 1–5 remain readable. Older complete setups with known metering start with Standard and Center, the values in every pre-Round 57 archive file. An unidentified mode stays unspecified. Re-read earlier imports to recover unrecognized camera values. Original backup bytes stay intact. Imports default to merge. Select incoming assignments explicitly. Replacement keeps prior snapshots and a workspace safety copy.

Saved sets and setup revisions are available in Library. Older comparisons appear under Earlier work when available. A setup’s display color belongs to the local library and exports. It does not affect the image or simulated file.

## Tests

`node tests/stream-recovery.cjs` closes disposable tabs during browser-private writes, reopens IndexedDB and checks the unresolved journal against every slot. It is included in `npm run test:chrome`. The physical writer remains unavailable.

Run `npm test` for the Node suites. With Playwright resolvable by Node and desktop Chrome installed, run `npm run test:chrome`. That command builds the default app and tests the viewer, offline behavior, resilience and the new column workflow. It then runs `npm run test:retained` against a separate in-memory preview of the hidden workflows. The second preview leaves the six default assets intact. No private camera data is needed. The folder tests use a temporary disk directory with a test adapter and isolated Chrome file handles with a substituted picker. They exercise workspace recovery after clearing only the test origin. For a native dialog check, use a disposable computer folder and confirm that a change updates the file and Disconnect leaves it intact.

## Disposable card qualification

The normal preview and its offline cache contain no memory writer. The separate [Round C candidate](WRITE-TESTS.md#round-c) adds a guarded path to the same Memory Manager. It runs only on a dedicated loopback origin during a limited test window. No URL option, stored preference or backup can enable this in the normal app.

For an authorized trial, start in the specified desktop Chrome session with the disposable card in the Mac reader. Wait for **Offline ready**. Choose **Select card** and grant view access to **PRIVATE**. Selecting another supported level of the tree only permits preview.

If Chrome reports conflicting spellings during the trial, you can cancel and select PRIVATE again. Alternatively, choose **Check card folder** and select the top of the same card with view access only. This grants broader read access. The manager checks top-level names for ambiguity and reads only the four known memories. It discards the old selection for approval purposes. Start setup or review again after a successful check. For the rest of that connection both verified spellings work. Select the requested CAMPRO file directly in 7M3N each time. You do not need to type a path or change folders. Reconnecting starts a new session and may require another parent check. If the check fails, stop and verify the correct card. Never rename a camera folder to work around this issue.

1. Open **Backups → Verify Mac folder**. Choose **Check M1** and select `CAMPRO01.DAT` for a read-only path check. Wait for all four originals to be saved and checked in the browser. At the prompt, eject in Finder, remove the card and leave it out. Keep the Chrome session open.
2. Confirm removal. The manager must lose access to the previously readable SONY directory while retaining view permission. Choose a dedicated empty folder on the Mac and enable automatic backup. Wait for the app to reopen the JSON file and compare all four originals. If the check fails, stop and keep the originals.
3. Reinsert the same card and select PRIVATE again. Read the intended memories, make the planned changes and choose **Write** to review. Confirm the reader and select the slots. Check the manual steps and the backup destination. Close other editors.
4. Pick each requested original individually. If Chrome remembers access, use **Use M… only** after checking the name. Cancel if the file or grant looks wrong. The last action names the exact slots. Earlier writes can remain if a later step fails.
5. Keep the card mounted until the operation ends. Reconnect and review any interruption. Keep, retry remaining changes or review a same-slot restore only after comparing the current files. Never remove the card to test an interruption. Verify the result independently before ejecting for camera recall.

Reconnecting the folder requires fresh selections. Disconnecting automatic backup forgets the pairing and leaves the JSON file in place. Chrome may retain permissions independently. A reminder to verify the reader is necessary because the browser cannot prove physical identity. An expired session cannot approve new writes. Keep the original workspace and exports if recovery is pending.
