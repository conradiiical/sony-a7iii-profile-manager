# Maintaining the Sony A7 III Profile Manager

Work from this repository root. Keep the reusable application, decoding library, tests and public documentation here. Use app/ for the future browser manager. The existing offline viewer must keep working as development proceeds. Review allowed file types in .gitignore when introducing dependencies or assets. Include all source and lockfiles needed for a clean build.

## Continuous project updates

For the project owner's authorized build and subsequent fixes, treat a verified GitHub update as part of every completed, tested milestone. This file conveys no independent permission for other contributors to push, deploy or access hardware.

1. Check the repository root, current branch, worktree, upstream and remote changes. Preserve other work. Never force-push, rewrite history or stage a parent repository.
2. Implement a coherent change. Update relevant tests, README status, field map, build instructions and CHANGELOG.md in the same change. Add a dated JOURNAL.md entry for a meaningful discovery, milestone, failure or correction. Keep the journal useful for future articles. Distinguish proposed, simulated and camera-tested behavior.
3. Rebuild the viewer with python3 tools/build.py when its source changes. Run node tests/decoder.cjs and the applicable browser and application tests. Confirm a clean checkout can reproduce the public build. Leave the archive-dependent research build private.
4. Stage only reviewed files. Inspect the staged diff, new files and generated content for sensitive data. Exclude genuine memory files, private builds, images, research archives, local plans, personal paths, device identifiers, backups, secrets, unlicensed material and encoded copies of these. Keep the upstream license and attribution.
5. Commit passing changes and push to the intended project branch within the owner's authorization. Verify the remote commit matches the local commit and check the published documentation links. If authentication, conflicts or tests block publication, preserve work, report what remains unpushed and retry safely. Never report a local commit as published.
6. Keep hosted deployment disabled unless separately authorized. Check for automatic deployment triggers before pushing if hosting changes later. A public source update cannot authorize an SD card operation.

At the end of each work session, reconcile the latest tested local state with GitHub. Summarize what was published, the commit ID, remaining local changes and any unresolved risks.
