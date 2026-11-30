# protoc-gen-ts-esm

A `protoc` plugin that extends protobuf-ts with tree-shakeable message codecs,
Node ESM import specifiers, and optional single-method unary RPC adapters.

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

1. Run `pnpm changeset` for each user-facing plugin change and commit the
   resulting file.
2. On `main`, run `pnpm version-packages` to update the package version and
   changelog. Review and commit those changes.
3. Run `pnpm test` and `pnpm build`, then run `pnpm release` while signed in to
   npm. Push `main` and the release tag that Changesets creates.

The docs app and workspace root are private. Changesets publishes the plugin
as `protoc-gen-ts-esm` on npm.
