# Field notes from the A7 III Profile Manager

A development journal for photographers and people building their own tools. Each entry records an observation, how it was tested and where the evidence ends. The order follows the experiments. The four original profiles plus 50 rounds of four files make 204 source files. The Round 51 export is counted separately.

## 01 · Four small files and one practical question

I like editing RAW files. I also want to take pictures of family and friends and share them the same day. Those two habits led to a surprisingly technical question. Could I keep my usual camera setup and call up a finished JPEG look from a memory card?

The first useful clue was a folder with four files exactly the same size. M1 through M4 each occupied 4,608 bytes. The slot name appeared twice, once in the directory and once inside the file. That second copy mattered. Changing the name in Finder would leave the original identity inside.

The earliest profiles also contained a warning about relying on memory. Several files carried the Aperture Priority code even though the setup was remembered as Manual. Controlled experiments gave us a better way to identify the modes.

**Article lead** — Follow a single file from the camera menu to its [internal name](docs/FORMAT.md). Use a diagram of the four filenames and the header, with synthetic timestamps.

## 02 · How a camera becomes its own test instrument

In the first round we varied several settings in patterns across four slots. A byte that followed the ISO sequence was a candidate. The harder case was focus area. Four positions changed together. Giving all four a confident label would have made the map look more complete than the evidence allowed.

Round 2 isolated individual changes. In Round 4 the stored mode sequence was 4, 2, 3, 1 for M, A, S, P. Later comparisons separated the first 54 bytes and the last 512 from the working settings region. Across 204 files there were 187 distinct settings regions. Repeated saves were valuable because they showed what stayed the same.

**Article lead** — Show two controlled captures with the same lens and explain why a field can be useful to read long before it is safe to edit. See the [field notes](docs/FIELDS.md).

## 03 · The most useful error message was two words

The first edited M4 produced “File error”. We had changed one white balance selection and recalculated the trailer. Restoring the untouched backup brought the memory back. That gave us a control and a reason to look closely at the header.

The rejected version carried 109 in the settings check byte. The accepted version carried 97. Updating that byte also changed seven dependent trailer bytes relative to the rejected version. In total, the working edit differed from the original at 23 byte positions for one intended shooting change.

The camera recalled Daylight, showed the expected shift, switched away and back and still recalled it after restart. The other three files matched their backups. A later experiment in Round 47 exposed a limitation in the first formula. The [current model](docs/FORMAT.md) describes the revised range.

**Article lead** — Tell the story with three columns labeled Original, Rejected and Accepted. Keep the failed result in the story because it explains why recovery became a design requirement.

## 04 · A memory contains ten versions of a look

The camera menu shows one active Picture Profile. The file holds ten banks. Resetting all ten in Round 48 gave us a reference. In Round 49, M3 showed Cine3 in PP9 while inactive PP8 held Cine4. We could inspect the two values in the same memory. Round 50 changed the active selection and left the PP8–PP10 block intact.

This suggested an everyday workflow. Use a memory for the light and the subject, then use a few numbered looks within it. The catch is white balance. A recipe that depends on its own color temperature may change substantially in another scenario. That is why the test plan starts with the published recipe and records its white balance before adapting it.

**Article lead** — Draw a single M slot containing one WB setting and ten PP banks. Contrast that structure with a separate memory for a different lighting condition.

## 05 · The dog, the living room and the shutter speed

The first custom JPEG experiment was indoors at night. The subject was a dog. The Lamplight setup used PP7, Still gamma and muted saturation. M4 recalled successfully and the look survived a restart. Then an exposure check changed what we could claim.

The file encoded 1/40 second. The photographer had to set that speed manually before taking the test photos. A photo reporting 1/40 therefore could not prove the camera had applied it on recall. We kept separate records for what was encoded, what the camera showed and what was changed by hand.

**Article lead** — Explain how a successful file readback and an attractive photograph can coexist with an unresolved camera behavior. Use an illustrated timeline. The original photos remain private.

## 06 · Sharing the viewer without sharing the camera

The first comparison page had a convenient feature for research. All 204 files were built into the page. Publishing that page would have distributed the entire archive to every reader.

The public viewer opens with an empty session. A small builder assembles the controls, decoder and reset reference without loading any archive files. The decoder was checked locally against the 204 source files. Synthetic samples let anyone repeat the public tests. The browser test opened files, filtered differences and inspected factory values without external requests.

The current release stops at inspection. The next engineering question is whether a browser can confine writes to the exact approved memory files while protecting everything else on the card. The historical M4 experiment used a separate installation step. It did not answer that question.

**Article lead** — Walk through [the public build](tools/build.py) and [synthetic tests](tests/decoder.cjs). Compare the evidence needed for a viewer with the evidence needed for a writer.

## For the next entry

Record the date and build, the question, a reproducible test, the expected and observed results, the decision it changed and any uncertainty that remains. Include an article angle and a visual that can be recreated without private data. Separate reader tests, software demonstrations and camera trials. Publish new results only after checking the evidence and removing identifying details.

## 07 · Keeping the map and the software together

A table of byte offsets can go stale the day someone discovers a new dependency. Our own early settings check looked convincing until the Detail experiments changed bytes beyond the range we had measured. That experience shaped the maintenance plan.

Each tested milestone now has a publication checklist. A new mapping gets a test, an evidence label and a documentation change alongside the code. The change log records what moved. This journal records why it mattered. Private camera files stay outside the public history.

**Article lead** — Trace a correction from a controlled experiment through a synthetic test to the field guide. Include the earlier assumption, what disproved it and what remains uncertain.

## 2026-12-27 · Isolate the offline shell and reader boundary

The first useful test was a refusal. Two lookalike memory files can pass the same format checks and still refer to different entries. The qualification prototype requires identity checks on synthetic handles. It lives outside the browser bundle. Chrome can reopen the static shell offline. Permission scope on physical media remains untested.

## 2026-12-27 · Add complete draft settings, pinned profiles and portable backups

