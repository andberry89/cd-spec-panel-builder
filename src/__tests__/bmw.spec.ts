import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import bmw from './fixtures/bmw-x5-first-drive.html?raw'

it('copies the complete BMW X5 First Drive panel from the form', async () => {
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  vi.stubGlobal('localStorage', createStorage())
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const wrapper = mount(App)
  try {
    const control = (caption: string) => formControl(wrapper, caption)
    for (const [caption, value] of Object.entries({
      'Panel template': 'firstDrive', Year: '2027', Make: 'BMW', Model: 'X5 40',
      'Engine position': 'front', 'Driven wheels': 'rear-or-all', Passengers: '5', Doors: '4', wagon: true,
      'Trim or configuration': 'sDrive', 'Base price': '71250',
      'System type': 'hybrid', turbocharged: true, Intercooled: true, Valvetrain: 'DOHC',
      'Number of valves': '24', 'Miller-cycle': true, 'Displacement (liters)': '3.0',
      'Cylinder layout': 'inline', 'Number of cylinders': '6', 'Power (hp)': '394', 'Torque (lb-ft)': '398',
      'Number of electric motors': '1', 'Motor current': 'AC', 'Total power (hp)': '394', 'Total torque (lb-ft)': '428',
      Transmission: '8-speed automatic', Wheelbase: '119.5', Length: '197.2', Width: '78.7', Height: '68.9',
      'Cargo Volume': '68/27', 'Curb Weight': '5100–5250', '60 mph': '4.7–4.8', '100 mph': '11.2–11.3',
      '1/4-Mile': '13.3–13.4', 'Top Speed': '130–155', 'Combined/City/Highway': '26/24/28',
    })) {
      await control(caption).setValue(value)
    }
    await wrapper.get('.price-form-heading .add-button').trigger('click')
    const xDrive = wrapper.findAll('.trim-form')[1]!
    await formControl(xDrive, 'Trim or configuration').setValue('xDrive')
    await formControl(xDrive, 'Base price').setValue('73550')
    const motor = wrapper.get('.motor-entry')
    await formControl(motor, 'Power (hp)').setValue('17')
    await formControl(motor, 'Torque (lb-ft)').setValue('148')
    for (const field of ['curb-weight', 'epa-fuel-economy']) {
      await wrapper.get(`input[name="qualifier-vehicle-one-${field}"][value="C/D est"]`).setValue(true)
    }
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenCalledWith(bmw.trimEnd())
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
