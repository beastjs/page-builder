import type { SectionKindId, SectionTemplate } from './catalog/types.js'
export const BASE = '/__beast-page-builder'

export interface BeastPageBuilderOptions {
  /** Project-relative folders to scan. */
  include?: string[]
  /** New pages are created here; existing files are never overwritten. */
  pagesDir?: string
  /** Catalog sections are installed here as components; it is scanned too. Defaults beside pagesDir. */
  sectionsDir?: string
  /** TanStack Router module containing rootRoute.addChildren([...]). */
  routerFile?: string
  /** Limit page-link insertion to this file and optionally one nav/array/group. */
  navigation?: { file: string; selector?: string; array?: string; group?: string; itemDefaults?: Record<string, string | number | boolean | string[]> }
  /** Mod means Command on macOS and Control elsewhere. */
  shortcut?: string
  position?: 'center' | 'bottom-right'
  theme?: 'light' | 'dark' | 'auto'
  /** Minimum scan animation duration in milliseconds. */
  scanDuration?: number
  launcher?: boolean
}

export interface ClientConfig {
  shortcut: string
  position: 'center' | 'bottom-right'
  theme: 'light' | 'dark' | 'auto'
  scanDuration: number
  launcher: boolean
  pagesDir: string
  sectionsDir: string
  routerFile: string
}

export interface ProjectFile {
  path: string
  name: string
  kind: 'page' | 'component'
  lines: number
  components: string[]
  error: string | null
}

/** How far the project is set up for Tailwind CSS v4, which studio sections are styled with. */
export interface TailwindSetup {
  /** The `tailwindcss` range from package.json. */
  version: string | null
  /** The bundler integration package found in package.json. */
  integration: string | null
  /** The first scanned stylesheet that imports tailwindcss; studio base styles are added here. */
  stylesheet: string | null
  ready: boolean
}

export interface ProjectScan {
  name: string
  files: ProjectFile[]
  sections: DetectedSection[]
  scannedAt: string
  warnings: string[]
  navigationTargets: NavigationTarget[]
  collections: DetectedCollection[]
  pageRoutes: PageRoute[]
  tabComponents: TabComponent[]
  tabInstances: TabInstance[]
  tailwind?: TailwindSetup
  /** The project-relative BTSX file mounted directly or used by the registered root route. */
  rootComponent?: string
  /** The home component mounted directly by the Beast starter's entry point. */
  starter?: { entry: string; page: string; routerInstalled: boolean }
}

export interface DetectedSection {
  id: string
  /** The element's `id`, or its `data-section` value when `marker` is `data-section`. */
  elementId: string
  file: string
  line: number
  /** Set for studio section roots, which carry `data-section='<kind>'` instead of an `id`. */
  marker?: 'data-section'
  /** The catalog kind this section matches, by kind id, label, or component name. */
  kind?: SectionKindId
  /** Pages that render this section's component, when it lives in its own file. */
  usedBy?: SectionUse[]
}
export interface SectionUse { file: string; line: number }

export interface ItemField { name: string; type: string; optional: boolean; scalar?: 'string' | 'number' | 'boolean'; values?: Array<string | number | boolean> }
export interface ItemType { name: string; origin: 'declared' | 'inferred'; fields: ItemField[]; variants?: ItemType[] }
export interface DetectedItem {
  label: string
  kind: 'internal-link' | 'external-link' | 'anchor' | 'action' | 'tab' | 'unknown'
  line: number
  component?: string
  destination?: string
  value?: string
  itemType: ItemType
}
export interface CollectionConsumer { file: string; line: number; name: string }
export interface DetectedCollection {
  id: string
  file: string
  line: number
  name: string
  kind: 'navigation' | 'tabs'
  source: 'markup' | 'data'
  itemType: ItemType
  items: DetectedItem[]
  editable: boolean
  reason?: string
  array?: string
  group?: string
  bindings: string[]
  consumers: CollectionConsumer[]
  dataSources: string[]
}
export interface NavigationTarget { id: string; file: string; label: string; array?: string; group?: string; itemType?: ItemType }
export interface PageDraft { name: string; source: string; routePath?: string; navLabel?: string; navigationTarget?: string | null; path?: string; section?: string }
export interface PlannedFile { path: string; action: 'create' | 'edit'; before: string | null; source: string }
export interface PagePreview { path: string; source: string; hash: string; routePath: string; navLabel: string; files: PlannedFile[]; section?: string }
export interface PageRoute { file: string; name: string; routePath: string }
export interface TabComponent {
  id: string
  file: string
  name: string
  itemProp: string
  activeProp?: string
  labelProp?: string
  itemType: ItemType
  /** The component is scaffolded in the same reviewed save as its first use. */
  create?: true
  reason?: string
}
export type TabValue = string | number | boolean
export interface TabsDraft { page: string; routePath: string; component: string; items: Record<string, TabValue>[]; active: TabValue; label?: string; instance?: string }
export interface TabInstance { id: string; page: string; routePath: string; component: string; line: number; draft?: TabsDraft; reason?: string }
export interface TabsPreview { path: string; source: string; hash: string; routePath: string; files: PlannedFile[] }
/** A catalog section without its source, for browsing. Fetch `/sections/:id` for the full template. */
export type SectionSummary = Omit<SectionTemplate, 'source'>
/** Install a catalog template as a component in `sectionsDir` and render it in a page or the app root. */
export interface SectionInstallDraft {
  page: string
  template: string
  /** PascalCase component name; defaults to the kind's component, numbered when taken. */
  name?: string
  /** Position among the page root's children; defaults to the kind's place in the page's story. */
  index?: number
}
export interface SectionInstallPreview { path: string; page: string; name: string; kind: SectionKindId; template: string; routePath: string; hash: string; files: PlannedFile[]; warnings: string[]; root?: true }
