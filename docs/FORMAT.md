# Reading the Sony α7 III memory files

The mode dial’s internal positions 1 and 2 differ from the four card memories below. Each file represents a complete shooting setup. A PP number names a color bank inside a setup. See Sony’s [Memory](https://helpguide.sony.net/ilc/1720/v1/en/contents/TP0001629705.html), [Recall](https://helpguide.sony.net/ilc/1720/v1/en/contents/TP0001629634.html) and [Picture Profile](https://helpguide.sony.net/ilc/1720/v1/en/contents/TP0001661955.html) instructions for the camera controls.

All four files live under `PRIVATE/SONY/SETTING/7M3N/`. Each file is 4,608 bytes. The filename also appears inside the file.

| Slot | Filename and embedded name | Selected PP offset | Banks |
|---|---|---|---|
| M1 | CAMPRO01.DAT | 0x0313 | PP1–PP10 |
| M2 | CAMPRO02.DAT | 0x0313 | PP1–PP10 |
| M3 | CAMPRO03.DAT | 0x0313 | PP1–PP10 |
| M4 | CAMPRO04.DAT | 0x0313 | PP1–PP10 |

A renamed M4 file still identifies itself as M4. Compare like fields across memories. Keep slot identity, timestamp and unknown bytes intact.

## Layout

| Inclusive offsets | Meaning |
|---|---|
| 0x0000–0x000D | ASCII SONY ILCE-7M3 followed by a zero byte |
| 0x0012–0x0020 | Camera timestamp shaped YYYYMMDD_HHMMSS |
| 0x0026–0x0031 | Embedded filename |
| 0x0034, 0x0035 | Timestamp and settings check bytes respectively |
| 0x0036–0x0FFF | Working comparison region, including unmapped bytes |
| 0x1000–0x11FF | 256 little-endian unsigned 16-bit check values |

The empirical model below matches 228 archived files. It is limited to the observed layout. The camera may use additional checks. The [decoder](../editor/web/a7iii/campro.js) implements the reference reader.

For a weighted header check, multiply successive input bytes by 1, 2, 4, 8, 16, 32, 64, 128 and repeat. Add the seed and keep the low byte. Using decimal offsets, the first check covers 21 through 32 with seed 52. The second covers 54 through 1111 with seed 0. These are fitted boundaries. Earlier files alone suggested a shorter span that later Detail experiments contradicted.

Each trailer word plus its input sum equals 65,535. Words 0–127 cover consecutive 32-byte blocks from the start of the file. For word 128 + j, start at byte j and step by ten while the offset is below 4096. Here j runs from 0 to 127. The checks include header bytes. A changed check byte can therefore affect multiple trailer words.

In Round 52, moving from centered Auto to A0.5 and then adding G0.25 left the settings check at 165 in all three memories. The [fractional remainders](FIELDS.md#white-balance-precision) are beyond byte 1111. Their changes still affect the trailer. A matching settings check alone cannot detect these differences.

Round 53 used each corresponding Round 52 slot as its baseline. Changing that slot’s WB selector and two shifts accounted for every difference in the comparison region. Reusing each new header and recomputing the checks reproduced all four files exactly.

## Two levels of color settings

Exposure mode at 0x017D and WB at 0x0197 belong to the memory. Changing only the active PP selector cannot load a separate Kelvin value or WB shift. PP1 can hold different numbers in M1 and M2 even when an app gives both the same name.

The 25 controls are interleaved by parameter. For a PP1 field at base B, the corresponding PP1–PP7 offsets are B + 2 × (bank − 1). For PP8–PP10 use 0x0523 + 6 × ((B − 0x0315) / 14) + 2 × (bank − 8). Apply this only to the 25 mapped bases. For example, Gamma is at 0x0323, 0x032F, 0x0529 and 0x052D for PP1, PP7, PP8 and PP10 respectively.

Use the [field table](FIELDS.md) and [JSON offsets](fields.json) for the rest. A listed offset does not imply every value has been verified. Values can survive while inactive. Check Gamma before interpreting Knee and Black Gamma. Stored exposure values may be overridden by automatic operation.

## Reproduce a finding safely

Register two memories in camera with the same starting setup and one changed setting. Save copies locally. Repeat with the two choices reversed to separate a slot effect from a settings effect. Compare the body first, inspect the header and trailer separately and record the recalled menu values. An identical digest proves byte identity. It cannot prove how a camera interprets those bytes.

Round 54 M2 changed only the three size bytes. M3 and M4 each changed only the three active area bytes. Applying those changes to the corresponding Round 53 files, reusing the new headers and recalculating the checks reproduced all three files byte for byte. M1 had 208 differences in the comparison region. Round 55 confirmed its Small size. No files from this experiment were written back by software.

Round 55 M1 and M4 differ only at the three size positions in the comparison region. M1 to M2 changes six horizontal coordinate bytes and M2 to M3 changes six vertical coordinate bytes. The archived M1 body, each target header, observed coordinates and size, and regenerated checks reproduced M2–M4 exactly in memory. This experiment establishes the observed positions only. It does not establish step rounding, bounds or the purpose of the repeated copies.

Round 56 isolates two settings. The face-metering byte at `0x073F` is outside the settings checksum range. Changing On to Off leaves byte 53 unchanged and affects the trailer. The metering-mode byte at `0x01D9` affects both checks. Reusing each header, starting with Round 55 M4 and setting these two values reproduced all four files exactly. The same files matched a simulation that first switched face priority Off in Multi before changing modes. This was an in-memory comparison. No edited metering profile was installed.

Round 57 isolated three single-byte changes in sequence. M1 used Spot, Standard and Center. M2 changed size to Large (`0x05D0`). M3 linked metering to the focus point (`0x05D4`). M4 switched to Entire Screen Avg. (`0x01D9`) while keeping Large and Focus Point Link stored. All three recall checks passed. Reusing each target header, applying the three settings to the Round 57 M1 body and recalculating the checks reproduced each file exactly in memory. A separate change at `0x02C9` relative to Round 56 M2 was constant across all four new files. Its meaning remains unknown. Preserve it.
