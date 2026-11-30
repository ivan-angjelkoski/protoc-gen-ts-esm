# protoc-gen-ts-esm

A `protoc` plugin that extends protobuf-ts with tree-shakeable message codecs,
Node ESM import specifiers, and optional single-method unary RPC adapters.

[Read the docs](https://ivan-angjelkoski.github.io/protoc-gen-ts-esm/)

| Workspace | Purpose |
| --- | --- |
| [`packages/protoc-gen-ts-esm`](./packages/protoc-gen-ts-esm) | npm package for the `protoc-gen-ts-esm` executable |
| [`apps/docs`](./apps/docs) | VitePress documentation site |

## Development

Requires Node.js 22 or newer and pnpm 10.9.0.

```sh
pnpm install --frozen-lockfile
pnpm test          # Generate, compile, bundle, and exercise bindings
pnpm dev           # Serve the docs locally
pnpm build         # Build the static docs site
pnpm pack:plugin   # Create a local npm tarball
```

The plugin runs directly in Node.js. Its tarball is written to
`packages/protoc-gen-ts-esm/`, and the static docs are written to
`apps/docs/.vitepress/dist/`.

See the [getting-started guide](./apps/docs/guide/getting-started.md) for a
working example and the [plugin options](./apps/docs/guide/options.md) for
single-method RPC generation. To try the package locally, substitute the
tarball path for `protoc-gen-ts-esm` in the install command.

## Releases

1. Run `pnpm changeset` for each user-facing plugin change and include the
   resulting file in the pull request.
2. After the change reaches `main`, the Release workflow creates or updates
   the **Release npm packages** pull request with the version and changelog.
3. Merge that release pull request. The workflow runs tests, builds the docs,
   and publishes the new version using npm trusted publishing.

The docs app and workspace root are private. Changesets publishes the plugin
as `protoc-gen-ts-esm` on npm. The trusted publisher is bound to
[`.github/workflows/release.yml`](./.github/workflows/release.yml) and uses
GitHub OIDC for authentication.
