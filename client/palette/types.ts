export const paletteTabs = ['All', 'Pages', 'Components', 'Sections', 'Navs', 'Tabs'] as const
export type PaletteTab = (typeof paletteTabs)[number]
export const sectionTabs = ['Edit', 'Create'] as const
export type SectionTab = (typeof sectionTabs)[number]

export interface PaletteAction {
  id: string
  name: string
  detail: string
  icon: string
  group: string
  run: VoidFunction
}

export interface PaletteProps {
  actions: PaletteAction[]
  tab: PaletteTab
  sectionTab: SectionTab
  query: string
  selected: number
  dark: boolean
  projectName: string
  message: string
  onQueryChange: (query: string) => void
  onTabChange: (tab: PaletteTab) => void
  onSectionTabChange: (tab: SectionTab) => void
  onSelect: (index: number) => void
  onCreate: VoidFunction
  onClose: VoidFunction
}
