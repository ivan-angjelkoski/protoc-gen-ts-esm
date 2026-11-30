const path = require('node:path').posix

// Use protobuf-ts's resolved symbols and descriptor literals: nested types,
// import aliases, custom options and idempotency must match the full client.
function field(object, name) {
  return object.properties.find((property) => property.name.text === name)
    ?.initializer
}

function findMethod(files, selection, ts) {
  const [service, method, ...rest] = selection.split('/')
  if (!service || !method || rest.length)
    throw new Error('Expected unary_rpc=package.Service/Method')
  for (const file of files) {
    if (!file.getSourceFile) continue
    const source = file.getSourceFile()
    for (const statement of source.statements) {
      if (!ts.isVariableStatement(statement)) continue
      const ctor = statement.declarationList.declarations[0].initializer
      if (
        !ctor ||
        !ts.isNewExpression(ctor) ||
        ctor.arguments?.[0]?.text !== service
      )
        continue
      const methods = ctor.arguments[1]
      if (!methods || !ts.isArrayLiteralExpression(methods)) continue
      const info = methods.elements.find(
        (entry) => field(entry, 'name')?.text === method,
      )
      if (!info) continue
      return {
        stem: file.getFilename().replace(/\.ts$/, ''),
        source,
        service,
        method,
        info,
        ctor,
      }
    }
  }
  throw new Error(`No generated method matches ${selection}`)
}

function generateUnaryRpc(files, selection, codecPackage, ts, lowerCamelCase) {
  const { stem, source, service, method, info, ctor } = findMethod(
    files,
    selection,
    ts,
  )
  if (field(info, 'serverStreaming') || field(info, 'clientStreaming')) {
    throw new Error(`${selection} is not unary`)
  }

  const printer = ts.createPrinter()
  const print = (node) =>
    printer.printNode(ts.EmitHint.Unspecified, node, source)
  function codecImport(key) {
    const local = field(info, key).text
    let exported = local
    let specifier = `./${path.basename(stem)}.js`
    for (const decl of source.statements.filter(ts.isImportDeclaration)) {
      const binding = decl.importClause?.namedBindings?.elements?.find(
        (b) => b.name.text === local,
      )
      if (binding) {
        exported = (binding.propertyName ?? binding.name).text
        specifier = decl.moduleSpecifier.text
        break
      }
    }
    if (codecPackage && specifier.startsWith('.')) {
      specifier = `${codecPackage}/${path.join(path.dirname(stem), specifier).replace(/\.js$/, '')}`
    }
    return `import { ${exported} as ${key} } from ${JSON.stringify(specifier)}`
  }
  const metadata = info.properties
    .filter((p) => !['I', 'O'].includes(p.name.text))
    .map(print)
  const args = [
    JSON.stringify(service),
    `[{ ${[...metadata, 'I', 'O'].join(', ')} }]`,
    ...ctor.arguments.slice(2).map(print),
  ]
  const localName = field(info, 'localName')?.text ?? lowerCamelCase(method)
  const content = `// @generated from ${selection} by protoc-gen-ts-esm
import { ServiceType, stackIntercept } from '@protobuf-ts/runtime-rpc'
import type { RpcOptions, RpcTransport } from '@protobuf-ts/runtime-rpc'
${codecImport('I')}
${codecImport('O')}

const service = /* @__PURE__ */ new ServiceType(
  ${args.join(',\n  ')}
)

export function ${localName}(transport: RpcTransport, input: I, options?: RpcOptions) {
  const optionsWithDefaults = transport.mergeOptions(options)
  return stackIntercept<I, O>('unary', transport, service.methods[0], optionsWithDefaults, input)
}
`
  return {
    getFilename: () => `${stem}.${method}.ts`,
    getContent: () => content,
  }
}

module.exports = { generateUnaryRpc }
