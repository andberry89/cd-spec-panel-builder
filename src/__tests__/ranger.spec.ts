import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import { loadPanelDraft } from '../panelDraft'
import reference from './fixtures/ranger-long-term.html?raw'

it('copies the Ranger panel and preserves the optional sone link in saved drafts', async () => {
  vi.stubGlobal('localStorage', createStorage())
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  let wrapper = mount(App)
  try {
    const control = (caption: string) => formControl(wrapper, caption)
    for (const [caption, value] of Object.entries({
      'Panel template': 'longTerm', Year: '2026', Make: 'Ford', Model: 'Ranger Raptor',
      'Engine position': 'front', 'Driven wheels': 'rear/4', Passengers: '5', Doors: '4', pickup: true,
      Base: '$58,965/$60,415',
      Options: 'spray-in bed liner, $525; Shelter Green Metallic paint, $395; SiriusXM with 360L satellite radio 3-year plan, $300; keyless-entry keypad, $230',
      'twin-turbocharged': true, Intercooled: true, Valvetrain: 'DOHC', 'Number of valves': '24',
      'Cylinder layout': 'V', 'Number of cylinders': '6', 'Block material': 'iron-and-aluminum',
      'Head material': 'aluminum', 'Fuel injection': 'port and direct',
      'Displacement (in³)': '180', 'Displacement (cm³)': '2956', 'Power (hp)': '405',
      'Power at (rpm)': '5500', 'Torque (lb-ft)': '430', 'Torque at (rpm)': '3500',
      Transmission: '10-speed automatic', 'Suspension, F/R': 'control arms/live axle',
      'Brakes, F/R': '12.2-in vented disc/12.1-in vented disc', Tires: 'BFGoodrich All-Terrain T/A KO3',
      'Tire Size, F/R': 'LT285/70R-17 116/113S M+S 3PMSF', Wheelbase: '128.7', Length: '210.9',
      Width: '79.8', Height: '75.9', 'Passenger Volume': '55/43', 'Curb Weight': '5358',
      '60 mph': '5.2', '100 mph': '14.6', '1/4-Mile': '13.9 @ 98 mph', '1-ft rollout': '0.3',
      'Rolling Start, 5–60 mph': '5.8', 'Top Gear, 30–50 mph': '3.1', 'Top Gear, 50–70 mph': '4.1',
      'Top Speed': '105', 'Braking, 70–0 mph': '223', 'Roadholding, 300-ft Skidpad': '0.68',
      'Idle dBA': '42', 'Idle sone': '3', 'Full Throttle dBA': '77', '70-mph Cruising dBA': '67', '70-mph Cruising sone': '23',
      'Link sone to C/D explanation': true, Observed: '14', 'Unscheduled Oil Additions': '0',
      'Combined/City/Highway': '17/16/18', 'Bumper to bumper': '3 years/36,000 miles',
      Powertrain: '5 years/60,000 miles', 'Corrosion protection': '5 years/unlimited miles',
      'Roadside assistance': '5 years/60,000 miles',
    })) await control(caption).setValue(value)
    await wrapper.get('input[name="qualifier-vehicle-one-top-speed"][value="gov ltd"]').setValue(true)
    await wrapper.get('button.copy-button').trigger('click')
    // The reference includes trailing line breaks in the chassis and warranty paragraphs.
    const expected = reference.trimEnd().replace(/<br>\n<\/p>/g, '</p>')
    expect(writeText).toHaveBeenLastCalledWith(expected)
    await vi.waitFor(() => {
      const cruising = loadPanelDraft()?.panel.vehicleOne.sections.interiorSound.fields.find(field => field.id === 'sound-cruising')
      expect(cruising?.linkSone).toBe(true)
    })
    wrapper.unmount()
    wrapper = mount(App)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenLastCalledWith(expected)
    await formControl(wrapper, 'Panel template').setValue('testedSpecs')
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).toContain(
      '70-mph Cruising: 67 dBA/23 <a href="https://www.caranddriver.com/features/a69838905/measuring-vehicle-interior-noise-sones/" target="_self">sone</a><br>\n<em><strong>C/D</strong></em><strong> FUEL ECONOMY</strong>',
    )
    await formControl(wrapper, 'Panel template').setValue('longTerm')
    await formControl(wrapper, 'Link sone to C/D explanation').setValue(false)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).toContain('70-mph Cruising: 67 dBA/23 sone</p>')
    await formControl(wrapper, '70-mph Cruising dBA').setValue('<script>sone</script>')
    await formControl(wrapper, 'Link sone to C/D explanation').setValue(true)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).not.toContain('<script>')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
