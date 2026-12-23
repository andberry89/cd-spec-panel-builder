import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { mount } from '@vue/test-utils'
import App from '../App.vue'
import { panelDraftStorageKey } from '../panelDraft'

import { createStorage } from './storage'

describe('App', () => {
  let storage: Storage

  beforeEach(() => {
    storage = createStorage()
    Object.defineProperty(window, 'localStorage', { configurable: true, value: storage })
  })

  afterEach(() => {
    storage.clear()
    vi.restoreAllMocks()
  })

  it('mounts renders properly', () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toContain('C/D Spec Panel Builder')
    expect(wrapper.text()).toContain('Vehicle 1')
    expect(wrapper.text()).toContain('Preview')
  })

  it('shows missing vehicle identity details without blocking editing', async () => {
    const wrapper = mount(App)
    expect(wrapper.text()).toContain('Vehicle 1 is missing year, make, and model')

    await wrapper.find('input[placeholder="2026"]').setValue('2025')
    expect(wrapper.text()).toContain('Vehicle 1 is missing make and model')
    expect(wrapper.find('button.copy-button').attributes('disabled')).toBeUndefined()

    wrapper.unmount()
  })

  it('gives vehicle forms and section controls distinct accessible names', async () => {
    const wrapper = mount(App)
    expect(wrapper.find('form[aria-label="Vehicle 1 details"]').exists()).toBe(true)
    expect(wrapper.find('input[aria-label="Include Price for Vehicle 1"]').exists()).toBe(true)
    expect(wrapper.find('span[role="status"][aria-live="polite"]').exists()).toBe(true)

    await wrapper.find('button.add-vehicle-button').trigger('click')
    expect(wrapper.find('form[aria-label="Vehicle 2 details"]').exists()).toBe(true)
    expect(wrapper.find('input[aria-label="Include Price for Vehicle 2"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('keeps expanding a section independent of including it in the panel', async () => {
    const wrapper = mount(App, { attachTo: document.body })
    try {
      const checkbox = wrapper.get('input[aria-label="Include Price for Vehicle 1"]')
      const section = checkbox.element.closest('details')!
      const summary = section.querySelector('summary')!

      summary.click()
      expect(section.open).toBe(false)
      expect(checkbox.element).toHaveProperty('checked', true)
      await checkbox.trigger('click')
      expect(checkbox.element).toHaveProperty('checked', false)
      expect(section.open).toBe(false)
      await checkbox.trigger('click')
      summary.click()
      expect(section.open).toBe(true)
      expect(checkbox.element).toHaveProperty('checked', true)
    } finally {
      wrapper.unmount()
    }
  })

  it('automatically saves the panel and restores it on the next visit', async () => {
    const wrapper = mount(App)
    await wrapper.find('input[placeholder="2026"]').setValue('2024')

    await vi.waitFor(() => {
      const saved = window.localStorage.getItem(panelDraftStorageKey)
      expect(saved).not.toBeNull()
      const draft = JSON.parse(saved ?? '{}') as {
        panel: { vehicleOne: { identity: { year: string } } }
      }
      expect(draft.panel.vehicleOne.identity.year).toBe('2024')
    }, { timeout: 1500 })
    wrapper.unmount()

    const restored = mount(App)
    expect((restored.find('input[placeholder="2026"]').element as HTMLInputElement).value).toBe('2024')
    expect(restored.text()).toContain('Draft restored from this browser.')
    restored.unmount()
  })

  it('starts with a blank panel when saved draft data is unreadable', () => {
    window.localStorage.setItem(panelDraftStorageKey, '{not-json')

    const wrapper = mount(App)
    expect((wrapper.find('input[placeholder="2026"]').element as HTMLInputElement).value).toBe('')
    expect(wrapper.text()).toContain('Changes save automatically in this browser.')
    wrapper.unmount()
  })

  it('preserves manual HTML when form values change and asks before replacing it', async () => {
    const wrapper = mount(App)
    const textarea = wrapper.find('textarea[aria-label="Editable specifications HTML"]')
    await wrapper.find('input[placeholder="2026"]').setValue('2026')
    expect((textarea.element as HTMLTextAreaElement).value).toContain('2026')

    const manualHtml = '<p><strong>Editor adjustment</strong></p>'
    await textarea.setValue(manualHtml)

    expect(wrapper.find('iframe').attributes('sandbox')).toBe('')
    expect(wrapper.find('iframe').attributes('srcdoc')).toContain(manualHtml)
    expect(wrapper.text()).toContain('Manual edits are preserved.')

    await wrapper.find('input[placeholder="2026"]').setValue('2025')
    expect((textarea.element as HTMLTextAreaElement).value).toBe(manualHtml)

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await wrapper.find('button.regenerate-button').trigger('click')
    expect((textarea.element as HTMLTextAreaElement).value).toBe(manualHtml)

    confirm.mockReturnValue(true)
    await wrapper.find('button.regenerate-button').trigger('click')
    expect(confirm).toHaveBeenCalledTimes(2)
    expect((textarea.element as HTMLTextAreaElement).value).toContain('2025')
    expect(wrapper.text()).not.toContain('Manual edits are preserved.')
    wrapper.unmount()
  })

  it('shows a persistent copy error and allows a successful retry', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('denied'))
      .mockResolvedValueOnce(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const wrapper = mount(App)
    try {
      const button = wrapper.get('button.copy-button')
      const status = wrapper.get('.copy-status')
      await button.trigger('click')
      await vi.waitFor(() => expect(status.text()).toBe('Copy failed. Select and copy the HTML below.'))
      expect(button.text()).toBe('Copy HTML')
      expect(wrapper.find('textarea[aria-label="Editable specifications HTML"]').exists()).toBe(true)
      await button.trigger('click')
      await vi.waitFor(() => expect(status.text()).toBe('HTML copied to clipboard.'))
      expect(button.text()).toBe('Copied')
      expect(writeText).toHaveBeenCalledTimes(2)
    } finally {
      wrapper.unmount()
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })

  it('shows the copy error when the clipboard API is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    const wrapper = mount(App)
    try {
      await wrapper.get('button.copy-button').trigger('click')
      expect(wrapper.get('.copy-status').text()).toBe('Copy failed. Select and copy the HTML below.')
    } finally {
      wrapper.unmount()
      Reflect.deleteProperty(navigator, 'clipboard')
    }
  })

  it('copies the edited HTML and restores manual source edits from the saved draft', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })

    const wrapper = mount(App)
    const manualHtml = '<p>Ready to paste</p>'
    await wrapper.find('textarea[aria-label="Editable specifications HTML"]').setValue(manualHtml)
    await wrapper.find('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenCalledWith(manualHtml)

    await vi.waitFor(() => {
      const saved = window.localStorage.getItem(panelDraftStorageKey)
      expect(saved).not.toBeNull()
      const draft = JSON.parse(saved ?? '{}') as { htmlOverride?: string }
      expect(draft.htmlOverride).toBe(manualHtml)
    }, { timeout: 1500 })
    wrapper.unmount()

    const restored = mount(App)
    expect((restored.find('textarea[aria-label="Editable specifications HTML"]')
      .element as HTMLTextAreaElement).value).toBe(manualHtml)
    expect(restored.text()).toContain('Manual edits are preserved.')
    restored.unmount()
  })
})
