import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import { panelDraftStorageKey } from '../panelDraft'

it('offers the current qualifiers and copies the archived Ferrari top speed', async () => {
  vi.stubGlobal('localStorage', createStorage())
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  let wrapper = mount(App, { attachTo: document.body })
  try {
    const control = (caption: string) => formControl(wrapper, caption)
    await control('Panel template').setValue('testedSpecs')
    await control('Year').setValue('2001')
    await control('Make').setValue('Ferrari')
    await control('Model').setValue('360 Spider F1')
    await control('Top Speed').setValue('175')
    const group = wrapper.get('[role="radiogroup"][aria-label="Qualifier for Top Speed"]')
    expect(group.findAll('input').map(input => input.attributes('value'))).toEqual([
      '', 'C/D est', 'gov ltd', 'mfr claim', 'redline ltd',
    ])
    expect(wrapper.get('[role="radiogroup"][aria-label="Qualifier for Wheelbase"]').findAll('input').map(input => input.attributes('value'))).toEqual(['', 'C/D est'])
    await group.get('input[value="redline ltd"]').setValue(true)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).toContain('Top Speed (redline ltd): 175 mph')
    await vi.waitFor(() => expect(window.localStorage.getItem(panelDraftStorageKey)).not.toBeNull())
    const saved = JSON.parse(window.localStorage.getItem(panelDraftStorageKey)!)
    saved.panel.vehicleOne.sections.testing.fields.find((field: { id: string }) => field.id === 'top-speed').qualifier = "mfr's claim"
    saved.panel.vehicleOne.sections.dimensions.fields.find((field: { id: string }) => field.id === 'wheelbase').value = '98.6'
    saved.panel.vehicleOne.sections.dimensions.fields.find((field: { id: string }) => field.id === 'wheelbase').qualifier = 'gov ltd'
    window.localStorage.setItem(panelDraftStorageKey, JSON.stringify(saved))
    wrapper.unmount()
    wrapper = mount(App, { attachTo: document.body })
    const restored = wrapper.get('[role="radiogroup"][aria-label="Qualifier for Top Speed"]')
    expect((restored.get('input[value="mfr claim"]').element as HTMLInputElement).checked).toBe(true)
    expect(wrapper.text()).toContain('Saved qualifier: gov ltd. Select None to remove it.')
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).toContain('Top Speed (mfr claim): 175 mph')
    expect(writeText.mock.lastCall?.[0]).toContain('Wheelbase: 98.6 in (gov ltd)')
    await wrapper.get('[role="radiogroup"][aria-label="Qualifier for Wheelbase"] input[value=""]').setValue(true)
    expect(wrapper.text()).not.toContain('Saved qualifier: gov ltd.')
    await formControl(wrapper, 'Panel template').setValue('firstDrive')
    await wrapper.get('[role="radiogroup"][aria-label="Qualifier for Top Speed"] input[value="redline ltd"]').setValue(true)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).toContain('Top Speed (redline ltd): 175 mph')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
