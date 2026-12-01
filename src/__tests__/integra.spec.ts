import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { formControl } from './formControl'
import { createStorage } from './storage'
import { loadPanelDraft } from '../panelDraft'
import App from '../App.vue'
import integra from './fixtures/integra-tested.html?raw'

it('copies the complete Tested Specs Integra panel from the form', async () => {
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  vi.stubGlobal('localStorage', createStorage())
  let wrapper = mount(App)
  try {
    const byCaption = (caption: string) => formControl(wrapper, caption)
    await byCaption('Panel template').setValue('testedSpecs')
    for (const [caption, value] of Object.entries({
      Year: '2024', Make: 'Acura', Model: 'Integra Type S',
      'Engine position': 'front', 'Driven wheels': 'front', Passengers: '4', Doors: '4', hatchback: true,
      'Base/As Tested': '$51,995/$53,785',
      Options: 'carbon fiber spoiler, $950; Platinum White Pearl paint, $600; premium carpet floor-mat set, $240',
      turbocharged: true, Intercooled: true, 'Number of valves': '16', 'Cylinder layout': 'inline',
      'Number of cylinders': '4', 'Block material': 'aluminum', 'Head material': 'aluminum',
      'Multiple cylinder heads': false, 'Fuel injection': 'direct',
      'Displacement (in³)': '122', 'Displacement (cm³)': '1996',
      'Power (hp)': '320', 'Power at (rpm)': '6500', 'Torque (lb-ft)': '310', 'Torque at (rpm)': '2600',
      Transmission: '6-speed manual', 'Suspension, F/R': 'struts/multilink',
      'Brakes, F/R': '13.8-in vented disc/12.0-in disc', Tires: 'Michelin Pilot Sport 4S',
      'Tire Size, F/R': '265/30ZR-19 (93Y) DT1', Wheelbase: '107.7', Length: '186.0', Width: '74.8',
      Height: '55.4', 'Passenger Volume': '54/43', 'Cargo Volume': '24', 'Curb Weight': '3212',
      '60 mph': '5.1', '100 mph': '12.3', '1/4-Mile': '13.7 @ 105 mph', '130 mph': '22.8',
      '1-ft rollout': '0.3', 'Rolling Start, 5–60 mph': '6.0', 'Top Gear, 30–50 mph': '10.7',
      'Top Gear, 50–70 mph': '6.9', 'Top Speed': '167', 'Manufacturer claim': true,
      'Braking, 70–0 mph': '153', 'Braking, 100–0 mph': '305', 'Roadholding, 300-ft Skidpad': '1.02',
      Observed: '23', '75-mph Highway Driving': '31', '75-mph Highway Range': '380',
      'Combined/City/Highway': '24/21/28', 'Blank line between C/D and EPA fuel economy': true,
    })) {
      await byCaption(caption).setValue(value)
    }
    expect(byCaption('75-mph Highway Driving').element.closest('label')?.textContent).toContain('· mpg')
    expect(byCaption('Observed').element.closest('label')?.textContent).toContain('· mpg')
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenCalledWith(integra.trimEnd())
    const addEngine = () => wrapper.get('.variants-header button').trigger('click')
    const copyAndCheckAcura = async () => {
      expect(byCaption('Block material').element).toHaveProperty('value', 'aluminum')
      expect(byCaption('Head material').element).toHaveProperty('value', 'aluminum')
      expect(byCaption('Power at (rpm)').element).toHaveProperty('value', '6500')
      await wrapper.get('button.copy-button').trigger('click')
      expect(writeText).toHaveBeenLastCalledWith(integra.trimEnd())
    }

    await addEngine()
    await addEngine()
    await copyAndCheckAcura()
    await vi.waitFor(() => {
      expect(loadPanelDraft()?.panel.vehicleOne.powertrainVariants).toHaveLength(3)
    })
    wrapper.unmount()
    wrapper = mount(App)
    expect(wrapper.findAll('.variant-entry')).toHaveLength(3)
    await copyAndCheckAcura()

    const second = wrapper.findAll('.variant-entry')[1]!
    const secondPower = second.get('input[placeholder="535"]')
    await secondPower.setValue('   ')
    await copyAndCheckAcura()
    await secondPower.setValue('280')
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText.mock.lastCall?.[0]).toContain(
      '<strong>ENGINES</strong><br>\nturbocharged and intercooled 16-valve inline-4, 320 hp, 310 lb-ft<br>\n280 hp</p>',
    )
    await secondPower.setValue('')
    await copyAndCheckAcura()
    await byCaption('System type').setValue('electric')
    expect(byCaption('75-mph Highway Driving').element.closest('label')?.textContent).toContain('· MPGe')
    expect(byCaption('75-mph Highway Range').element.closest('label')?.textContent).toContain('· mi')
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
