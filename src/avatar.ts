import { avatarPresentation, avatarGroupPresentation, type AvatarProps, type AvatarGroupProps } from './avatar-model.js'
import { cardIcon } from './icons.js'

export interface AvatarBinding {
  readonly element: HTMLSpanElement
  update(options: Partial<AvatarProps>): void
  destroy(): void
}

export function mountAvatar(host: HTMLElement, initial: AvatarProps = {}): AvatarBinding {
  const doc = host.ownerDocument
  const element = doc.createElement('span'), fallback = doc.createElement('span')
  fallback.className = 'palm-ui-avatar__fallback'
  fallback.setAttribute('aria-hidden', 'true')
  let options = {...initial}, source: string | undefined, image: HTMLImageElement | undefined
  let loaded = false, disposed = false
  function releaseImage() {
    image?.removeEventListener('load', onLoad)
    image?.removeEventListener('error', onError)
    image?.remove()
    image = undefined
  }
  function showFallback() { if (fallback.parentNode !== element) element.prepend(fallback) }
  function onLoad(event: Event) {
    if (disposed || !image || event.currentTarget !== image) return
    loaded = true
    image.setAttribute('data-loaded', 'true')
    fallback.remove()
  }
  function onError(event: Event) {
    if (disposed || !image || event.currentTarget !== image) return
    releaseImage()
    loaded = false
    showFallback()
  }
  function render() {
    const props = avatarPresentation(options)
    element.className = 'palm-ui-avatar palm-ui-avatar--' + props.size + (props.tone ? ' palm-ui-tone--' + props.tone : '')
    element.dataset.shape = props.shape
    if (props.tone) element.dataset.tone = props.tone
    else delete element.dataset.tone
    if (props.name) { element.setAttribute('role', 'img'); element.setAttribute('aria-label', props.name) }
    else { element.removeAttribute('role'); element.removeAttribute('aria-label') }
    if (props.initials) fallback.textContent = props.initials
    else {
      const icon = cardIcon(doc, 'user', 24)
      icon.classList.add('palm-ui-avatar__icon')
      fallback.replaceChildren(icon)
    }
    if (source !== props.src) {
      source = props.src
      releaseImage()
      loaded = false
      showFallback()
      if (source) {
        const photo = doc.createElement('img')
        image = photo
        photo.className = 'palm-ui-avatar__image'
        photo.alt = ''
        photo.decoding = 'async'
        photo.draggable = false
        photo.addEventListener('load', onLoad)
        photo.addEventListener('error', onError)
        element.append(photo)
        photo.src = source
        if (photo.complete && photo.naturalWidth > 0) { loaded = true; photo.setAttribute('data-loaded', 'true'); fallback.remove() }
      }
    }
    if (!loaded) showFallback()
  }
  try { render(); host.append(element) } catch (error) { destroy(); throw error }
  function destroy() {
    if (disposed) return
    disposed = true
    releaseImage()
    element.remove()
  }
  return {element, update(next) { if (!disposed) { options = {...options, ...next}; render() } }, destroy}
}

export interface AvatarGroupBinding {
  readonly element: HTMLUListElement
  update(options: Partial<AvatarGroupProps>): void
  destroy(): void
}

export function mountAvatarGroup(host: HTMLElement, initial: AvatarGroupProps): AvatarGroupBinding {
  const doc = host.ownerDocument, element = doc.createElement('ul')
  element.className = 'palm-ui-avatar-group'
  element.setAttribute('role', 'list')
  const rows = new Map<string | number, {item: HTMLLIElement; avatar: AvatarBinding}>()
  const overflow = doc.createElement('li'), counter = doc.createElement('span')
  overflow.className = 'palm-ui-avatar-group__item'
  counter.setAttribute('role', 'img')
  overflow.append(counter)
  let options = {...initial}, disposed = false
  function render(next: AvatarGroupProps) {
    const keys = new Set<string | number>()
    for (const item of next.items) {
      if (keys.has(item.id)) throw new TypeError('Duplicate avatar id: ' + item.id)
      keys.add(item.id)
    }
    const props = avatarGroupPresentation(next)
    const visibleKeys = new Set(props.visible.map(item => item.id))
    for (const [id, row] of rows) if (!visibleKeys.has(id)) { row.avatar.destroy(); row.item.remove(); rows.delete(id) }
    element.setAttribute('aria-label', props.label)
    element.dataset.layout = props.layout
    element.dataset.size = props.size
    let cursor = element.firstChild
    for (const item of props.visible) {
      const values: AvatarProps = {name:item.name, src:item.src, fallback:item.fallback, tone:item.tone, size:props.size, shape:props.shape}
      let row = rows.get(item.id)
      if (!row) {
        const li = doc.createElement('li')
        li.className = 'palm-ui-avatar-group__item'
        row = {item:li, avatar:mountAvatar(li, values)}
        rows.set(item.id, row)
      } else row.avatar.update(values)
      row.item.title = item.name
      if (row.item !== cursor) element.insertBefore(row.item, cursor)
      cursor = row.item.nextSibling
    }
    if (props.hidden.length) {
      counter.className = 'palm-ui-avatar palm-ui-avatar-group__overflow palm-ui-avatar--' + props.size
      counter.dataset.shape = props.shape
      counter.setAttribute('aria-label', props.overflowName)
      counter.textContent = '+' + props.hidden.length
      overflow.title = props.overflowName
      if (overflow !== cursor) element.insertBefore(overflow, cursor)
    } else overflow.remove()
    if (next.items.length) { if (element.parentNode !== host) host.append(element) }
    else element.remove()
    options = next
  }
  try { render(options) } catch (error) { destroy(); throw error }
  function destroy() {
    if (disposed) return
    disposed = true
    for (const row of rows.values()) row.avatar.destroy()
    rows.clear()
    element.remove()
  }
  return {element, update(next) { if (!disposed) render({...options, ...next}) }, destroy}
}
