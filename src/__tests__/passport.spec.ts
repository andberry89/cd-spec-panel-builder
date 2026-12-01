import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import passport from './fixtures/passport-long-term.html?raw'

it('copies the complete Long-Term Passport panel from the form', async () => {
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const wrapper = mount(App)
  try {
    // Match the label caption without including the options in a select or the unit hint.
    const byCaption = (caption: string) => {
      const label = wrapper.findAll('label').find(({ element }) => {
        const text = element.querySelector('span')?.firstChild?.textContent
        return text?.trim() === caption || [...element.childNodes].some(node =>
          node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === caption,
        )
      })
      if (!label) throw new Error(`Missing form label: ${caption}`)
      return label.get('input, select')
    }
    await byCaption('Panel template').setValue('longTerm')
    for (const [caption, value] of Object.entries({
      Year: '2026', Make: 'Honda', Model: 'Passport TrailSport Elite',
      'Engine position': 'front', 'Driven wheels': 'all', Passengers: '5', Doors: '4', wagon: true,
      Base: '$53,900/$54,355', Options: 'Sunset Orange paint, $455',
      Valvetrain: 'DOHC', 'Number of valves': '24', 'Cylinder layout': 'V', 'Number of cylinders': '6',
      'Block material': 'aluminum', 'Head material': 'aluminum', 'Fuel injection': 'direct',
      'Displacement (in³)': '212', 'Displacement (cm³)': '3471',
      'Power (hp)': '285', 'Power at (rpm)': '6100', 'Torque (lb-ft)': '262', 'Torque at (rpm)': '5000',
      Transmission: '10-speed automatic', 'Suspension, F/R': 'struts/multilink',
      'Brakes, F/R': '13.8-in vented disc/13.0-in disc', Tires: 'General Grabber A/T Sport',
      'Tire Size, F/R': '275/60R-18 113T M+S', Wheelbase: '113.6', Length: '191.5', Width: '79.4',
      Height: '73.1', 'Passenger Volume': '58/58', 'Cargo Volume': '83/44', 'Curb Weight': '4702',
      '60 mph': '7.1', '1/4-Mile': '15.6 @ 90 mph', '100 mph': '19.9', '1-ft rollout': '0.4',
      'Rolling Start, 5–60 mph': '7.4', 'Top Gear, 30–50 mph': '4.1', 'Top Gear, 50–70 mph': '5.5',
      'Top Speed': '110', 'Braking, 70–0 mph': '177', 'Roadholding, 300-ft Skidpad': '0.84',
      Idle: '41 dBA/3 sone', 'Full Throttle': '78 dBA', '70-mph Cruising': '67 dBA/22 sone',
      Observed: '19 mpg', 'Combined/City/Highway': '20/18/23',
      'Bumper to bumper': '3 years/36,000 miles', Powertrain: '5 years/60,000 miles',
      'Corrosion protection': '5 years/unlimited miles', 'Roadside assistance': '3 years/36,000 miles',
      'Scheduled maintenance': '1 years/12,000 miles',
    })) {
      await byCaption(caption).setValue(value)
    }
    await wrapper.get('input[name="qualifier-top-speed"][value="gov ltd"]').setValue(true)
    await wrapper.get('button.copy-button').trigger('click')
    // The published Passport omits the usual comma between engine layout and block material.
    const expected = passport.trimEnd().replace('V-6 aluminum block', 'V-6, aluminum block')
    expect(writeText).toHaveBeenCalledWith(expected)
  } finally {
    wrapper.unmount()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
