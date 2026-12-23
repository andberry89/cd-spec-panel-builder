import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import { panelDraftStorageKey } from '../panelDraft'

it('uses the selected powertrain for observed and EPA units and restores old PHEV drafts', async () => {
  vi.stubGlobal('localStorage', createStorage())
  let wrapper = mount(App)
  try {
    const control = (caption: string) => formControl(wrapper, caption)
    await control('Panel template').setValue('testedSpecs')
    await control('System type').setValue('phev')
    await control('Observed').setValue('42')
    await control('Combined/City/Highway').setValue('40/39/41')
    await control('Combined Gasoline + Electricity').setValue('95')
    await control('EV Range').setValue('35')
    const source = () => (wrapper.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value
    const observedLabel = () => control('Observed').element.closest('label')?.textContent

    for (const [choice, observed, epa] of [
      ['combustion', 'mpg', 'mpg'], ['hybrid', 'mpg', 'mpg'],
      ['phev', 'MPGe', 'mpg'], ['electric', 'MPGe', 'MPGe'],
    ]) {
      await control('System type').setValue(choice)
      expect(observedLabel()).toContain(`· ${observed}`)
      expect(source()).toContain(`Observed: 42 ${observed}`)
      expect(source()).toContain(`Combined/City/Highway: 40/39/41 ${epa}`)
    }
    await control('System type').setValue('phev')
    expect(source()).toContain('Combined Gasoline + Electricity: 95 MPGe')
    expect(source()).toContain('EV Range: 35 mi')
    await wrapper.get('input[aria-label="75-mph Highway Driving, EV Mode"]').setValue('36')
    await wrapper.get('input[aria-label="75-mph Highway Driving, Hybrid Mode"]').setValue('28')
    expect(source()).toContain('75-mph Highway Driving, EV/Hybrid Mode: 36 MPGe/28 mpg')
    await control('Battery capacity (kWh)').setValue('18')
    await control('Peak charge rate, AC (kW)').setValue('7.2')
    await vi.waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(panelDraftStorageKey) ?? '{}')
      expect(saved.panel?.vehicleOne.powertrainVariants[0].batteryCapacity).toBe('18')
    })
    wrapper.unmount()
    wrapper = mount(App)
    expect((formControl(wrapper, 'System type').element as HTMLSelectElement).value).toBe('phev')
    expect((formControl(wrapper, 'Battery capacity (kWh)').element as HTMLInputElement).value).toBe('18')
    await formControl(wrapper, 'System type').setValue('hybrid')
    expect(wrapper.findAll('label').some(label => label.text().includes('Battery capacity'))).toBe(false)
    await formControl(wrapper, 'System type').setValue('phev')
    expect((formControl(wrapper, 'Battery capacity (kWh)').element as HTMLInputElement).value).toBe('18')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})

it('asks for an explicit observed unit when populated options disagree', async () => {
  vi.stubGlobal('localStorage', createStorage())
  const wrapper = mount(App)
  try {
    await formControl(wrapper, 'Panel template').setValue('testedSpecs')
    await formControl(wrapper, 'Power (hp)').setValue('200')
    await wrapper.get('.variants-header button').trigger('click')
    const second = wrapper.findAll('.variant-entry')[1]!
    await formControl(second, 'System type').setValue('phev')
    await formControl(second, 'Power (hp)').setValue('250')
    await formControl(wrapper, 'Observed').setValue('42')
    await formControl(second, 'System type').setValue('electric')
    await formControl(second, 'Total power (hp)').setValue('250')
    await formControl(wrapper, 'Combined/City/Highway').setValue('40/39/41')
    expect(wrapper.text()).toContain('Include mpg or MPGe with this value.')
    const source = () => (wrapper.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value
    expect(source()).toContain('Observed: 42</p>')
    expect(source()).toContain('Combined/City/Highway: 40/39/41</p>')
    await formControl(wrapper, 'Observed').setValue('42 MPGe')
    expect(source()).toContain('Observed: 42 MPGe</p>')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})
