# Getting started

`protoc-gen-ts-esm` extends [protobuf-ts](https://github.com/timostamm/protobuf-ts).
It keeps the generated message codecs and service APIs, and annotates descriptor
constructors so bundlers can remove unused code. A live service still retains its
request and response codecs.

## Install

In a project with Node.js 20 or newer:

```sh
pnpm add -D protoc-gen-ts-esm protoc
pnpm add @protobuf-ts/runtime @protobuf-ts/runtime-rpc
```

The `protoc` dependency provides the compiler. If you already have `protoc`
installed, it can discover the plugin through the same `pnpm exec` command.
The `@protobuf-ts/runtime-rpc` dependency is needed for generated services and
clients.

## Generate bindings

Save this schema as `proto/example.proto`:

```proto
syntax = "proto3";

package example;

message GetRequest {
  string id = 1;
}

message GetResponse {
  string value = 1;
}

service Query {
  rpc Get(GetRequest) returns (GetResponse);
}
```

```sh
mkdir -p generated
pnpm exec protoc -I proto \
  --ts-esm_out=generated --ts-esm_opt=add_pb_suffix \
  example.proto
```

`protoc` finds `protoc-gen-ts-esm` on `PATH` through `pnpm exec`.
This example generates `generated/example_pb.ts` and
`generated/example_pb.client.ts`.

## Use the bindings

For a Node ESM project, set `"type": "module"` in `package.json` and use
`"module": "NodeNext"` in TypeScript. Relative imports use `.js` specifiers:
TypeScript resolves them to `.ts` sources, and Node resolves them to compiled
`.js` files.

```ts
import { GetRequest } from './generated/example_pb.js'

const bytes = GetRequest.toBinary(GetRequest.create({ id: '123' }))
const request = GetRequest.fromBinary(bytes)
```

Import the codecs you use directly. Importing the full client retains the
service descriptor for all of its methods. See [Plugin options](./options.md)
for generating an adapter for a single RPC.
