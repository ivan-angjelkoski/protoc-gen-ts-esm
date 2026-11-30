---
layout: home

hero:
  name: protoc-gen-ts-esm
  text: Tree-shakeable TypeScript protobuf bindings
  tagline: Generate message codecs and gRPC clients with protoc and protobuf-ts.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Plugin options
      link: /guide/options

features:
  - title: Smaller bundles
    details: Pure constructor annotations let bundlers drop unused message and service descriptors, even when they share a generated module.
  - title: Node ESM imports
    details: Generated relative imports use .js specifiers that work with TypeScript NodeNext and the Node ESM loader.
  - title: Focused unary calls
    details: Generate an adapter for one RPC method that uses the existing message codecs and transport.
---
