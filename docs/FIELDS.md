# A7 III CAMPRO field notes

[Memory type conversion](MANAGER.md#changing-memory-type) uses a complete target-type template for the slot. The type markers at decimal offsets 379 and 1468 must agree. The writer keeps bytes 0–52 from the source, preserves mapped PP banks and WB shifts before applying requested edits, and carries through an unchanged known aperture. Unmapped payload bytes come from the destination template. The existing compiler handles supported edits and seals the checksum and trailer. The [six camera recall checks](WRITE-TESTS.md#memory-type-conversion) confirm the requested modes for those examples. Other differing bytes remain unmapped.

[Setup updates and version history](MANAGER.md#update-a-shooting-setup) use the applicable settings for each memory type. A missing reading keeps the destination value during an update. If both setups use Continuous, an unknown rate keeps the saved Lo, Mid, Hi or Hi+ selection. Single and Continuous can still replace one another. A known zero or Off is a value and can replace the old setting. Restoring a version uses its saved settings, including any unknowns. Prior setup IDs, names, colors and revision numbers stay in the app and its backups. This change adds no file offsets or camera write permissions.

The [slot look picker](MANAGER.md#slot-look-picker) reuses the existing Creative Style, white balance, dynamic range, Picture Effect and PP fields. A memory set groups slot settings in the app. Display names and categories add no camera bytes. See [Video memories](#video-memories) for the separate read-only interpretation. The 383-row JSON field list remains the stills layout.

[Round N](WRITE-TESTS.md#round-n) leaves the camera format and write allowlist unchanged. A recipe label requires a unique match across every setting specified by the look, including zero values. Restore reminders compare known decoded settings, including inactive banks, with the corresponding draft. Neither label is stored in camera files.

[Round M](WRITE-TESTS.md#round-m) changed only the Auto green/magenta byte at offset 439, the payload check at 53 and trailer bytes during the temporary M1 write. The pre-write bytes were restored. The camera recalled Auto A3 with the green/magenta axis centered, and the returned file still matched the restored bytes. No field grades changed.

[Round L](WRITE-TESTS.md#round-l) normalizes the private template timestamp to `20000101_120000` at byte 18 and recomputes byte 52, payload and trailer checks. A slot always starts from its own validated template or a verified original of its own number. A Creative Style patch is separate from a PP bank. Explicit zero is meaningful. Omitted settings stay in the draft. No field confidence changed.

The [directory trial](WRITE-TESTS.md#directory-trial) keeps the same camera fields. Its one extra file is an optional root-level `PROFILE-MANAGER.TXT`. This fixed-format text contains recovery guidance, format version 1 and a random UUID. No nickname, color, camera serial or settings are stored in it. It is outside the Sony memory layout and is never included in CAMPRO checksums.

[Round K](WRITE-TESTS.md#round-k) created the two missing directories and copied the same four validated originals. This changes no field mappings or confidence grades.

[Round J](WRITE-TESTS.md#round-j) uses the complete original bytes for each respective slot, including its embedded name at offset 38. No field values, checksum rules or confidence grades changed.

[Round F](WRITE-TESTS.md#round-f) repeated the focus-mode change and restore across M1–M4. Personal mode uses the same verified field list. No inferred values gained write access.

[Round E](WRITE-TESTS.md#round-e) repeated the focus-only test and confirmed the restored memories survived camera recall. The alternate folder paths affect file selection only. All field mappings and confidence grades are unchanged.

[Round D](WRITE-TESTS.md#round-d) exercised the existing focus mode field at offset 722 (0x02D2). M1–M3 switched from AF-C to AF-S and M4 switched from AF-S to AF-C before exact restoration. Folder spelling is a browser path issue and changes no field mappings.

The supervised M4 test kept Auto WB at A3 and moved Green/Magenta from center to M2. Only offset `0x01B7` (439), the check at `0x0035` and 20 trailer bytes changed. All 4,608 bytes matched the planned output after camera recall. The [four-slot tests](WRITE-TESTS.md#round-a) use the existing confidence grades. They add no new field mappings.

The two temporary entries seen in the [ExFAT cancellation trial](WRITE-TESTS.md) are outside the four CAMPRO memories. Their names do not qualify them for import or restoration. The subsequent [M4 write and restore](WRITE-TESTS.md) changed Auto WB at `0x0199` from 0 to 3, the settings check at `0x0035` and 21 trailer bytes. The additional `._CAMPRO04.DAT` is metadata and must never be selected as a memory. No new fields were mapped.

[Interruption tests](WRITE-TESTS.md) use byte comparisons against the saved original and the planned output. A third version can pass every camera checksum and still represent a competing edit. It must stay unresolved. The connected reader also checks file identity and the modification time reported by the browser. These are session checks outside the CAMPRO data. No field mappings changed.

Shooting profile names, package and look names, archive status for shooting profiles and packages and user-selected shooting profile and package colors or gradients are local metadata. Gradient identifiers refer to fixed pairs in [the palette](../app/palette.js). They have no CAMPRO offsets. Read and Review each target the named slot. Review compares proposed bytes without writing the card. Renaming changes only the local name across the profile’s saved versions. It leaves the CAMPRO data and checksums unchanged. The manager compares decoded settings to recognize a saved profile. A copy with identical settings and a different name or color creates an ambiguous match. An unknown or ambiguous match stays unnamed.

The optional automatic backup is a portable workspace JSON file stored separately from the camera. It includes the local labels and original memory snapshots. Its archive digest and readback check are independent of the camera checksums. Folder permissions are never exported.

Bank checks apply to the active PP and any additional banks selected for review. Unselected PP values remain byte-identical at the destination. Package validation still covers all ten banks. Across 229 local files, 195 dormant PP9 warnings no longer block unrelated reviews. Four files retain independent review blockers. No new byte mappings or camera qualifications are implied.

Read-only discovery can start at a volume or a selected segment of `PRIVATE/SONY/SETTING/7M3N`. The selected segment also accepts lowercase. All requested descendant names and both external and embedded filenames remain exact. This changes no offsets. The M4 trial compares a centered Auto white balance against A3 at `0x0199`, allowing the settings check at `0x0035` and the affected trailer words to change.

All offsets are zero-based hexadecimal from the beginning of the file. Values are decimal unless marked otherwise. We compare the region `0x0036–0x0FFF` inclusive to separate changes in shooting settings from changes elsewhere. This is a working comparison boundary. The first 54 bytes include the model, camera time, a `1.0` label, file name and varying bytes. The final 512 bytes at `0x1000–0x11FF` are reproducible additive checksums (see the [layout guide](FORMAT.md)). Preserve the complete file. The label alone does not establish firmware version.

Across 228 archived files there are **210 distinct comparison regions and 345 byte positions that vary**. The field map covers 333 of these positions. A setting can use multiple positions, and a changing byte can be an automatically calculated value. Equal comparison regions do not imply identical whole files.

The editor keeps exposure compensation under **Exposure → Advanced**. The write confirmation groups requested manual values by setting and slot. No file offsets changed.

Face/Eye priority in AF, subject detection and exposure compensation have no verified offsets. Keep them unknown on read. A local manual value cannot establish what the camera stored.

The Save check uses a scratch buffer with the Sony timestamp check, settings checksum and all 256 trailer checks. Unmapped and unknown values do not establish camera behavior. A separate digest comparison covers local record integrity. The scratch buffer is discarded. A write uses the target slot and verifies its checksums independently.

## White balance precision

[Sony’s ILCE-7M3 specifications](https://www.sony.com/electronics/support/e-mount-body-ilce-7-series/ilce-7m3/specifications) list 29 positions from A7 to B7 and 57 from G7 to M7. Counting the center gives 0.5 Amber/Blue steps and 0.25 Green/Magenta steps. In the editor positive values mean Amber or Magenta, negative values Blue or Green.

The camera stores a signed whole byte and a separate little-endian signed 16-bit remainder in thousandths. Add the two terms. For B1.5, the whole byte is `FF` (−1) and the remainder is `0C FE` (−500). G0.25 has a zero whole byte and `06 FF` (−250). A change to an integer must clear its remainder. Preserve the adjacent bytes. The 1 preceding each whole byte and 2 preceding each remainder are consistent with size markers. Their role is inferred. The earlier divisor hypothesis was incorrect.

For zero-based storage position `i` use `0x0199 + 2i` and `0x01B7 + 2i` for whole steps, `0x04C7 + 3i` and `0x04F4 + 3i` for the first bytes of the remainders. Menu order differs from storage order. The two data bytes of each remainder sit outside the settings check at `0x0035` and inside the trailer coverage.

| Preset | A/B whole | A/B fraction | G/M whole | G/M fraction | Fraction locations |
|---|---|---|---|---|---|
| Auto | `0x0199` | `0x04C7` | `0x01B7` | `0x04F4` | Confirmed |
| Daylight | `0x019B` | `0x04CA` | `0x01B9` | `0x04F7` | Confirmed |
| Cloudy | `0x019D` | `0x04CD` | `0x01BB` | `0x04FA` | Confirmed |
| Shade | `0x019F` | `0x04D0` | `0x01BD` | `0x04FD` | Confirmed |
| Fluorescent Warm White | `0x01A1` | `0x04D3` | `0x01BF` | `0x0500` | Inferred |
| Fluorescent Cool White | `0x01A3` | `0x04D6` | `0x01C1` | `0x0503` | Inferred |
| Fluorescent Day White | `0x01A5` | `0x04D9` | `0x01C3` | `0x0506` | Inferred |
| Fluorescent Daylight | `0x01A7` | `0x04DC` | `0x01C5` | `0x0509` | Inferred |
| Incandescent | `0x01A9` | `0x04DF` | `0x01C7` | `0x050C` | Inferred |
| Flash | `0x01AB` | `0x04E2` | `0x01C9` | `0x050F` | Inferred |
| Underwater Auto | `0x01AD` | `0x04E5` | `0x01CB` | `0x0512` | Inferred |
| Custom 1 | `0x01AF` | `0x04E8` | `0x01CD` | `0x0515` | Confirmed |
| Custom 2 | `0x01B1` | `0x04EB` | `0x01CF` | `0x0518` | Inferred |
| Custom 3 | `0x01B3` | `0x04EE` | `0x01D1` | `0x051B` | Inferred |
| C.Temp./Filter | `0x01B5` | `0x04F1` | `0x01D3` | `0x051E` | Confirmed |

Round 52 verified Auto A0.5, B1.5, G0.25 and M0.75 plus inactive Cloudy A2.5 and G1.5. All three Round 52 recall tests passed. Round 53 added Daylight A1.5/G0.75, Shade B2.5/M1.25, Custom 1 A0.5/M0.5 and C.Temp./Filter B0.5/G1.75 at 5500 K. The nine remaining presets follow the same inferred layout. Other fractions are available to edit and save locally. Simulated transfers retain unverified fractional settings for manual review. The original M1, M3 and M4 now read Auto A3/G0.5. That historical G0.5 reading is inferred from the newly verified location.

## Indoor exposure check

On 30 December 2026 the camera re-saved all four A-mode stills memories with aperture 450 (`C2 01`), Auto ISO maximum 32 and minimum shutter threshold 6. The original values were 400, 33 and 7. The ISO scale and the reported reduction from 16000 to about 12000 support the 12800 interpretation. The photographs confirm f/4.5 and show 1/60 s throughout the later sequence. They peak at ISO 10000 after the change, so no frame demonstrates the new limit in action.

The personal writer can apply these three settings when active. In tests on the prior files, only offsets 330, 633 and 1179 changed outside the integrity data. The camera also updated the stored shutter denominator and byte `0x02C9`. The writer preserves both. No software-written version of this combination has been recalled on the camera.

## Field reference

**Tested** means the indicated examples were isolated or corroborated across rounds. **Pattern** means a match to a multi-setting test that still needs isolation. **Inferred** means an interpretation or extrapolation that needs a camera check. All readings assume the slots were saved as described. The table covers the tested choices only.

| Setting | Offset | Codes or interpretation | Evidence |
|---|---|---|---|
| Exposure mode | `0x017D` | 1 P, 2 A, 3 S, 4 M | Tested, Rounds 1–5. Original mode reports differed from stored codes |
| Aperture | `0x014A–014B` | Little-endian unsigned 16-bit value divided by 100. 280, 400, 450, 560 give f/2.8, f/4, f/4.5, f/5.6 | Originals and Rounds 1–4. Four camera saves at f/4.5 on 30 December 2026 |
| Fixed shutter command | `0x0140–0141` | Little-endian word in S and M. See the formula below. | V23–26 separated the command from the last reading |
| Stored shutter time | `0x014C–014D`, `0x014E–014F` | Two little-endian unsigned 16-bit integers, numerator divided by denominator in seconds | Storage tested including 30/1 and 1/2 in Round 4. Changing this fraction alone failed in Round 51 |
| ISO | `0x0191` | 0 Auto, 11 ISO 100, 17 ISO 400, 23 ISO 1600, 29 ISO 6400 | Tested, Rounds 1–5 |
| Auto ISO maximum | `0x0279` | 29 for 6400, 32 for 12800, 33 for 16000, 35 for 25600 | Round 3 and Rounds 52–53. Four camera saves support code 32 as the Auto ISO ceiling on 30 December 2026 |
| Auto ISO minimum | `0x027B` | 11 for 100, 17 for 400 | Tested, Round 3 |
| ISO AUTO Min. SS | `0x049B` | 6 for 1/60 s, 7 for 1/125 s, 10 for 1/1000 s | Round 3 and four camera saves at 1/60 on 30 December 2026 |
| Focus mode | `0x02D2` | 2 Single-shot AF (AF-S), 4 Automatic AF (AF-A), 3 Continuous AF (AF-C), 6 Direct manual focus (DMF) | Tested, Round 5. [Focus modes](https://helpguide.sony.net/ilc/1720/v1/en/contents/TP0001661940.html) |
| Active focus area | `0x01DF`, `0x068F`, `0x0697` | 1 Wide, 2 Center, 4 Flexible Spot, 11 Zone, 12 Expand Flexible Spot | Require three equal values. Round 54 isolates 11 and 12 for stills. Original M2 code 12 is an inference for a possible movie memory |
| Flexible Spot size | `0x01F3`, `0x06A5`, `0x06A7` | 0 S, 1 M, 2 L | Require three equal values for area 4. Preserve size under other areas. Round 55 M1 vs M4 isolates Small vs Medium. All three sizes qualify for preview |
| Separate value | `0x01DD` | 1, 4, 4, 4 in Round 54 | Raw reference only. Purpose unresolved. Preserve unchanged |
| Drive | `0x018D` | 0 Single, 1 observed with Continuous Hi | Tested, Round 2. See the two speed bytes below |
| White balance mode | `0x0197` | 1 Auto, 2 Daylight, 3 Cloudy, 4 Shade, 5 Fluor. Cool White, 6 Fluor. Day White, 7 Fluor. Daylight, 8 Fluor. Warm White, 9 Incandescent, 10 Flash, 11 Custom 1, 12 Custom 2, 13 Custom 3, 14 C.Temp./Filter, 18 Underwater Auto | Tested, Rounds 2, 6, 11, 20, 21, 24 and 25 |
| Priority Set in AWB | `0x05CE` | 1 Standard, 2 Ambience, 3 White | Round 26. Stored when another WB preset is selected. Camera recall outcome unreported |
| Preset shifts | `0x0199–0x01D3` plus fractional fields above | Whole steps every two bytes | Fourteen non-Kelvin presets tested, including Day White with partial isolation |
| Manual Kelvin | `0x01D5` | Byte × 100 K, selected when WB is 14 | Tested 3200, 4000, 4500, 5000, 5500, 6000, 7000 and 7500 K in Rounds 11 and 13. Other temperatures inferred |
| Kelvin Amber–Blue | `0x01B5` | 0 centered, +1…+3 amber, −1…−3 blue | Tested in Kelvin mode, Rounds 11–13 |
| Kelvin Green–Magenta | `0x01D3` | 0 centered, −1…−3 green, +1…+3 magenta | Tested in Kelvin mode, Rounds 11–13 |
| Stored focus X | `0x0709`, `0x070F`, `0x0715` | 3200 at center, 4700 after five taps right | Three unsigned little-endian 16-bit readings. Round 55 corrects the former temperature label |
| Stored focus Y | `0x070C`, `0x0712`, `0x0718` | 2400 at center, 1727 after three taps up | Same encoding. Raw coordinates are viewer diagnostics only. No position control, profile matching or transfer |
| Metering Mode | `0x01D9` | 1 Multi, 3 Center, 4 Spot, 5 Entire Screen Avg., 6 Highlight | Rounds 56 and 57. Code 2 remains unknown |
| Spot metering size | `0x05D0` | 2 Standard, 3 Large | Round 57 M1 to M2. Stored outside Spot |
| Spot metering point | `0x05D4` | 1 Center, 2 Focus Point Link | Round 57 M2 to M3. Does not move the AF point |
| Face Prty in Mlti Mtr | `0x073F` | 1 Off, 2 On | Round 56 M1 vs M2. Stored Off in Center and Highlight, active only in Multi. Independent of Face/Eye AF |
| Still file format | `0x0200` | 0 JPEG, 1 RAW, 2 RAW+JPEG | Tested in Rounds 28–29 |
| RAW file type | `0x0685` | 0 Compressed, 1 Uncompressed | Round 29, recall verified in all four slots. Stored when JPEG only |
| Picture Effect | `0x02AF` | Tested 0 Off, 1 Toy Camera, 2 Pop Color, 3 Posterization, 4 Retro Photo, 5 Soft High-key, 6 Partial Color, 7 High Contrast Mono., 10 Rich-tone Mono. | Codes 8 and 9 unknown |
| PP1 Black Level | `0x0315` | −15 to +15 | −5, 0 and +5 tested, other values inferred |
| PP1 Saturation | `0x03A1` | −32 to +32 | −5, 0 and +5 tested, other values inferred |
| PP1 Color Phase | `0x03AF` | −7 to +7 | −5, 0 and +5 tested, other values inferred |
| Picture Profile | `0x0313` | Tested 0 Off, 1 PP1, 2 PP2, 3 PP3, 4–10 PP4–10 | All selectors observed |
| Toy Camera | `0x02B1` | 0 Normal, 1 Cool, 2 Warm, 3 Green, 4 Magenta | All tested |
| Posterization | `0x02B3` | 0 Color, 1 Black & White | Both tested |
| Partial Color | `0x02B5` | 0 Red, 1 Green, 2 Blue, 3 Yellow | All tested |
| Creative Style | `0x0256` | 1 Standard, 2 Vivid, 3 Neutral, 4 Portrait, 5 Landscape, 6 Black & White, 7 Clear, 8 Deep, 9 Light, 10 Sunset, 11 Night Scene, 12 Autumn Leaves, 14 Sepia | Rounds 6 and 15–17. Code 13 is unknown. See adjustment map below. Only Standard adjustments checked on recall |
| Active Style Box | `0x0264` | 255 none, 0–5 Boxes 1–6 | Rounds 17–19. For an active box, `0x0256` repeats its base at `0x0258 + 2i` for zero-based box `i`. [Style Box controls](https://helpguide.sony.net/ilc/1720/v1/en/contents/TP0001653152.html) |
| Standard contrast | `0x020A` | Signed byte, −3 through +3 | Tested in files, Rounds 7–9. Recall confirmed for Round 7 |
| Standard saturation | `0x0224` | Signed byte, −3 through +3 | Tested in files, Rounds 7–9. Recall confirmed for Round 7 |
| Standard sharpness | `0x023C` | Signed byte, −3 through +3 | Tested in files, Rounds 7–9. Recall confirmed for Round 7 |
| Remembered HDR | `0x0202` | 0 no value observed, 1 Auto, 3/7/13 for 1/3/6 EV. 5/9/11 inferred for 2/4/5 EV | Retained even with DRO active or Off |
| Remembered DRO | `0x0204` | 1 Auto, 2–6 Lv1–5. Lv2 and Lv4 inferred | Retained during Off and HDR |
| DRO selection | `0x0206` | 0 Off, otherwise same codes as remembered DRO | Interpret only when 0x0208 is zero |
| Active HDR | `0x0208` | 0 inactive, otherwise same codes as remembered HDR | Takes precedence over 0x0206 |
| APS-C Shooting | `0x05D6` | 0 Manual Off, 1 Manual On, 2 Auto | Round 32, all four combinations recalled |
| Shoot.: Manual | `0x0745` | 0 Off, 1 On | Selectable in both Shooting modes |
| Color Space | `0x0282` | 0 sRGB, 1 AdobeRGB | Round 34, two isolated pairs and four successful recalls |
| Shading Comp. | `0x05D8` | 0 Auto, 1 Off | Round 35 M1/M2 |
| Chro. Aber. Comp. | `0x05DA` | 0 Auto, 1 Off | Round 35 M1/M3 |
| Distortion Comp. | `0x05DC` | 0 Auto, 1 Off | Round 35 M1/M4 |
| JPEG image size | `0x01FA` | 0 L, 1 M, 2 S | Rounds 30–34, all 12 combinations tested |
| Aspect ratio | `0x01FC` | 1 for 3:2, 2 for 16:9 | Round 31 M1/M4 isolated the ratio |
| JPEG quality | `0x01FE` | 0 Standard, 1 Fine, 2 Extra Fine | Round 28 M1–M3 |
| High ISO NR | `0x0287` | 0 Off, 1 Low, 2 Normal | Round 27, M1–M3 |
| Long Exposure NR | `0x0285` | 0 Off, 1 On | Round 27, M1 versus M4 |

### Exposure and drive through V26

- **Fixed shutter** uses `17 × 256 + floor(i × 256 / 3)` where the zero-based index follows the 37 entries of `shutterSteps` in [campro.js](../editor/web/a7iii/campro.js). The endpoints are 1/2 and 1/8000 s. For example, 1/40 uses `0x1555`, 1/125 uses `0x1700` and 1/1000 uses `0x1A00`. Changing the command leaves the separate fraction untouched. Automatic exposure may report a different fraction. Untested steps use the same pattern.
- **ISO** uses 0 for Auto and codes 11–35 for 100–25600. Three steps double the nominal value. Use the table for display rounding. Auto limits use the same scale. Check minimum ≤ maximum. A Log profile may raise the effective floor.
- **Auto ISO minimum shutter** uses codes 1–13 for denominators 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000, 2000, 4000 and 8000 in Photo P/A with Auto ISO. Standard and relative thresholds stay manual.
- **Continuous drive** requires 397 = 1 and identical speed bytes at 391 and 734. Values 0–3 are Lo, Mid, Hi and Hi+. Preserve the speed pair on Single. V26 observed 397 = 2 with subtype 399 = 0 or 1 for bracketing. Two distinct timer reports shared 397/399/1197 = 7/5/1. The app does not author those subtypes. A still with 728 = 1 can retain a misleading AF value at 722. Check focus on the camera.
- **Metering** uses 473 for mode and 1488 for Spot size. Face priority at 1855 uses 1/2 for Off/On in the photo mapping and 0/1 for video. V26 directly checked S&Q Off. Do not assume both values have been recalled independently in each family.

A value marked **Inferred** follows a shared pattern without a matching example in the relevant evidence table. The app permits supported patterns for shutter, sensitivity, audio, white balance, styles and Picture Profile parameters. A memory file passing integrity checks does not demonstrate camera behavior. Only f/4 and f/4.5 are enabled for physical aperture edits. Other apertures, exposure compensation and Face/Eye AF requests still need camera input.

**Basic controls.** Metering mode, RAW file type, aspect ratio and manual Kelvin appear in Basic when editable. Hiding a control has no effect on its stored value. The same file offsets apply in both views. Kelvin remains stored under other white balance presets and RAW file type remains stored under JPEG.

**Stored and active settings.** In A, S and P, read the mode before interpreting a stored shutter speed or aperture. A value chosen automatically can be saved in the same position as a manually selected value. Likewise, a temperature value may remain stored with Auto WB, and Auto ISO limits persist with fixed ISO. A stored value alone does not establish what the camera will apply at the next exposure.

### Four-slot camera check

[Round B](WRITE-TESTS.md#round-b) exercised A with JPEG and Portrait, S with uncompressed RAW + JPEG and Vivid, P with JPEG and PP3, and M with uncompressed RAW and Neutral. PP3 Black Level +3 coexisted with inactive PP1 +5. The camera checks passed and all four saved files matched after reinsertion. These are observations of specific combinations. They do not promote an unverified field or establish how every shutter speed will recall. Round C changes permission and recovery handling only.

## Video memories

The [decoder](../editor/web/a7iii/campro.js) classifies the file before exposing any stills settings. Check integrity and the expected slot first. The returned `family` is Stills, Movie, S&Q, Unknown or Conflict. The manager returns `s: null` for Unknown and Conflict. Recognized families decode to editable settings and separate inspection rows. Fields depend on family and format. Match video rows by group and name. Never index them as stills rows.

This map uses ILCE-7M3 firmware 4.04 and NTSC. Offsets are zero-based hex, values decimal. It describes a sample of 54 Movie, 25 S&Q and one still memory. The owner reported 56 successful original recall checks, including 36 Movie, 19 S&Q and one still. The other 24 files have storage evidence only. Later trials added edited recall observations. Other firmware and PAL remain unverified.

| Offsets | Reading |
| --- | --- |
| `017B / 05BC` | 0/0 stills, 1/0 Movie, 4/1 S&Q. Unknown type or disagreement stays read-only. |
| `017D`, `014A–014F`, `0191` | 1 P, 2 A, 3 S, 4 M. Aperture / 100, stored shutter fraction and ISO. The fixed shutter command uses `0140–0141` as above. Zero denominator is unknown. P stores automatic readings, A fixes aperture, S fixes shutter and M fixes both. ISO 0 Auto or 23 for 1600 observed. |
| `028F / 0293` | Movie 3 AVCHD with 5 for 60i 24M FX or 4 for 60i 17M FH. XAVC data is retained. |
| `028F / 029F / 02A1` | Movie 9 XAVC S with 0/1 HD or 4/6 4K. Require both indicators. |
| `029D / 0295` | Shared XAVC rate and bitrate must match the selected HD copy at `04B3 / 04B5` or 4K copy at `04AF / 04B1`. Rate 0/2/3/4 means 60/30/24/120p. Bitrate 4/6/10/11/14 means 16/25/50/60/100 Mbps. |
| `05BE / 05C0` | S&Q playback 0/2/3 means 60/30/24p. Capture 1–8 means 1, 2, 4, 8, 15, 30, 60, 120 fps. Ignore Movie banks for the active reading. |
| `02D8 / 0488 / 02DC` | Focus 1 MF or 2 AF-C, drive 0 Slow, 1 Normal, 2 Fast, tracking 0 Responsive or 1 Standard. Under MF the AF settings are retained. Ignore stills focus `02D2`. |
| `01DD / 01DF / 068F / 0697` | Require agreement. Movie 1 Wide, 2 Center, 4 Flexible Spot, 11 Zone. 12 Expand Flexible Spot. The area can remain visible under MF. |
| `02A5 / 02C3 / 02E3 / 047B` | Audio, wind reduction, level display and proxy use 0 Off or 1 On. Proxy was forced off for AVCHD and 120p 100M. Proxy output unverified. |
| `02E0 / 02E5` | Level 0–31 uses the integer directly. V14–17 expanded the original five samples. Audio timing 0 Live or 1 Lip Sync. S&Q locks audio off. Movie audio off retains the previous level. |
| `02A7 / 02C1`, `048D / 0491`, `048F / 0493` | Check both copies of each. SteadyShot 0 Off or 2 On, adjustment 0 Auto or 1 Manual. Observed manual indices 0, 1, 2, 4, 6, 8, 10, 12, 13, 15, 17, 19, 21, 22 map to 8, 9, 10, 12, 14, 16, 18, 20, 21, 25, 30, 35, 45, 50 mm. Interpolation fails. |
| `05D6 / 0745` | 0 Manual Off, 1 Manual On, 2 Auto. The second byte remembers the manual selection. No actual field-of-view claim. |
| `02DA / 0197 / 01D5 / 0313` | Movie Auto Slow Shutter 0 Off or 1 On. WB uses the shared preset table. Kelvin ×100. Picture Profile selector 0 Off or 1–10 for PP1–PP10. Selection and editing bank contents are separate operations. |
| `063B / 02C9` | Opaque, shown as raw codes only. |

All 13 Movie choices have original recall evidence. HD covers 24p 50M, 30p 16M or 50M, 60p 25M or 50M and 120p 60M or 100M. 4K covers 24p and 30p at 60M and 100M. AVCHD includes FX and FH. S&Q covers all eight capture rates at 30p plus 120 fps at 24p and 60 fps at 60p. V14–22 added the remaining 13 supported pairs, giving 23 recall combinations. The 120 fps / 60p pair is invalid.

The settings check ends at `0457`. Use both check bytes and all 256 trailer words. See the [format notes](FORMAT.md) and [synthetic tests](../tests/video.cjs).

### V11 and V12 controls

The [isolated trial](WRITE-TESTS.md#isolated-video-trial) changed one settings byte per file. The drive speed byte at `0488` lies beyond the settings checksum range, so only trailer bytes changed with it. The PP selector at `0313` also changed the check byte at `0035`. Selecting Off preserved all PP bank data. Both results matched the neighboring camera original throughout `0036–0FFF` while retaining the destination slot and timestamp. This establishes the file comparison only. The owner subsequently confirmed the eight combined recall checks.

### V13 field changes

The [six-file trial](WRITE-TESTS.md#six-video-edits) verified the following settings differences on disk. The owner reported successful recall of all eight slots, including Zone under MF. Offsets are hex and codes are decimal.

| Target | Settings changes | Preserved |
| --- | --- | --- |
| A M1 | `05BE` 2 → 3, `05C0` 7 → 8 | Movie banks |
| A M3 | `05C0` 7 → 4 | Playback 30p |
| A M4 | `02D8` 2 → 1 | Slow drive, Responsive tracking, Zone area and stills focus |
| B M1 | `029F/02A1` 0/1 → 4/6, `029D/0295` 2/10 → 3/14, `04AF/04B1` 2/11 → 3/14 | XAVC S selector and HD 30p 50M bank |
| B M2 | `047B` 0 → 1 | HD recording and audio settings |
| B M3 | `02A5` 1 → 0 | Audio level 31 |
