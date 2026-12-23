import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import { panelDraftStorageKey } from '../panelDraft'

it('opens vehicle type details and restores independent details for both vehicles', async () => {
  vi.stubGlobal('localStorage', createStorage())
  let wrapper = mount(App, { attachTo: document.body })
  try {
    const firstDetails = wrapper.get('form[aria-label="Vehicle 1 details"] details.vehicle-type-details')
    expect(firstDetails.text().match(/Vehicle type details/g)).toHaveLength(1)
    expect((firstDetails.element as HTMLDetailsElement).open).toBe(true)
    await firstDetails.get('summary').trigger('click')
    expect((firstDetails.element as HTMLDetailsElement).open).toBe(false)
    await firstDetails.get('summary').trigger('click')

    await wrapper.get('button.add-vehicle-button').trigger('click')
    const first = wrapper.get('form[aria-label="Vehicle 1 details"]')
    const second = wrapper.get('form[aria-label="Vehicle 2 details"]')
    expect((second.get('details.vehicle-type-details').element as HTMLDetailsElement).open).toBe(true)
    for (const [vehicle, values] of [
      [first, {
        'Engine position': 'front', 'Driven wheels': 'all', Passengers: '5', Doors: '4', wagon: true,
      }],
      [second, {
        'Engine position': 'mid', 'Driven wheels': 'rear', Passengers: '2', Doors: '2', targa: true,
      }],
    ] as const) {
      for (const [label, value] of Object.entries(values)) await formControl(vehicle, label).setValue(value)
    }
    await vi.waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem(panelDraftStorageKey) ?? '{}')
      expect(saved.panel?.vehicleOne.identity.vehicleType.bodyStyles).toEqual(['wagon'])
      expect(saved.panel?.vehicleTwo.identity.vehicleType.bodyStyles).toEqual(['targa'])
    })
    wrapper.unmount()
    wrapper = mount(App, { attachTo: document.body })
    const restoredFirst = wrapper.get('form[aria-label="Vehicle 1 details"]')
    const restoredSecond = wrapper.get('form[aria-label="Vehicle 2 details"]')
    expect((restoredFirst.get('details.vehicle-type-details').element as HTMLDetailsElement).open).toBe(true)
    expect((restoredSecond.get('details.vehicle-type-details').element as HTMLDetailsElement).open).toBe(true)
    for (const [vehicle, expected] of [
      [restoredFirst, { 'Engine position': 'front', 'Driven wheels': 'all', Passengers: '5', Doors: '4' }],
      [restoredSecond, { 'Engine position': 'mid', 'Driven wheels': 'rear', Passengers: '2', Doors: '2' }],
    ] as const) {
      for (const [label, value] of Object.entries(expected)) {
        expect((formControl(vehicle, label).element as HTMLInputElement | HTMLSelectElement).value).toBe(value)
      }
    }
    expect((formControl(restoredFirst, 'wagon').element as HTMLInputElement).checked).toBe(true)
    expect((formControl(restoredSecond, 'targa').element as HTMLInputElement).checked).toBe(true)
    const html = (wrapper.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value
    expect(html).toContain('Vehicle Type: front-engine, all-wheel-drive, 5-passenger, 4-door wagon')
    expect(html).toContain('Vehicle Type: mid-engine, rear-wheel-drive, 2-passenger, 2-door targa')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})
