#!/usr/bin/env node
const { createRequire } = require('node:module')
const { generateUnaryRpc } = require('./unary-rpc.cjs')

const generator = require.resolve('@protobuf-ts/plugin/build/protobufts-plugin')
const { ProtobuftsPlugin } = require(generator)
// Use the emitter's own TypeScript compiler: AST node kinds differ by version.
const ts = createRequire(generator)('typescript')
const { version } = require('@protobuf-ts/plugin/package.json')
const { lowerCamelCase } = require('@protobuf-ts/runtime')

function findServiceTypeImport(statements, runtimeRpcImportPath) {
  for (const statement of statements) {
    if (!ts.isImportDeclaration(statement)) continue
    if (statement.moduleSpecifier.text !== runtimeRpcImportPath) continue

    const bindings = statement.importClause?.namedBindings
    if (!bindings || !ts.isNamedImports(bindings)) continue
    const imported = bindings.elements.find(
      (binding) =>
        (binding.propertyName ?? binding.name).text === 'ServiceType',
    )
    if (imported) return imported.name.text
  }
}

class TsEsmPlugin extends ProtobuftsPlugin {
  generate(request) {
    const parameters = (request.parameter || '').split(',')
    const selection = parameters.find((p) => p.startsWith('unary_rpc='))
    if (!selection) return super.generate(request)

    const codecPackage = parameters.find((p) => p.startsWith('codec_package='))
    const files = super.generate({
      ...request,
      parameter: parameters
        .filter((p) => p !== selection && p !== codecPackage)
        .join(','),
    })
    return [
      generateUnaryRpc(
        files,
        selection.slice('unary_rpc='.length),
        codecPackage?.slice('codec_package='.length),
        ts,
        lowerCamelCase,
      ),
    ]
  }

  transpile(files, options) {
    for (const file of files) {
      const statements = file.getSourceFile().statements
      const serviceType = findServiceTypeImport(
        statements,
        options.runtimeRpcImportPath,
      )
      for (const statement of statements) {
        if (
          ts.isImportDeclaration(statement) ||
          ts.isExportDeclaration(statement)
        ) {
          // protobuf-ts builds relative module names from generated filenames
          // with their .ts suffix removed. Use the eventual ESM filename in
          // both value and type imports, before JS or declarations are emitted.
          const specifier = statement.moduleSpecifier
          if (specifier && /^\.\.?\//.test(specifier.text)) {
            statement.moduleSpecifier = ts.createStringLiteral(
              `${specifier.text}.js`,
            )
          }
          continue
        }
        if (!ts.isVariableStatement(statement)) continue
        for (const { name, initializer } of statement.declarationList
          .declarations) {
          if (
            !initializer ||
            !ts.isNewExpression(initializer) ||
            !ts.isIdentifier(initializer.expression)
          )
            continue
          const constructor = initializer.expression.text
          if (
            constructor === `${name.text}$Type` ||
            constructor === serviceType
          ) {
            // These constructors initialize only the new descriptor. Consumers
            // of a live service still retain its input and output message types.
            ts.addSyntheticLeadingComment(
              initializer,
              ts.SyntaxKind.MultiLineCommentTrivia,
              ' @__PURE__ ',
              false,
            )
          }
        }
      }
    }
    return super.transpile(files, options)
  }
}

new TsEsmPlugin(`${version} (protoc-gen-ts-esm)`).run()
