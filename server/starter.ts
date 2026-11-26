import ts from 'typescript'
import { posix } from 'node:path'
import type { TabComponent } from '../shared/types.js'
import { parseTypeScript } from './integration.js'

export const starterEntry = 'src/main.ts'
export const routerPackage = '@octanejs/tanstack-router'
export const starterLayout = `import { Outlet } from '${routerPackage}'

fragment
  Outlet
`

function relativeImport(from: string, to: string): string {
  const path = posix.relative(posix.dirname(from), to)
  return path.startsWith('.') ? path : './' + path
}

function isStaticValue(node: ts.Expression): boolean {
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node) || [
    ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword
  ].includes(node.kind)) return true
  if (ts.isArrayLiteralExpression(node)) return node.elements.every(isStaticValue)
  return ts.isObjectLiteralExpression(node) && node.properties.every(prop =>
    ts.isPropertyAssignment(prop) &&
    (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) &&
    isStaticValue(prop.initializer)
  )
}

/** Match the generated createRoot(...).render(App, props) entry without evaluating it. */
export function discoverStarter(source: string): { page: string; entrySource: (router: string) => string; routerSource: (router: string, layout: string) => string | undefined } | undefined {
  const ast = parseTypeScript(source, starterEntry)
  const imports = ast.statements.filter(ts.isImportDeclaration)
  const octane = imports.find(item => ts.isStringLiteral(item.moduleSpecifier) && item.moduleSpecifier.text === 'octane')
  const bindings = octane?.importClause?.namedBindings
  const createRoot = bindings && ts.isNamedImports(bindings)
    ? bindings.elements.find(item => !item.isTypeOnly && (item.propertyName ?? item.name).text === 'createRoot')?.name.text
    : undefined
  if (!createRoot) return
  const mounts = ast.statements.filter(ts.isExpressionStatement).map(item => item.expression).filter((node): node is ts.CallExpression =>
    ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'render' &&
    ts.isCallExpression(node.expression.expression) && ts.isIdentifier(node.expression.expression.expression) &&
    node.expression.expression.expression.text === createRoot
  )
  if (mounts.length !== 1) return
  const { arguments: args } = mounts[0]!
  const [app, props] = args
  if (!app || !ts.isIdentifier(app) || args.length > 2) return
  const appName = app.text
  const declaration = imports.find(item => !item.importClause?.isTypeOnly && !item.importClause?.namedBindings && item.importClause?.name?.text === appName)
  if (!declaration || declaration.end > app.getStart(ast)) return
  const spec = declaration.moduleSpecifier
  if (!ts.isStringLiteral(spec) || !/^\.\.?\/.+\.btsx$/.test(spec.text)) return
  const page = posix.normalize(posix.join(posix.dirname(starterEntry), spec.text))
  if (page.startsWith('../')) return

  const references = new Set<string>()
  let appReferences = 0
  function collect(node: ts.Node): void {
    if (ts.isIdentifier(node)) {
      references.add(node.text)
      if (node.text === appName) appReferences++
    }
    ts.forEachChild(node, collect)
  }
  collect(ast)
  const unusedName = (base: string) => {
    let name = base
    for (let suffix = 2; references.has(name); suffix++) name = base + suffix
    references.add(name)
    return name
  }
  const provider = unusedName('BuilderRouterProvider')
  const routerBinding = unusedName('builderRouter')
  const newline = source.includes('\r\n') ? '\r\n' : '\n'
  return {
    page,
    entrySource(router) {
      const replacement = [
        `import { RouterProvider as ${provider} } from '${routerPackage}'`,
        `import { router as ${routerBinding} } from ${JSON.stringify(relativeImport(starterEntry, router).replace(/\.ts$/, ''))}`
      ].join(newline)
      const importEdit = appReferences === 2 ? replacement : declaration.getText(ast) + newline + replacement
      return source.slice(0, declaration.getStart(ast)) + importEdit + source.slice(declaration.end, app.getStart(ast)) +
        `${provider}, { router: ${routerBinding} }` + source.slice((props ?? app).end)
    },
    routerSource(router, layout) {
      if (props && !isStaticValue(props)) return
      return `import { createElement } from 'octane'
import { createRootRoute, createRoute, createRouter, lazyRouteComponent, type RouteComponent } from '${routerPackage}'
import Home from ${JSON.stringify(relativeImport(router, page))}
import RootLayout from ${JSON.stringify(relativeImport(router, layout))}

function lazyPage(load: Parameters<typeof lazyRouteComponent>[0]): RouteComponent {
  const page = lazyRouteComponent(load)
  const preload = page.preload
  return Object.assign(page, { preload: async () => { await preload() } })
}

const rootRoute = createRootRoute({ component: RootLayout })
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => createElement(Home, ${props?.getText(ast) ?? '{}'})
})

const routeTree = rootRoute.addChildren([homeRoute])
export const router = createRouter({ routeTree, defaultPreload: 'intent' })
`
    }
  }
}

export const starterTabsSource = `module
  interface TabItem {
    id: string
    label: string
    href: string
  }

props { items, activeId, label = 'Tabs' }: { items: readonly TabItem[]; activeId: string; label?: string }

nav.tabs(aria-label={label})
  each item in items key item.id
    a(href={item.href} aria-current={item.id === activeId ? (item.href.startsWith('#') ? 'location' : 'page') : undefined}) #{item.label}

style
  .tabs { display: flex; flex-wrap: wrap; gap: 4px 12px; border-bottom: 1px solid currentColor; }
  .tabs a { padding: 8px 4px; color: inherit; text-decoration: none; }
  .tabs a:hover, .tabs a[aria-current] { text-decoration: underline; text-underline-offset: .25em; }
`

export function starterTabs(file: string, name: string): TabComponent {
  return {
    id: file, file, name, create: true, itemProp: 'items', activeProp: 'activeId', labelProp: 'label',
    itemType: {
      name: 'TabItem', origin: 'declared',
      fields: ['id', 'label', 'href'].map(name => ({ name, type: 'string', scalar: 'string', optional: false }))
    }
  }
}
