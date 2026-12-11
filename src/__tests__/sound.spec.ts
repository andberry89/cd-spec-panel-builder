import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { createStorage } from './storage'
import { panelDraftStorageKey } from '../panelDraft'

it('restores legacy sound readings without losing unusual text or manual HTML', async () => {
  vi.stubGlobal('localStorage', createStorage())
  let wrapper = mount(App)
  try {
    await wrapper.get('input[placeholder="2026"]').setValue('2026')
    await vi.waitFor(() => expect(window.localStorage.getItem(panelDraftStorageKey)).not.toBeNull())
    wrapper.unmount()
    const draft = JSON.parse(window.localStorage.getItem(panelDraftStorageKey)!)
    const fields = draft.panel.vehicleOne.sections.interiorSound.fields
    const idle = fields.find((field: { id: string }) => field.id === 'sound-idle')
    const throttle = fields.find((field: { id: string }) => field.id === 'sound-full-throttle')
    const cruising = fields.find((field: { id: string }) => field.id === 'sound-cruising')
    delete idle.soundStructured
    delete throttle.soundStructured
    delete cruising.soundStructured
    idle.value = '41 dBA/3 sone'
    throttle.value = '78 dBA'
    cruising.value = '67 dBA/22 sone measured with notes'
    cruising.linkSone = true
    window.localStorage.setItem(panelDraftStorageKey, JSON.stringify(draft))
    wrapper = mount(App)
    expect((wrapper.get('input[aria-label="Idle dBA"]').element as HTMLInputElement).value).toBe('41')
    expect((wrapper.get('input[aria-label="Idle sone"]').element as HTMLInputElement).value).toBe('3')
    expect((wrapper.get('input[aria-label="Full Throttle dBA"]').element as HTMLInputElement).value).toBe('78')
    expect(wrapper.text()).toContain('Saved sound value could not be separated')
    const source = (wrapper.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value
    expect(source).toContain('Idle: 41 dBA/3 sone')
    expect(source).toContain('67 dBA/22 <a href=')
    expect(source).toContain('sone</a> measured with notes')
    const manual = '<p>Edited by the user</p>'
    await wrapper.get('textarea[aria-label="Editable specifications HTML"]').setValue(manual)
    await vi.waitFor(() => expect(JSON.parse(window.localStorage.getItem(panelDraftStorageKey)!).htmlOverride).toBe(manual))
    wrapper.unmount()
    wrapper = mount(App)
    expect((wrapper.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value).toBe(manual)
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})

it('renders a sone-only reading and removes it when cleared', async () => {
  vi.stubGlobal('localStorage', createStorage())
  const wrapper = mount(App)
  try {
    await wrapper.get('input[aria-label="Idle sone"]').setValue('3')
    const source = () => (wrapper.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value
    expect(source()).toContain('Idle: 3 sone')
    await wrapper.get('input[aria-label="Idle sone"]').setValue('')
    expect(source()).not.toContain('<strong>Interior Sound</strong>')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})
