import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import { panelDraftStorageKey } from '../panelDraft'
import reference from './fixtures/mercedes-electric.html?raw'

it('copies the complete Mercedes electric panel and restores its grouped motors', async () => {
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  vi.stubGlobal('localStorage', createStorage())
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  let wrapper = mount(App)
  try {
    const control = (caption: string) => formControl(wrapper, caption)
    for (const [caption, value] of Object.entries({
      'Panel template': 'firstDrive', Year: '2027', Make: 'Mercedes-AMG', Model: 'GT 4-Door Coupe',
      'front motor': true, 'rear motor': true, 'Driven wheels': 'all', Passengers: '4- or 5', Doors: '4',
      hatchback: true, 'Trim or configuration': 'GT55', 'Base price': '146550',
      'System type': 'electric', 'Number of electric motors': '2',
      'Total power (hp)': '805 or 1153', 'Total torque (lb-ft)': '1372 or 1475',
      'Battery cooling': 'liquid', 'Battery chemistry': 'lithium-ion', 'Battery capacity (kWh)': '106',
      'Peak charge rate, AC (kW)': '11.0', 'Peak charge rate, DC (kW)': '600',
      Transmission: 'direct-drive',
      Wheelbase: '119.7', Length: '200.6', Width: '77.1', Height: '55.6',
      'Cargo Volume': '15', 'Front Trunk Volume': '1', 'Curb Weight': '5300–5500',
      '60 mph': '1.9–2.8', '100 mph': '4.1–6.3', '1/4-Mile': '9.1–10.8', 'Top Speed': '143–186',
      'Combined/City/Highway': '85–92/90–95/80–90', 'EPA Range': '314–325',
    })) await control(caption).setValue(value)

    await wrapper.get('.price-form-heading .add-button').trigger('click')
    const trim = wrapper.findAll('.trim-form')[1]!
    await formControl(trim, 'Trim or configuration').setValue('GT63')
    await formControl(trim, 'Base price').setValue('177000')
    await formControl(trim, 'This price is a').setValue(true)
    const [front, rear] = wrapper.findAll('.motor-entry')
    await formControl(front!, 'Motor type').setValue('permanent-magnet synchronous AC')
    await formControl(front!, 'Power (hp)').setValue('302')
    await formControl(rear!, 'Motors in this group').setValue('2')
    await formControl(rear!, 'Motor type').setValue('permanent-magnet synchronous AC')
    await formControl(rear!, 'Power (hp)').setValue('402 or 469')
    for (const field of ['curb-weight', 'epa-fuel-economy', 'epa-range']) {
      await wrapper.get(`input[name="qualifier-vehicle-one-${field}"][value="C/D est"]`).setValue(true)
    }
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenLastCalledWith(reference.trimEnd())
    await vi.waitFor(() => expect(window.localStorage.length).toBeGreaterThan(0))
    wrapper.unmount()
    wrapper = mount(App)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenLastCalledWith(reference.trimEnd())

    const stored = JSON.parse(window.localStorage.getItem(panelDraftStorageKey)!)
    stored.panel.vehicleOne.sections.dimensions.fields = stored.panel.vehicleOne.sections.dimensions.fields
      .filter((field: { id: string }) => field.id !== 'front-trunk-volume')
    delete stored.panel.vehicleOne.powertrainVariants[0].motors[1].count
    window.localStorage.setItem(panelDraftStorageKey, JSON.stringify(stored))
    wrapper.unmount()
    wrapper = mount(App)
    expect(formControl(wrapper, 'Front Trunk Volume').element).toHaveProperty('value', '')
    expect(formControl(wrapper.findAll('.motor-entry')[1]!, 'Motors in this group').element).toHaveProperty('value', '1')
    expect(formControl(wrapper, 'Wheelbase').element).toHaveProperty('value', '119.7')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
