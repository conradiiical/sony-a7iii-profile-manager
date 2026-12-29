# Sony α7 III Profile Manager

Inspect and compare the four M1–M4 shooting memories saved by a Sony α7 III (ILCE-7M3). This project began with a practical question. Could a photographer keep a familiar RAW setup for Lightroom and recall a few finished JPEG looks for family photos?

**Available now** · [Download the offline viewer](https://github.com/conradiiical/sony-a7iii-profile-manager/raw/refs/heads/main/viewer.html) · [Memory file format](docs/FORMAT.md) · [Field map](docs/FIELDS.md) · [Development journal](JOURNAL.md)

## Open your own memories

1. Use a card reader to **copy** the files from `PRIVATE/SONY/SETTING/7M3N/` to your computer. Keep the originals intact.
2. Download [viewer.html](viewer.html) as a file and open it in a desktop browser. You can also download the [source ZIP](https://github.com/conradiiical/sony-a7iii-profile-manager/archive/refs/heads/main.zip), extract it and open viewer.html.
3. Choose **Open local profiles** and select one to four files, one per slot. Open a second batch to compare the same slot across saves. Choose a baseline, filter for differences and turn on **Show codes** to inspect offsets.
4. Reload the page to clear the session. The single-file viewer reads selected files locally. It has no network calls, persistent storage, card writer or photo access workflow.

## Live application

**Planned address, hosting disabled** · `https://conradiiical.github.io/sony-a7iii-profile-manager/`

The [local manager preview](docs/MANAGER.md) puts M1–M4 side by side. Edit one row across four memories, open a single section or expand every setting. The separate Picture Profiles editor saves ten named banks together as a versioned package. A shooting profile includes the package and active bank by default. You can also carry your current looks into a new shooting setup. Backups, installation review and recovery use simulated files. **Physical SD writing is disabled.** The separate viewer remains read-only.

Start under M1 with a scenario, a blank profile or an exported profile. Pick a look, save and assign, then build a matching aperture and shutter pair. The worksheet shows the working set version, changes per slot, and differences in collapsed sections. Check **Camera check needed** before relying on any simulated result. The [manager guide](docs/MANAGER.md) covers draft repair, version recovery, local overrides and updating the offline app.

## Local manager development

Use Node 22+ and desktop Chrome. Run `node tools/build-manager.cjs` and `node tools/preview.cjs`. Open http://127.0.0.1:47831/ in Chrome. The preview serves six static assets on loopback. Keep that address stable for local storage. Use `node tests/boundary.cjs` for the synthetic permission checks and `node tests/offline.cjs` with Playwright available. Physical access is disabled. In comparison, **Reading evidence** describes the existing file. **Draft status** identifies proposed changes and manual checks.

The [settings registry](app/settings.js) and [compiler](app/compiler.js) model drafts separately from tested mappings. The [library](app/library.js) includes untested starting points with independent look numbers. The [storage layer](app/storage.js) checks portable archives before merging. Run `npm test` and `npm run test:chrome` for the full test sequence. The browser suite tests interrupted cache updates, a cold offline restart, conflicts between windows and all 1,000 editable PP positions. The [walkthrough](docs/MANAGER.md) includes a simulated failure exercise.

## Build on the research

| Resource | Use |
|---|---|
| [Decoder](editor/web/a7iii/campro.js) | Read the file and inspect each field, offset, raw value, confidence and activation note |
| [Machine-readable map](docs/fields.json) | 380 settings rows with zero-based decimal offsets, including 25 controls in each of ten Picture Profile banks |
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
- Run `npm test` for all seven local suites. With Playwright and desktop Chrome available, `npm run test:chrome` builds the manager and runs seven isolated browser suites.
- Run `node tests/decoder.cjs` with Node 22+ for the synthetic decoder suite.
- With Playwright available to Node and desktop Chrome installed, run `node tests/viewer.cjs` to exercise the viewer offline.

The historical [build.py](editor/web/a7iii/build.py) and [test.cjs](editor/web/a7iii/test.cjs) preserve the research workflow. They require the private 204-file archive, manifest and exact reference exports. The fixed-template Lamplight experiment depends on a specific M4 file. Its download function is excluded from the public viewer. Never install generated test data or publish an archive build. The original research files, photographs, machine paths and development credentials are excluded.

## Contributing

Report the camera model, firmware if known, two menu settings, changed offsets and what the camera recalled. Use synthetic fixtures. Keep real DAT files, photographs, serial numbers and full card listings private. Mark inferred interpretations clearly.

Independent research, unaffiliated with Sony. The comparison controls and hex display adapt [Camset at e79f387](https://github.com/camset-dev/camset/tree/e79f3871a08bd77dc3d80318313fa26d4686c2a5). The repository retains the [MIT license](LICENSE) and upstream notice.

See the [contribution guide](CONTRIBUTING.md) for reporting a mapping and the [change log](CHANGELOG.md) for updates. The [journal](JOURNAL.md) follows the experiments behind the software.
