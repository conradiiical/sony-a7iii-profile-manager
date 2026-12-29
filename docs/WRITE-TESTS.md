# What happens when a save is interrupted?

**Status on 29 December 2026** · Physical card writes and restores remain disabled. A second local program can update a file after the last comparison and lose its changes when Chrome commits. This happened in two tests. An exact match after saving cannot rule out that conflict.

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

The browser’s exclusive stream did not exclude the other Mac process. A second comparison, a backup and successful readback are useful, but none prevents this lost edit. The observer in automated tests cannot stand in for enforceable exclusion. For a single user, warn before saving and stop at the first detected conflict. This leaves a risk of losing an edit made to the same file in the final interval. Neither the warning nor these tests establish safe writes on removable media. Physical installation and restoration remain disabled. Any trial that commits a change requires separate approval.
