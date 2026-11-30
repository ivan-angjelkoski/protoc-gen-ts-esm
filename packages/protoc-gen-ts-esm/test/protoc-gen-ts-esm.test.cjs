const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { mkdirSync, mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { pathToFileURL } = require('node:url')
const esbuild = require('esbuild')

const plugin = path.resolve(__dirname, '../src/protoc-gen-ts-esm.cjs')
const protoc = require.resolve('protoc/protoc.cjs')
const tsc = require.resolve('typescript/bin/tsc')

test('unused siblings are removable while live codecs and RPC descriptors still work', async (t) => {
  const temp = mkdtempSync(
    path.resolve(__dirname, '../node_modules/.generator-test-'),
  )
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  mkdirSync(path.join(temp, 'model'))
  writeFileSync(
    path.join(temp, 'model/request.proto'),
    'syntax = "proto3"; package fixture; message Request { optional uint64 id = 1; }',
  )
  writeFileSync(
    path.join(temp, 'sample.proto'),
    `
    syntax = "proto3";
    package fixture;
    import "model/request.proto";
    message Unused {}
    message Response { Request request = 1; }
    // Force an alias for the runtime ServiceType import.
    message ServiceType {}
    service Query {
      rpc Watch(Request) returns (stream Response);
      rpc Get(Request) returns (Response) { option idempotency_level = NO_SIDE_EFFECTS; }
      rpc Other(Unused) returns (ServiceType);
    }
  `,
  )
  execFileSync(
    process.execPath,
    [
      protoc,
      `-I${temp}`,
      `--plugin=protoc-gen-ts-esm=${plugin}`,
      `--ts-esm_out=${temp}`,
      '--ts-esm_opt=add_pb_suffix,unary_rpc=fixture.Query/Get',
      'sample.proto',
    ],
    { cwd: temp },
  )
  execFileSync(
    process.execPath,
    [
      protoc,
      `-I${temp}`,
      `--plugin=protoc-gen-ts-esm=${plugin}`,
      `--ts-esm_out=${temp}`,
      '--ts-esm_opt=add_pb_suffix',
      'sample.proto',
      'model/request.proto',
    ],
    { cwd: temp },
  )

  writeFileSync(path.join(temp, 'package.json'), '{"type":"module"}')
  const compilerOptions = {
    strict: true,
    module: 'NodeNext',
    target: 'ES2022',
    types: [],
  }
  writeFileSync(
    path.join(temp, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        ...compilerOptions,
        declaration: true,
        outDir: 'dist',
      },
      include: ['**/*_pb.ts', '**/*_pb.*.ts'],
    }),
  )
  execFileSync(process.execPath, [tsc, '-p', '.'], { cwd: temp, stdio: 'inherit' })
  const client = await import(
    pathToFileURL(path.join(temp, 'dist/sample_pb.client.js'))
  )
  assert.equal(typeof client.QueryClient, 'function')

  // Resolve the built declarations without letting source files or bundler
  // extension inference mask an invalid relative import.
  writeFileSync(
    path.join(temp, 'consumer.ts'),
    `
    import { QueryClient } from './dist/sample_pb.client.js';
    import { Response } from './dist/sample_pb.js';
    export const watch = (client: QueryClient, { request }: Response) =>
      request && client.watch(request);
  `,
  )
  writeFileSync(
    path.join(temp, 'consumer.json'),
    JSON.stringify({
      compilerOptions: { ...compilerOptions, noEmit: true },
      files: ['consumer.ts'],
    }),
  )
  execFileSync(process.execPath, [tsc, '-p', 'consumer.json'], {
    cwd: temp,
    stdio: 'inherit',
  })

  async function bundle(name, module = 'sample_pb') {
    const {
      outputFiles: [file],
    } = await esbuild.build({
      stdin: {
        contents: `export { ${name} } from './dist/${module}.js'`,
        resolveDir: temp,
      },
      bundle: true,
      format: 'esm',
      write: false,
    })
    const filename = path.join(temp, `${name}.mjs`)
    writeFileSync(filename, file.contents)
    return { code: file.text, exports: await import(pathToFileURL(filename)) }
  }

  const response = await bundle('Response')
  assert.doesNotMatch(response.code, /fixture\.(Query|Unused|ServiceType)/)
  const { Response } = response.exports
  const wire = Response.toBinary(Response.create({ request: { id: 0n } }))
  assert.deepEqual([...wire], [10, 2, 8, 0])
  assert.equal(Response.fromBinary(wire).request.id, 0n)
  assert.equal(Response.fromBinary(Uint8Array.of(10, 0)).request.id, undefined)

  const {
    exports: { Query },
  } = await bundle('Query')
  const [watch] = Query.methods
  assert.equal(watch.serverStreaming, true)
  assert.equal(watch.I.typeName, 'fixture.Request')
  assert.equal(watch.O.typeName, 'fixture.Response')
  const scoped = await bundle('get', 'sample_pb.Get')
  assert.doesNotMatch(scoped.code, /fixture\.(Unused|ServiceType)/)
  let intercepted = false
  const metadata = { test: 'single method' }
  const transport = {
    mergeOptions(options) {
      return {
        ...options,
        interceptors: [
          {
            interceptUnary(next, method, input, merged) {
              intercepted = true
              return next(method, input, merged)
            },
          },
        ],
      }
    },
    unary(method, input, options) {
      assert.equal(method.service.typeName, Query.typeName)
      assert.equal(method.service.methods.length, 1)
      assert.equal(method.idempotency, Query.methods[1].idempotency)
      assert.equal(method.name, 'Get')
      assert.deepEqual(method.I.toBinary(input), Uint8Array.of(8, 0))
      assert.equal(options.meta, metadata)
      return method.O.create({ request: input })
    },
  }
  assert.equal(
    scoped.exports.get(transport, { id: 0n }, { meta: metadata }).request.id,
    0n,
  )
  assert.ok(intercepted)
})