A reset revealed two storage regions for ten banks. Checking every menu choice in both regions is useful, but encoding a choice in a synthetic file cannot establish camera behavior. The compiler separates a desired value from a change supported by evidence. It keeps an unresolved request in the profile even when the proposed file omits it. The library tests include 101 retained snapshots and a repeated merge with conflicting identities.

## 2026-12-27 · Connect the manager, offline drafts and simulated recovery

A stopped operation is an observation problem. In the training exercise, M2 changes and the reader stops before the app can verify it. On restart, the app retains the uncertainty. A new scan can show that M2 already matches and leave just M4 for review. We tested this in an isolated Chrome profile offline, alongside all 15 selections in memory. Physical permission, power loss and recall remain open questions. The [walkthrough](docs/MANAGER.md) uses no device.

## 2026-12-27 · Verify offline assets, recovery boundaries and competing edits

The app now checks the contents of each cached asset before reporting offline readiness. A failed update left the prior build available during the Chrome rehearsal. We also compared all 1,000 grid addresses, rejected a stale tab’s save and tested the return from a temporary JPEG exception. Three optional M4 diagnostics distinguish missing data from a damaged file or denied access. Only the missing-file case suggests registering a memory.

## 2026-12-27 · Separate reading evidence from the proposed setting

The rehearsal revealed a subtle ambiguity. The existing ISO limit of 6400 had a tested reading, while a requested 12800 still needed a manual check. The comparison now labels those decisions separately. A Chrome regression check covers that example. The grid also keeps the corner heading above scrolled labels.

## 2026-12-28 · Four memories and ten looks

Changing from an indoor family setup to outdoor sports can mean changing the shutter, focus and white balance while keeping a favorite look. The new worksheet lines up those choices across four memories. A separate editor lets PP2 have a different name and settings in each package. A saved package has ten banks. An assigned memory can keep its own edits as the original package evolves.

One awkward case came up during testing. What should happen if someone loads only the shooting settings into a completely empty memory? There are no existing looks to preserve. The preview now explains that the destination starts with the reset bank values and PP Off. An occupied memory keeps its looks. Automated checks cover both paths, version changes and offline reopening. The rehearsal uses browser data. A physical card and camera still require independent verification.

## 2026-12-28 · When a white balance test changed the look

The plan was to compare one shift toward magenta. With the reference in the first memory, PP2 stayed active there while the second memory used PP4. Moving the reference to the second memory changed the result. One side was keeping a local edit from a previous setup. We now stage both from the same saved revision. A browser test reverses the slots and checks every modeled setting. Only the chosen white balance axis should differ.

Another surprise was the label Everyday Mono on a factory bank using ITU709 Matrix. A number such as PP4 identifies a position. The settings determine the color mode. The manager now checks the whole bank before using an automatic recipe label and shows the mode alongside personal names.

The sports example brought the same lesson to shutter speed. A simulated file can pass readback with 1/250 s still in place when the photographer requested 1/1250 s. That difference now leads the checklist before and after rehearsal. Whether the camera recalls a setting is a separate experiment.

## 2026-12-28 · The color follows the profile

When I move Indoor Family from M1 to M3, I want to recognize it at a glance. The old drawing belonged to a column. A color I choose belongs to the saved profile, so it follows me across columns. Changing it leaves every byte of the simulated camera file unchanged.

Reading a memory raised a harder question. What if two saved profiles share the same settings and have different names and colors? The camera file gives us no way to choose. The manager now checks all the settings it can decode, including inactive picture profiles. One exact match brings back the name and color. With two matches or none, the settings open as an unnamed draft.

We tested the four columns individually in Chrome using simulated memories. Detailed edits to all ten looks live in a separate editor. The main screen only asks which package to use and which look to activate. Real card writing remains disabled.

## 2026-12-28 · Which way does the arrow point?

A tray with a down arrow could mean downloading a profile to the computer or putting one on a card. We used an SD card as the reference point. Read takes settings out of the card. Write puts settings into it. The number on each button still identifies the memory.

We checked the icons in four desktop window sizes and exercised both actions for each simulated slot. Physical writing stays disabled.

## 2026-12-28 · Two ways to recognize a setup

A shooting profile describes how to shoot. A Picture Profile package holds ten different looks. A photographer might use the same package indoors and outdoors, so each package gets its own color, independent of the shooting profile. The same dots appear in the dropdowns where those choices are made.

Two tabs replaced the package selector in the editor. We tried leaving a name unfinished on one tab, editing a second and reopening the app offline. Both drafts still needed to be there. Save makes one package available to the memory columns. Picking a color or switching tabs never changes simulated memories.

Testing a direct click on Save after typing uncovered a timing bug. Leaving the text field could rebuild the grid before the click reached its button. We now keep the button in place until the click and test that path in Chrome.

## 2026-12-28 · What a green check promises

A file can have valid checksums while retaining a different drive mode or shutter speed. The Save button now checks an in-memory Sony encoding and reads the complete local record back for a separate integrity check. We deliberately broke the payload checksum and a trailer word in independent tests. Both faults stopped both kinds of save.

The Current indicator answers a different question. It compares the column with the verified simulated file. Even a successful write can leave differences. An amber Review button lists each one. Changing only a color leaves the status alone. Editing a camera setting brings back the transfer controls.

These checks run in the browser. Whether a specific camera actually recalls a setting still requires a camera test.

## 2026-12-28 · A separate memory for Cloudy

A photographer wanted to prepare a cloudy-day correction while continuing to shoot with Auto white balance. The expanded editor now exposes all 15 stored presets and marks the active one in each column. Changing Cloudy leaves Auto selected.

