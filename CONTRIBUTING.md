# Contributing

Start with the [field guide](docs/FORMAT.md) and [offline viewer](README.md). Use a branch and submit a focused pull request. Include tests and update the public documentation with the change.

## Reporting a mapping

- Identify the model and the menu setting you changed.
- Describe the baseline and the single change. Repeat it with a reversed slot order where practical.
- Give the zero-based offset, old and new values, byte order and any conditions that disable the setting.
- Separate what the file contained, what the camera displayed on recall and what you adjusted by hand.
- Include a synthetic regression case with the smallest useful set of values. Avoid real camera files and photos, even in bug reports.

## Before submitting

Run the [public tests](README.md#rebuild-and-test). Rebuild the viewer when its inputs change. Check that imports still work offline and that the public build contains no archive data. Document any test that could not run. Preserve unknown fields and keep unverified mappings labeled. Never advise anyone to test with their only copy of personal media.
