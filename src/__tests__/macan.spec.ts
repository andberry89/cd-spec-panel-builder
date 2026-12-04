import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import reference from './fixtures/macan-comparison.html?raw'

it('copies both Macan panels and keeps their qualifiers independent', async () => {
  vi.stubGlobal('localStorage', createStorage())
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const wrapper = mount(App, { attachTo: document.body })
  try {
    await formControl(wrapper, 'Panel template').setValue('testedSpecs')
    await wrapper.get('button.add-vehicle-button').trigger('click')
    const vehicles = wrapper.findAll('form.vehicle-form')
    const common = {
      Year: '2022', Make: 'Porsche', 'Engine position': 'front', 'Driven wheels': 'all', Passengers: '5',
      Doors: '4', wagon: true, Valvetrain: 'DOHC', 'Head material': 'aluminum',
      'Fuel injection': 'direct', Transmission: '7-speed dual-clutch automatic',
      'Suspension, F/R': 'multilink/multilink', Wheelbase: '110.5', Length: '186.1', Height: '63.8',
      'Passenger Volume': '96', 'Cargo Volume': '17', '1-ft rollout': '0.2',
    }
    const values = [
      {
        ...common, Model: 'Macan', 'Base/As Tested': '$56,250/$63,270', turbocharged: true,
        'Number of valves': '16', 'Cylinder layout': 'inline', 'Number of cylinders': '4',
        'Block material': 'iron', 'Multiple cylinder heads': false, 'Displacement (in³)': '121',
        'Displacement (cm³)': '1984', 'Power (hp)': '261', 'Power at (rpm)': '6500',
        'Torque (lb-ft)': '295', 'Torque at (rpm)': '1800', 'Brakes, F/R': '13.8-in vented disc/13.0-in vented disc',
        Tires: 'Michelin Pilot Sport 4', 'Tire Size, F/R': '235/55R-19 101Y NEO / 255/50R-19 103Y NEO',
        Width: '75.6', 'Curb Weight': '4199', '60 mph': '5.0', '100 mph': '14.4',
        '1/4-Mile': '13.7 @ 98 mph', '130 mph': '32.5', 'Rolling Start, 5–60 mph': '5.9',
        'Top Gear, 30–50 mph': '3.0', 'Top Gear, 50–70 mph': '4.0', 'Top Speed': '144',
        'Braking, 70–0 mph': '163', 'Braking, 100–0 mph': '342', 'Roadholding, 300-ft Skidpad': '0.89',
        'Combined/City/Highway': '21/19/25',
      },
      {
        ...common, Model: 'Macan S', 'Base/As Tested': '$66,750/$73,040', 'twin-turbocharged': true,
        'Number of valves': '24', 'Cylinder layout': 'V', 'Number of cylinders': '6',
        'Block material': 'aluminum', 'Displacement (in³)': '177', 'Displacement (cm³)': '2894',
        'Power (hp)': '375', 'Power at (rpm)': '6700', 'Torque (lb-ft)': '383', 'Torque at (rpm)': '1850',
        'Brakes, F/R': '14.2-in vented disc/13.0-in vented disc', Tires: 'Michelin Latitude Sport 3',
        'Tire Size, F/R': '265/45R-20 104Y N0 / 295/40R-20 106Y N0', Width: '76.1', 'Curb Weight': '4386',
        '60 mph': '3.8', '100 mph': '10.4', '1/4-Mile': '12.5 @ 108 mph', '130 mph': '20.2',
        'Rolling Start, 5–60 mph': '4.8', 'Top Gear, 30–50 mph': '2.7', 'Top Gear, 50–70 mph': '3.6',
        'Top Speed': '160', 'Braking, 70–0 mph': '160', 'Braking, 100–0 mph': '316',
        'Roadholding, 300-ft Skidpad': '0.91', Observed: '18', '75-mph Highway Driving': '26',
        '75-mph Highway Range': '440', 'Combined/City/Highway': '19/17/23',
      },
    ]
    for (const [index, data] of values.entries()) {
      const vehicle = vehicles[index]!
      for (const [caption, value] of Object.entries(data)) await formControl(vehicle, caption).setValue(value)
      await formControl(vehicle, 'Intercooled').setValue(true)
      await vehicle.get('input[value="mfr claim"]').setValue(true)
    }
    await vehicles[0]!.get('input[name="qualifier-vehicle-one-top-speed"][value="gov ltd"]').setValue(true)
    expect((vehicles[0]!.get('input[name="qualifier-vehicle-one-top-speed"][value="gov ltd"]').element as HTMLInputElement).checked).toBe(true)
    expect((vehicles[1]!.get('input[value="mfr claim"]').element as HTMLInputElement).checked).toBe(true)
    await vehicles[0]!.get('input[value="mfr claim"]').setValue(true)
    const firstClaim = vehicles[0]!.get('input[value="mfr claim"]')
    const secondClaim = vehicles[1]!.get('input[value="mfr claim"]')
    expect((firstClaim.element as HTMLInputElement).checked).toBe(true)
    expect((secondClaim.element as HTMLInputElement).checked).toBe(true)
    expect(firstClaim.attributes('name')).not.toBe(secondClaim.attributes('name'))
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenLastCalledWith(reference.trimEnd().replace(/mfr's claim/g, 'mfr claim'))
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
