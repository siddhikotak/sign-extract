# Changesets

This folder is managed by [changesets](https://github.com/changesets/changesets).

To record a change for the next release:

```bash
pnpm changeset
```

Pick the package(s) affected and the semver bump (patch / minor / major), and
write a short summary. The CI release workflow turns accumulated changesets into
a version-bump PR, and publishes to npm when that PR is merged.
