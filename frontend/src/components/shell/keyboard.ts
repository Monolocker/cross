// Keyboard helpers for the shell's global shortcuts.

interface MaybeEditable {
  tagName?: string
  isContentEditable?: boolean
}

// True when a key press lands in something the user types into, where a
// global shortcut such as "/" must not fire.
export function isEditableTarget(target: EventTarget | null): boolean {
  if (target === null || typeof target !== 'object') {
    return false
  }
  const element = target as MaybeEditable
  if (element.isContentEditable === true) {
    return true
  }
  const tag = element.tagName?.toUpperCase()
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

// The "/" that focuses search: no modifier (Shift is allowed, some
// layouts need it to type "/").
export function isSearchShortcut(event: { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean }): boolean {
  return event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey
}