The camera’s menu has more precision than our test files. [Sony’s specifications](https://www.sony.com/electronics/support/e-mount-body-ilce-7-series/ilce-7m3/specifications) give us the number of positions. Every archived pair we checked had a whole value followed by 1. Local profiles can keep A2.5 and G1.75 exactly, but we still need a fractional camera sample to establish how those values are stored. The [field notes](docs/FIELDS.md#white-balance-precision) separate those findings.

The new source selector takes the same cautious approach. Selecting PRIVATE checks four fixed filenames. Reading a column rechecks the file in case it changed. Browser tests used simulated folders, including missing and replaced files. The app has no physical writer.

## 2026-12-29 · The fraction was in a different part of the file

We expected a half step to look like 1 divided by 2. Instead, moving from center to A0.5 left the familiar whole-step bytes untouched. Only two settings bytes changed, nearly 800 bytes farther into the file. They read as 500. Adding G0.25 changed another two bytes to −250. The fourth memory combined both directions with a stored Cloudy correction while Auto remained selected.

The camera restored the active values, the inactive preset and the settings after a restart. The [new mapping](docs/FIELDS.md#white-balance-precision) also explains why three original memories showed two unexplained bytes. They contained a half step toward green.

Using the saved headers, the first memory’s settings and the six tested fractions, the offline reconstruction reproduced all four files exactly. This verifies the software against camera-generated files. A camera recall of a software-edited fractional value remains untested.

## 2026-12-29 · Each slot had its own starting point

In Round 53 the photographer recalled each slot before making a change. A comparison across the four new files showed 34 differing positions. Comparing each slot with its own previous version reduced that to six or seven positions per file. Each difference came from the white balance selector or one of its two shifts.

The eight predicted fractional locations matched, bringing the number of presets with directly observed fractions to six. The camera menu also identified Auto ISO maximum 16000 and Flexible Spot: M. All four focus-area bytes agreed, although their individual purposes still need testing.

The fourth memory preserved its own earlier Daylight, Shade and Custom 1 values. The exact inactive menu readings were uncertain. A repeat check can compare Daylight in M1 and M4 before changing anything. This keeps the evidence for file storage separate from the evidence for camera recall.

## 2026-12-29 · Finding focus size inside a single menu choice

For two rounds, four bytes always agreed when the camera showed Flexible Spot M. In Round 54, choosing Zone or Expand Flexible Spot changed only three of them. Choosing Large left all four alone and changed a different group of three. The editor can keep the photographer’s single dropdown while treating area and size separately.

The Small sample had 208 differences from its previous slot. The file resembled a much earlier setup, with Auto white balance and AF-S. We can read a likely Small and preserve it in the library. The next test needs a common baseline before we can trust that size for simulation.

Testing that same sample exposed a second issue. A dormant PP9 combination prevented a local save even with Picture Profile Off. The manager now keeps it with a warning. Package and transfer checks still apply. Three isolated files matched offline reconstructions exactly, and the photographer confirmed the previously uncertain white balance readings on the camera.

## 2026-12-29 · A temperature reading followed the joystick

Three numbers in the early files looked like plausible white balance temperatures. When the photographer changed Kelvin, those numbers stayed put. Five joystick taps to the right finally changed all three from 3200 to 4700. Three taps up changed three neighboring values from 2400 to 1727. They were the coordinates of the focusing frame.

The camera remembered the point through a power cycle. The photographer wanted to reuse a shooting profile without moving that point. The manager now treats three otherwise identical memories as one profile even when their focus points differ. The viewer keeps the raw evidence. The same experiment confirmed Small by comparing the two centered memories.

## 2026-12-29 · The switch that stayed on for 220 files

Every archived memory had the same value at one distant byte. The first two memories of Round 56 finally separated it from the rest. Both used Multi metering. Turning face priority off changed just that one settings byte. The camera recalled both choices, and the setting persisted even after changing to Center or Highlight.

The original Multi and Center codes held up, and Highlight added a third confirmed mode. A useful detail for other readers of the format is that toggling face priority leaves the short settings checksum unchanged. Its byte lies beyond that checksum’s range. The trailer still changes.

## 2026-12-29 · What the camera remembers after leaving Spot

We started with a small question. Would switching from Spot to Entire Screen Avg. erase the choice to meter at the focus point? Four saves gave us a way to check. In Spot we changed the size, then the point. In the fourth memory we changed only the mode. Each step moved exactly one byte in the settings comparison. Both Spot choices survived in M4.

The manager now shows the stored choices even when they are inactive. Returning to Spot reveals the previous setup. A simulated transfer leaves the destination’s inactive options alone. We checked this sequence against all four camera files in memory. The camera recall tests used the camera’s own saves.

## 2026-12-29 · Editing a look without switching to it

A photographer choosing Vivid and a photographer choosing Box 1 based on Vivid can be aiming for two different pictures. Both choices can carry the same style number. The box number tells us which adjustments matter. Checking the archived examples showed why changing a box base has to update both the active style and the box’s own base.

Basic now presents a single choice and its adjustments. Expanding the section shows what else the camera remembers. Each section with stored alternatives has a checkbox for editing them. The change also exposed a problem with the word “Unspecified.” A manual preference, a missing draft setting and an unknown file value have different meanings. The editor now explains those differences.

## 2026-12-29 · Copying a package or a look

A photographer preparing an indoor alternative to an everyday setup might want a complete starting point. A photographer moving a favorite monochrome look between two existing setups needs only one column. Both actions used to start with the same parameter dialog.

The tab now has its own Create a copy action. The column buttons capture the 25 values at the time of copying. A later edit to the source leaves the copied values intact. Each paste keeps the destination name so the photographer can keep a familiar label for that PP number across shooting scenarios.

## 2026-12-29 · Keeping the source name and showing what changes

The first version kept the destination name on paste. In practice the photographer wanted to recognize the look that had just arrived. The editor now snapshots its name along with the parameters. The new copy receives a number in the destination tab, even when the values already match.

A similar question came up in Memory Manager. Which rows disappear when the photographer returns to Basic? A blue plus beside the setting answers that for the whole row. Where the four memories use different styles or white balance presets, the plus belongs beside just the affected values.

## 2026-12-29 · Moving four controls into Basic

The next review put metering mode, RAW file type, aspect ratio and white balance temperature on the short list. A photographer can now choose Spot without opening every exposure setting. Its size and point stay in Advanced. Kelvin appears under Temperature / Filter. Other white balance presets keep the value in the background.

## 2026-12-29 · One row, four different shooting modes

An aperture-priority memory can sit right beside a shutter-priority memory. Basic now leaves a blank cell where the photographer cannot change that setting. When all four memories use Auto white balance, the entire Temperature row disappears. In a browser test we changed a single memory to Temperature / Filter, set Kelvin, switched away and came back. The value returned in the same column. Advanced still shows the stored values.

## 2026-12-29 · A second copy and a crowded tab strip

Copying one look turned every other Copy button into Paste. That made the first transfer easy and the second one harder. We put both actions side by side and marked each destination with a green check. The check follows the pasted name and 25 values, so changing a parameter or undoing a paste removes it.

The tab strip also filled up as we tried variants. Archiving keeps the draft and saved versions together. In the browser test we archived a package after changing one of its looks. The assigned memory kept its earlier look and restoring the package brought back the unfinished edit. We also archived the last tab, reloaded and restored a draft that had never been saved as a package.

## 2026-12-29 · Finding an unused color at a glance

A shooting profile and a package both use color as a visual label. A photographer trying to distinguish four memories wanted a small set of distinct choices. The new box shows every choice together. A check marks the current selection and dots show what other profiles or packages already use.

The same two colors run across the top of a memory column and appear in its small dropdown icon. We kept existing hand-picked colors intact. Tests checked all 24 labels against the same simulated camera settings and verified that the proposed camera changes stayed identical.

## 2026-12-29 · Hiding a shooting profile without changing a memory

A profile can be in two places at once. M1 can hold the latest save while M2 uses an earlier version and a local adjustment. Archiving the profile now removes it from the choices for new assignments while leaving those two working copies alone.

In the browser test, we archived the last named profile from M2, reloaded and restored it. M1 and M2 retained their different white balance adjustments. The other columns offered the latest save again. The test also compared the simulated card and the saved versions before and after the round trip.

## 2026-12-29 · Keeping the original while trying a variation

A photographer can now change one setting in a memory and save that variation under a new name. The copy uses the version actually loaded in the column. That distinction matters when another column has already saved newer settings.

In an offline browser test the original kept f/4 while its copy reopened at f/5. We also checked a case where the settings were identical. The camera file contains neither the local name nor the chosen color, so Read cannot distinguish those two entries. It leaves the draft unnamed.

## 29 December 2026 · One name across four memories

Two slots can use the same shooting profile while keeping different apertures or even different saved versions. Rename now follows the shared profile identifier. Create a copy still gives one column its own independent profile. The dialog identifies the affected slots before the photographer confirms the name.

In a simulated workspace, M1 kept an unsaved f/5 and M2 kept f/4 under the same new name after an offline restart. Desktop checks also caught a smaller font inherited from the selector’s inner button. The larger title now wraps to two lines above the four profile actions. The orange stripe used to follow the last column touched and cover the assigned color. Each action already names its target, so we removed the stripe and kept focus on the control itself. No camera files were involved.

## 29 December 2026 · The controls that stay in view

With every section expanded, adjusting a Creative Style near the end of the list used to mean scrolling again to reach Save. The three actions photographers need while editing now sit below each profile title. A menu beside the color holds the less frequent library operations and repeats the memory number and name.

A desktop test caught a popup that opened at the edge of the window. Another caught a menu whose controls sat side by side outside the visible area. We now check the popup’s position and that all four actions fit without scrolling. The simulated card still shows Loaded, Current or Review. Physical folders remain read-only.

## 29 December 2026 · A backup outside the browser

A simulated card backup and the profiles it protects used to live in the same browser database. Clearing site data removed both. A dedicated computer folder now holds an optional portable copy. The same import workflow checks either a downloaded export or an automatic backup.

The browser commits the working copy first. A separate writer checks the destination and prior contents, updates just its own JSON and reads it back. An unexpected change pauses the folder copy. The camera reader still opens only the four fixed memory filenames in read mode.

We tested a temporary disk directory and isolated Chrome file handles, including removal of the test site’s browser data and reimport of a profile, draft and memory snapshot. A web app cannot identify the physical medium behind every folder, so the setup explicitly calls for a dedicated folder away from SD cards.

## 29 December 2026 · What happens after closing Chrome’s last manager tab?

The native macOS folder chooser opened a dedicated test folder. Chrome asked separately to view the folder and save changes. Closing the last manager tab ended that access in this test. The next visit remembered the folder and showed a paused backup. Choosing **Allow this time** on reconnect caught up with a draft made during the pause.

A separate reader verified six versions of one Demo JSON file. Disconnect stopped updates and preserved the last copy. Loading that file into a fresh workspace in memory recovered the saved profile, a different draft, both picture profile packages and a simulated four-slot snapshot. We left persistent access untested. No camera media was involved.

## 29 December 2026 · A white balance change blocked by PP9

An unrelated white balance preview hit a Gamma and Color Mode warning in an unused bank. That same warning appeared in 195 archived files. None had PP9 active. Restricting the review to the active and explicitly included banks preserved every untouched bank and cleared those warnings. Whole-package validation still checks all ten looks.

We compared 229 archived files with their own decoded settings and got identical bytes every time. All 57 complete sets also survived snapshot and archive verification. The release now starts disconnected. A photographer can compare a draft with a selected original, recheck all four files and export the originals.

The separate test harness wrote one generated M4 in a temporary computer folder, checked neighboring files and restored the original bytes after a second backup. That exercise used a local test adapter. Chrome on a removable card may behave differently. Both the simulator and the candidate writer stay outside the release.

## 29 December 2026 · A card that Chrome called private

On the first disposable card, the reader saw `PRIVATE` and the browser returned `private`. The selection failed before any slot was read. A diagnostic build recorded the native handles and verified that every child directory and DAT name retained its expected spelling. Both exported snapshots matched the independent copies. The M4 preview changed one white balance value and its checksums. The before and after inventories matched.

The manager now accepts the two observed root spellings on the read path only. We kept exact child and file checks and added browser coverage for lowercase selection. Physical writes remain disabled.

## 29 December 2026 · One memory file, two permissions

We picked M4 twice on the disposable card. Chrome confirmed the two handles referred to the same entry. After approval, only the independently selected file had edit permission. Resolving M4 from the folder still required a prompt. No write stream was opened on the card.

The experimental writer now keeps the selected handle for one operation. The test checks it against a fresh lookup at each step, then compares both views after closing. Restore requires a fresh selection and a new backup. These operations run on test doubles and temporary files only.

For reading, the manager can now follow the remaining Sony path from the card or any of the four folders. This lets someone who opens SETTING by mistake continue without starting over. We recommend PRIVATE for narrower access and keep the full path requirement for the experimental writer.

## 29 December 2026 · When a perfect readback missed an edit

Chrome kept the original visible while a new version waited in a temporary file. It even found a free name beside two existing swap files. Closing the tab before committing left the original intact on the test Mac.

Then we let a separate Mac process edit the target just after the last comparison. We saw that edit reach disk. Chrome completed its save and read back exactly the bytes we had planned. The other change was gone. We repeated the test in a regular window and an Incognito window with the same outcome.

We kept physical writes disabled. The [test report](docs/WRITE-TESTS.md) separates the external conflict from the cases where Chrome protected a file or the journal helped us recover.

## 29 December 2026 · Why an M2 change stops an M4 review

The backup covers all four memories. If M2 changes while we are reviewing M4, the backup no longer describes the card in front of us. The preview now tells the photographer which slot changed and asks for a fresh connection. The draft stays in the editor.

We tested that sequence with generated files in Chrome. In a separate rehearsal we changed M2 while processing M1. The test writer stopped before requesting permission for M4. We also added a short warning about leaving another memory editor open, since an edit made just before the save completes can still go unseen. The physical writer remains disabled.

## 29 December 2026 · Two temporary files on the card

The internal Mac drive had led us to expect one temporary file. On the disposable ExFAT card the observer stopped as soon as it found a second name. We cancelled and checked every original before looking more closely.

Beside the temporary copy of M4 was a smaller AppleDouble metadata file. Both appeared when Chrome opened the stream. Both disappeared after cancellation, including when the stream had already received a copy of the original bytes. The folder timestamp changed. Every existing file kept the same contents and modification time.

That gives us a precise check for this card and browser. A successful cancellation still leaves a separate question for a future trial. What remains after a completed save?

## 29 December 2026 · The original bytes came back

For our first completed browser write on the disposable card, we moved just one white balance adjustment. That meant checking 23 bytes, since the camera also stores checksums. The edited file matched the prediction. A second browser session restored the original and we compared all four memories again.

The swap files disappeared as they had during cancellation. This time a hidden file named `._CAMPRO04.DAT` stayed beside M4. We left it untouched. We can now distinguish two questions for the next camera test. Does the camera recall the restored memory with that file present? And does it recall a deliberately edited setting?

## 29 December 2026 · Did the camera keep the edit?

The hidden Mac file stayed on the card for two camera visits. First the owner recalled the original centered white balance. Then a new browser save moved it three steps toward amber. M1 used Cloudy, so switching to M1 and back gave us a visible way to check which memory was active. M4 came back at A3 even after a power cycle. Its bytes and the hidden file matched the copies we had taken before that camera visit.

For the next step we brought the test into the four-column manager. We can now rehearse a permission refusal, the wrong file, a changed neighbor and an interrupted commit without asking a photographer to move the card between devices. The new test keeps A3 and adds a magenta shift. Camera verification of that combination through the manager is still ahead.

## 29 December 2026 · What happens if the second save stops halfway through?

The camera kept the amber and magenta adjustments together. All four memories matched the copies from before ejection, right down to the last byte. That gave us a reason to try several slots in one review.

For that experiment we used generated browser files. We closed a tab just after Chrome finished M2, before the manager could record that the new contents were correct. On reopening, the log called M2 unverified. The file itself already matched the planned result. M1 had finished, M3 was never selected and only M4 still needed the edit.

That distinction changed the recovery screen. It shows the last recorded step beside what the manager can read now. The photographer can decide whether to keep the result, review the remaining changes or restore selected originals. We still need to test the multi-slot workflow on disposable hardware.

## 29 December 2026 · Chrome remembered a permission we expected to expire

We stopped after the second memory finished, with all streams closed. The manager saw that M1 and M2 were complete and offered M3 and M4. Then the trial stopped again. Chrome still remembered permission for M3, even though we had just picked it again. We removed the grant, confirmed that the first two files were intact and finished the trial. The camera passed all four checks. Every memory matched its planned bytes after the card came back.

That experience changed the next version. A photographer still has to select the exact file again. If Chrome remembers access, the manager asks whether to use it for this review. It refuses broad edit permission on a folder. The final confirmation is separate.

The next question was where the backup lives. Two folders can sit on the same card. We added a setup step that verifies the copy while the card is physically out of the reader. We rehearsed removal in browser storage. The real removal check and the updated permission flow still need a supervised test together.

## 29 December 2026 · One directory, two spellings

Chrome showed PRIVATE when selecting the folder and private when walking down to the memory file. The Mac identified the same directory both ways. Chrome couldn’t link the selected file back to the folder, so the trial stopped before requesting an edit. By then the photographer had already ejected the card and verified the backup.

We repeated the pairing with consistent spelling. Cancellation, four changes and restoration all passed. The camera recalled the restored memories and all four files came back byte for byte.

The next build asks for a read-only M1 check before ejection. When the two pickers disagree, the photographer can choose the card’s top level for a separate check. That lets us reject two genuinely different folders even when they hold identical copies of the memories. We have rehearsed this fix with generated files. The native Mac picker check is still ahead.

## 29 December 2026 · The spelling changed twice

During Round E the manager correctly verified the two paths. Then Chrome switched spelling again on the very next file selection. We finished the supervised trial by navigating manually, restored the memories and checked them on the camera.

The correction was to remember both verified directories during a connection. Each new file still needs an independent match. In a read-only trial, M2 and M4 started in lowercase private and came back through uppercase PRIVATE. Both passed on the first selection. We also rehearsed a duplicate folder appearing after approval. The test stopped before any stream opened.

## 29 December 2026 · Turning a supervised test into a personal tool

After four successful camera checks we compared the restored memories again. All four matched their originals. The reader had returned the same uppercase folder throughout this trial, so the alternate spelling still has less evidence.

We gave the personal writer its own localhost address. That keeps its file permissions and backups separate from the everyday preview. It also means an existing library needs a deliberate export and import. In the new build we interrupted a generated four-slot save at M2, reopened the workspace, finished the remaining slots and restored the originals. That rehearsal leaves the physical card untouched.

## 29 December 2026 · The same folder twice

A second picker expected the card root. Selecting private again caused a confusing error. Our new rehearsal starts from a single directory and follows the Sony path. This simplifies selection at a cost. Chrome can edit every file within the selected directory, so the app must enforce the four-file boundary.

After restoring all four generated memories, reconnection failed. The latest backup contained the state just before restoration. Comparing the current files to paired, verified snapshots fixed the restart. It also highlighted why a saved profile and a physical card need separate identities.

## 29 December 2026 · Two cards called Untitled

A folder name makes a poor card label. Replacing one SD card with another can leave the same path in Finder. Even four matching memory files might just mean both cards were set up for the same shoot.

We tried an optional text file containing a random ID. The photographer’s nickname and color stay in the workspace. In an isolated Chrome test we registered two cards with identical memories, edited separate drafts and replaced the marker during a review. The app stopped before opening a memory stream. Copying both the ID and the settings remains indistinguishable from the original. Testing the marker in the camera comes next.

## 29 December 2026 · What does the first memory save create?

The registration test survived a camera round trip, including four photos and recall of the four restored profiles. The owner then formatted the disposable card in the camera. The app marker disappeared while the Mac still reported the same volume UUID. Sony had written the model into its media XML, but there was no memory folder or DCIM yet.

Saving only M1 created two folders and a 4,608-byte file. All existing Sony files matched their earlier contents. That gave us a narrow test. Could the browser add just the three missing files? A separate Chrome trial copied verified originals into M2–M4 and checked all four. Independent readback matched, including the untouched M1. The next question is whether the camera recalls them.

## 29 December 2026 · Starting with no memory folder

The camera recalled the three added memories alongside M1 and kept all four after a power cycle. Their bytes still matched on return. For the next trial the owner formatted the card in the camera and left it empty. We kept exactly the same four profiles so we could test what happens when Chrome creates the folders too.

Chrome built the two directories and copied each profile into its own slot. The Mac added a small hidden companion for each new directory as well as for each memory. The original Sony files were unchanged. We verified the four copies and ejected the card. The camera still needs to confirm recall with this layout.

## 29 December 2026 · From copying files to choosing profiles

The α7 III recalled all four memories after the browser created their folders. The returned files still matched the originals. That answered the question about the directory layout. The next question was what a photographer should see when a card has just two memories.

In the integrated trial, the review marks existing slots as preserved and names the source for each empty one. A backup taken at this point contains a mix of originals and proposals. Calling all four camera originals would give an untested file the wrong history. We separated those receipts and took a fresh capture after readback. The combined camera test comes next.

## 29 December 2026 · Two versions of M1

We gave each slot a different JPEG look. The first came from a saved profile and the other three came from drafts. After Chrome created the camera memories, we registered the card, reloaded the app and recognized the card without picking a folder again.

A temporary magenta adjustment exposed an important distinction for the interface. Restoring M1 returned every byte on the card to the original recipe. The draft still showed the edit. Undo brought the draft back in line, and a separate check matched all four drafts to the camera files. A photographer should be able to see that distinction before the next write.

The owner then recalled all four memories, turned the camera off and tried again. All four checks passed. The decisive setting in M1 was the centered green/magenta axis. The camera showed the restored amber shift alone, and every memory came back byte for byte as planned.

## 29 December 2026 · A name for an unsaved look

Three identical labels made it hard to tell which draft would go into which slot. The setup screen now checks the current values against the local recipe pack. An exact, unique match gets the recipe name. Change the white balance and the description follows the new settings. This also works when someone entered the same recipe by hand.

We brought the tested card workflow into the personal manager. The result of a restore now calls out the columns whose settings still differ. In Chrome we restored M1, checked the original bytes and saw the temporary adjustment still in the editor. That leaves the photographer free to save the edit or read the restored memory back. This rehearsal used browser storage. The physical card evidence comes from Round M.

## 29 December 2026 · When Read only connected the card

With the card disconnected, I clicked Read M1, picked a card and saw the same old settings. The picker had done its job. The app had forgotten which slot I wanted. We now carry the requested slot through card selection and check the receiving draft before replacing it.

The other clue came from a backup prompt. Chrome could ask for access again even though the app knew the folder. In a controlled browser test we let that happen halfway through registration, denied access and compared every test file. The card was unchanged. After permission returned, the form still had its name and draft choice. Registering still took a separate click.

New users can now edit and download a library before touching a card. The personal writer still needs an independently verified backup. This iteration used isolated browser files. The earlier camera test remains the hardware evidence.

## 29 December 2026 · Why take the card out to make a backup?

A folder called MacBackup could be on the very card we want to protect. During a new pairing we take the card out, open the backup and compare all four originals. That answers the practical question a photographer cares about. If the card disappears, can I still get my settings back?

For [Stage 8](docs/WRITE-TESTS.md#stage-8) we used a fresh Chrome session to leave the regular workspace alone. After one temporary change to M1, the restore put back every original byte of the four memories. The editor kept the temporary draft and explained the difference. Undo brought it back in line with the card. One hidden Mac metadata file changed even though the restored Sony file matched exactly.

## 29 December 2026 · Keeping the card in the reader

The first backup used to interrupt setup just as someone had picked the right card. We asked them to eject it, remove it, choose a folder, put the card back and find it again.

Selecting the whole card gives Chrome enough information to reject a backup folder inside that selection. Starting with PRIVATE alone would miss a folder beside it. The new screen asks for the whole card once and keeps it connected while the app checks the saved copy. Someone who wants to prove the copy still opens with the card out can run that check separately.

An early test caught a hang. Saving the first snapshot triggered an automatic backup while setup already held the lock for that folder. The first snapshot now goes straight to browser storage within the same operation. The app checks the external copy before making the pairing available. These results come from isolated Chrome files. The disposable card check is next.

## 30 December 2026 · Why does Read M1 ask to edit my card?

The disposable card stayed in the reader through backup setup. After ejection the Mac copy still contained all four original memories, byte for byte. But the first button I used was **Read M1**, and Chrome asked to edit the card.

The picker had requested both permissions up front. That saved a prompt for someone who planned to write, at the cost of asking every photographer for edit access before they could see a single setting.

The personal manager now keeps the selected folder and asks to edit it only when a confirmed action needs a change. Linking an existing card ID stays local. Creating a new ID changes the card. The header reports the permission Chrome actually grants, including an earlier grant it remembers. The isolated tests covered both answers to the prompt. The next check is the native Chrome prompt with a real card.

## 30 December 2026 · What does Saved mean?

The browser was already keeping drafts, yet every column still offered to save the same profile again. A photographer looking at M1 needed to know whether those settings were already in the library. The column now shows **Saved** when it matches its assigned version. The first save pairs the name with a color. The view controls fit in the corner that used to count assigned slots.

Chrome tests covered canceling a color change, saving a gradient, reopening offline and undoing an edit. Card status stays separate. In an earlier physical check that day, restoring M1 put the original bytes back on the disposable card while the editor kept the local A3 adjustment. A saved profile and the contents of a card can legitimately differ.

## 30 December 2026 · What should Write M1 do?

Clicking Write under M1 used to bring up four checkboxes. On a card that already matched, the next screen explained that nothing would change. Both screens asked the photographer to do work the app could do by itself.

Each column now names its destination. The first confirmation shows the slot and card, with an option to skip future prompts. The app remembers that choice only after reading back a successful write. It still copies all four originals before changing one. Restoring a backup still asks which originals to put back.

In Chrome we changed four browser-generated memories one at a time and compared the other files after each write. We also stopped a simulated M2 write after the file closed. On reopening, the manager required a recovery decision even with ordinary prompts turned off. This check used browser storage. The new shortcut has yet to be exercised on physical media.

## 30 December 2026 · One corner for all four memories

The empty space above the settings labels was just wide enough for another set of controls. We tried three layouts and chose the one that lined up a package name with the individual profile names. A strip of four colors shows which slots it represents.

The manager already knew how to save a set of memories. That let us bring back named arrangements without a separate library page. Saving the arrangement leaves the four shooting profiles and the card alone. Reading all four memories is one undoable edit.

With simulated cards in Chrome, we changed all four slots together, then changed only M1 and M4. The second write skipped M2 and M3. We also changed a file during a read confirmation. The manager stopped before replacing any draft. This new control still needs a physical card trial.

## 30 December 2026 · Starting fresh

Choosing New package used to copy whatever was already on screen. The mistake was easy to miss when testing an empty library. We now test with edited profiles in place. New package starts each slot at its defaults, while Save current as preserves an arrangement under a second name. We checked both actions in Chrome, including cancellation and Undo, with no physical card involved.

## 30 December 2026 · A color picker tripped the card safety check

The standalone test scans the built app for file deletion calls. Closing a color picker used the same method name to remove a panel from the page. A second cleanup path exposed the weakness in an exception that covered just one line. Both paths now use the browser’s `removeChild` method, and the test scans the whole bundle.

The desktop test also caught missing SD card arrows at a window width of 1,100 pixels. Smaller icons keep the direction of each transfer visible. The package copy action now lives in the Memory Manager menu under **Create a copy**.

## 30 December 2026 · Checking the four-slot controls on a card

We rotated four ISO values so a slot mix-up would be easy to spot. Before clicking Write all we calculated the expected files independently. Every byte matched on the card, both after the temporary write and after restoring the originals. The [trial notes](docs/WRITE-TESTS.md#memory-package-trial) explain the four extra files macOS left behind.

## 30 December 2026 · Finding the right Vintage Warm

Two PP2 banks can have the same name and different settings. A saved weekend package can also point to an earlier version of a profile that has changed several times since. Those were the first two cases we used to design the [Library](docs/MANAGER.md#unified-library).

The details pane follows saved references and shows value matches separately. To test copying, we opened a package with an unsaved edit, then copied a different package with two empty slots. The copy kept the two gaps and the first edit survived. A separate test captured fractional white balance shifts, applied them to a draft and reversed the change.

We ran these checks offline in isolated Chrome workspaces with generated data. They test how the software handles saved settings. Camera recall and the appearance of a JPEG still need their own evidence.

## 30 December 2026 · One setup, two ways to choose a look

Indoor Family describes what the photographer is shooting. Vintage Warm describes how the JPEG should look. A saved setup keeps both choices together. The second selector in each column lets a photographer change the look without reloading the exposure or focus settings.

One useful distinction emerged in testing. A PP assignment can identify a saved set and version. Two Creative Style recipes can have exactly the same adjustments. In that case the header shows the camera style and the picker can show more than one match. The Library distinguishes stored assignments from matching values.

Chrome checks used generated workspaces and card files. Browsing a different PP set and pressing Escape preserved the drafts. Choosing a bank changed one column and Undo brought it back. The video outline reserves a place for future controls. This work establishes no new camera mappings or visual color matches.

## 30 December 2026 · Why a shutter-priority memory can be video

Two memories can both read S at 1/250 and mean different things. The exposure program describes who controls aperture and shutter speed. Another pair of bytes distinguishes stills, Movie and Slow & Quick Motion.

In a read-only review of 80 original files, the previous check caught all 54 Movie memories and missed all 25 S&Q memories. Two video memories also recalled manual focus while the stills focus field continued to say continuous autofocus. The manager now checks both family indicators first, reads video focus separately and keeps video out of the stills editor.

The distinction matters for audio too. A camera can keep a Movie recording level while S&Q locks audio off. Showing the retained number as the active setting would give a photographer the wrong expectation. The viewer now separates those values and lets the photographer inspect the stored codes.

We compared all 80 files with the observation record. Generated mixed-card tests demonstrated an individual stills write and restore while protected slots stayed untouched. These are software checks. Only 56 original recalls have been reported, and this work did not test footage or edited video recall.

## 30 December 2026 · Two settings, two different checksum results

For the first video edits, the camera had already made a useful prediction. On the S&Q card, M1 held Fast and M2 held Slow. On the Movie card, M3 had Picture Profile Off and M4 had PP2 selected. Each pair differed at exactly one settings byte. We could therefore compare every byte of our predicted settings with a camera original before writing.

One easy mistake would have been to expect both settings checksums to change. The camera stops that calculation before the AF drive byte. Changing drive speed affected the trailer alone alongside the setting itself. Switching off PP2 affected both the check byte and the trailer. The [two readbacks](docs/WRITE-TESTS.md#isolated-video-trial) matched those predictions. The next question is whether the camera recalls the edited slots and records the expected footage.

## 30 December 2026 · Fitting eight video checks into two cards

The first pair of edits left six slots available. Before putting the cards back in the camera, we used those slots for [six more experiments](docs/WRITE-TESTS.md#six-video-edits). Each used a setting the camera had saved in an earlier round. We kept the two earlier edits untouched.

The most useful comparison may be the quietest. M3 and M4 on the Movie card had identical settings after V12. We turned audio off in M3, leaving the stored recording level alone. Reading those files back shows exactly one settings byte separating them. Speaking during both clips will let us compare the results when the cards come back.

## 30 December 2026 · A shutter threshold and a shutter speed

A fixed-aperture lens gave us a useful check on three settings. A photographer lowered the Auto ISO ceiling and set the shutter threshold to 1/60 s. All four memories came back at f/4.5, with the same two Auto ISO codes. The later photos held at 1/60 s without reaching the new ceiling.

There were two places where 1/60 appeared. The camera stored the last exposure as a fraction and saved the automatic exposure threshold separately. We tested the [three settings](docs/FIELDS.md#indoor-exposure-check) on copies and left that fraction untouched. The camera still needs to recall a software-edited copy to confirm the result.

Two memories also came back with identical settings. A matching set of colors can help a photographer recognize a setup, but matching settings alone cannot tell us which slot produced a photo.

## 31 December 2026 · Bringing camera edits home

The most useful clue on the first import was a colored dot. It helped the photographer remember which look had been in each slot. Two memories had the same settings, so even a perfect comparison could leave us guessing which setup to update.

The [new save flow](docs/MANAGER.md#update-a-shooting-setup) puts the previous setup first and lets the photographer choose. The preview lists differences and identifies values the camera left unknown. A missing exposure compensation reading, for example, leaves the saved value intact. One preview caught a subtler case. The camera reported Continuous without a rate. We now keep a saved speed such as Mid when both setups use Continuous.

We tried each of four archived memories against a different setup, then restored the earlier settings. The four comparisons found 11, 10, 11 and 8 changed settings. The other columns and the saved memory set kept their original assignments. These were local library tests with archived files. The card writer and camera file format stayed the same.

## 31 December 2026 · Two shutter speeds in one memory

In an early test we changed a fraction that looked exactly like a shutter speed. The camera kept its old setting. Later we left that fraction alone and changed a second field, a two-byte number that advances in thirds of a stop. The camera followed the second field. When the photographer saved four of those memories in the camera, it updated the fractions to match.

That distinction now matters in [Memory Manager](docs/MANAGER.md#mixed-memories). In S and M, the editor writes the command. The inspector keeps the old fraction available as a separate reading. The same approach helped with burst speed. One flag says Continuous, but two other bytes distinguish Lo, Mid, Hi and Hi+.

We also found a limit to prediction. The early stabilization codes looked like a neat sequence of focal lengths. Later samples broke it. The menu now offers the 14 lengths we observed. Two self-timer settings produced the same changes, so those still need camera input.

The [two-card test](docs/WRITE-TESTS.md#mixed-card-writer) used the ordinary personal writer. The eight restored Sony files matched exactly. The disk inventory still flagged eight small changes. They belonged to existing macOS metadata files. Recording that difference separately lets us say precisely what restoration achieved.

## 1 January 2027 · One dial, four memories

A photographer preparing four family setups saw an amber warning naming all four memories. It left out the most useful detail. What did the photographer need to do?

The confirmation now reads the planned manual adjustments and groups identical requests together. Four requests for zero exposure compensation give one instruction for the dial. If M2 needs a different value, it gets its own line. The control lives in Advanced, where an existing reminder remains available. We tested the dialog with simulated memories in Chrome.

## 1 January 2027 · Getting past the Read loop

Selecting Movie exposed the recording controls but disabled Write. Following the prompt to read the slot reloaded Photo. The editor understood the new type while the writer required the old one.

We kept the same-type compiler and gave it a camera-created file of the requested type for that exact slot. Before opening a stream, the writer rebuilds the change from the reviewed values. Restore uses the original snapshot. This matters because switching the dropdown back cannot reconstruct every hidden byte.

[Offline results](docs/WRITE-TESTS.md#memory-type-conversion) cover all six directions. We then prepared two cards for camera recall.

## 1 January 2027 · Six conversions and two controls

Both cards started with Photo memories. We used four slots twice, first to create Movie and S&Q sources, then to convert those sources into the other modes. That left two slots untouched for comparison.

The owner recalled [all eight final memories](docs/WRITE-TESTS.md#memory-type-conversion) successfully. This gives us one camera example in each direction. The practical result is that a photographer can choose Movie on a Photo slot and write the new setup directly with the personal build. Reading the slot again would bring back the old Photo setup.
