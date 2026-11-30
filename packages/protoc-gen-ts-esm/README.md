# protoc-gen-ts-esm

A `protoc` plugin for generating tree-shakeable TypeScript bindings. It extends
protobuf-ts with pure codec and service descriptor constructors, `.js` relative
import specifiers for Node ESM, and optional single-method unary RPC adapters.

## Usage

In a project with Node.js 20 or newer:

```sh
pnpm add -D protoc-gen-ts-esm protoc
pnpm add @protobuf-ts/runtime @protobuf-ts/runtime-rpc
mkdir -p generated
pnpm exec protoc -I proto \
  --ts-esm_out=generated --ts-esm_opt=add_pb_suffix \
  example.proto
```

`pnpm exec` puts the locally installed `protoc-gen-ts-esm` executable on
`PATH`, where `protoc` looks for the plugin behind `--ts-esm_out`. The same
plugin works with an existing `protoc` installation if the executable is on
`PATH`.

For a single unary RPC, run a second generation pass with
`--ts-esm_opt=add_pb_suffix,unary_rpc=example.Query/Get`. This emits
`example_pb.Get.ts` alongside the normal bindings. Add
`codec_package=@scope/bindings/generated` to import codecs from an existing
package with extensionless subpath exports.

Other generator options are passed to the underlying protobuf-ts 2.11.1 emitter.

See the [getting-started guide](https://github.com/ivan-angjelkoski/protoc-gen-ts-esm/blob/main/apps/docs/guide/getting-started.md)
for a complete example, and [plugin options](https://github.com/ivan-angjelkoski/protoc-gen-ts-esm/blob/main/apps/docs/guide/options.md)
for unary RPC and external codec configuration.
