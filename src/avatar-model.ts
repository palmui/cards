export const avatarSizes = ['sm', 'md', 'lg', 'xl'] as const
export const avatarShapes = ['circle', 'rounded'] as const
export const avatarGroupLayouts = ['stack', 'row'] as const
export type AvatarSize = typeof avatarSizes[number]
export type AvatarShape = typeof avatarShapes[number]
export type AvatarGroupLayout = typeof avatarGroupLayouts[number]
export type AvatarTone = 'white' | 'accent' | 'green' | 'yellow' | 'red' | 'blue'

export interface AvatarProps {
  name?: string | undefined
  src?: string | null | undefined
  fallback?: string | undefined
  size?: AvatarSize | undefined
  shape?: AvatarShape | undefined
  tone?: AvatarTone | undefined
}
export interface AvatarGroupItem extends Pick<AvatarProps, 'src' | 'fallback' | 'tone'> {
  id: string | number
  name: string
}
export interface AvatarGroupProps {
  items: readonly AvatarGroupItem[]
  label?: string | undefined
  size?: AvatarSize | undefined
  shape?: AvatarShape | undefined
  layout?: AvatarGroupLayout | undefined
  max?: number | undefined
  moreLabel?: ((count: number) => string) | undefined
}

let graphemes: Intl.Segmenter | undefined
function initialGrapheme(word: string): string {
  // A code point is not necessarily a whole visible character. Older hosts
  // without Segmenter retain the previous code-point-safe fallback.
  if (typeof Intl.Segmenter !== 'function') return Array.from(word)[0] ?? ''
  graphemes ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return graphemes.segment(word)[Symbol.iterator]().next().value?.segment ?? ''
}
/** Unicode-aware first and last initials; a supplied fallback is authoritative. */
export function avatarInitials(name = '', fallback = ''): string {
  const label = name.trim(), custom = fallback.trim()
  if (custom || !label) return custom
  const words = label.normalize().split(/\s+/)
  const first = initialGrapheme(words[0] ?? '')
  const last = words.length > 1 ? initialGrapheme(words.at(-1) ?? '') : ''
  return (first + last).toUpperCase()
}
export function avatarPresentation(props: AvatarProps) {
  const name = props.name?.trim() ?? ''
  return {
    name, src: props.src?.trim() ?? '', initials: avatarInitials(name, props.fallback),
    size: props.size ?? 'md', shape: props.shape ?? 'circle', tone: props.tone,
  }
}

export function avatarGroupPresentation(props: AvatarGroupProps) {
  const { items, max } = props
  // Both renderers rely on stable, unique keys, including hidden avatars.
  const keys = new Set<string | number>()
  for (const item of items) {
    if (keys.has(item.id)) throw new TypeError('Duplicate avatar id: ' + item.id)
    keys.add(item.id)
  }
  const limit = max === undefined || !Number.isFinite(max) ? items.length : Math.max(0, Math.trunc(max))
  const visible = items.slice(0, limit), hidden = items.slice(limit)
  const caption = hidden.length ? props.moreLabel?.(hidden.length) ?? 'Ещё ' + hidden.length : ''
  const names = hidden.map(item => item.name.trim()).filter(Boolean).join(', ')
  return {
    visible, hidden, overflowName: names ? caption + '. ' + names : caption,
    label: props.label ?? 'Участники', size: props.size ?? 'md', shape: props.shape ?? 'circle', layout: props.layout ?? 'stack',
  }
}
