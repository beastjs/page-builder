export interface SubTabsProps {
  items: readonly string[]
  value: string
  label: string
  panelId: string
  onValueChange: (value: string) => void
}
