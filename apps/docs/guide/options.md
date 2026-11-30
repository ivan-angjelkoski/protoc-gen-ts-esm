# Plugin options

Pass comma-separated options with `--ts-esm_opt`. Normal generation accepts
the [protobuf-ts generator options](https://github.com/timostamm/protobuf-ts/blob/v2.11.1/MANUAL.md#the-protoc-plugin),
including `add_pb_suffix` to name modules like `example_pb.ts`. Relative `.js`
specifiers and pure descriptor annotations are built in.

## `unary_rpc=package.Service/Method`

To generate an adapter for a single unary method, first
[generate the normal bindings](./getting-started.md#generate-bindings), then run
a second pass with matching generator options and the method selector:

```sh
pnpm exec protoc -I proto --ts-esm_out=generated \
  --ts-esm_opt=add_pb_suffix,unary_rpc=example.Query/Get \
  example.proto
```

This pass writes only `generated/example_pb.Get.ts`. It imports the codecs
from the normal bindings and exports a `get(transport, input, options?)`
function. The function uses the same protobuf-ts transport, interceptor
pipeline, and method metadata as a generated client. The adapter returns the
transport's unary call and exposes only the chosen method on its service
descriptor.

```ts
import type { RpcTransport } from '@protobuf-ts/runtime-rpc'
import { get } from './generated/example_pb.Get.js'

export async function fetchValue(transport: RpcTransport, id: string) {
  const { value } = await get(transport, { id }).response
  return value
}
```

The method name is case-sensitive. `unary_rpc` requires a unary method and
TypeScript output from protobuf-ts. Leave the `output_javascript*` options
unset and compile the adapter with the rest of your project.

## `codec_package=package/subpath`

Use this with `unary_rpc` when the codecs are already published in another
package:

```sh
pnpm exec protoc -I proto --ts-esm_out=generated \
  --ts-esm_opt=add_pb_suffix,unary_rpc=example.Query/Get,codec_package=@scope/bindings/generated \
  example.proto
```

The example imports the codecs from `@scope/bindings/generated/example_pb`.
The codec package must expose matching extensionless subpaths and provide
bindings generated with the same naming options.
