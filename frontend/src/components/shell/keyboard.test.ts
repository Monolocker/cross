import { describe, expect, it } from 'vitest'
import { isEditableTarget, isSearchShortcut } from './keyboard'

describe('isEditableTarget', () => {
  it('is true for fields and editable content', () => {
    expect(isEditableTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true)
    expect(isEditableTarget({ tagName: 'textarea' } as unknown as EventTarget)).toBe(true)
    expect(isEditableTarget({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true)
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true)
  })

  it('is false elsewhere', () => {
    expect(isEditableTarget(null)).toBe(false)
    expect(isEditableTarget({ tagName: 'BODY' } as unknown as EventTarget)).toBe(false)
    expect(isEditableTarget({ tagName: 'BUTTON', isContentEditable: false } as unknown as EventTarget)).toBe(false)
  })
})

describe('isSearchShortcut', () => {
  const key = { key: '/', metaKey: false, ctrlKey: false, altKey: false }

  it('is a bare slash', () => {
    expect(isSearchShortcut(key)).toBe(true)
    expect(isSearchShortcut({ ...key, key: '?' })).toBe(false)
    expect(isSearchShortcut({ ...key, metaKey: true })).toBe(false)
    expect(isSearchShortcut({ ...key, ctrlKey: true })).toBe(false)
    expect(isSearchShortcut({ ...key, altKey: true })).toBe(false)
  })
})
