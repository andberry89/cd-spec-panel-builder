import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import App from '../App.vue'
import { formControl } from './formControl'
import { createStorage } from './storage'
import reference from './fixtures/corvette-tested.html?raw'

it('copies the complete Corvette Tested Specs panel from the form', async () => {
  vi.stubGlobal('localStorage', createStorage())
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const wrapper = mount(App)
  try {
    const control = (caption: string) => formControl(wrapper, caption)
    for (const [caption, value] of Object.entries({
      'Panel template': 'testedSpecs', Year: '2027', Make: 'Chevrolet', Model: 'Corvette Stingray',
      'Engine position': 'mid', 'Driven wheels': 'rear', Passengers: '2', Doors: '2', targa: true,
      'Base/As Tested': '$73,795/$101,095',
      Options: '3LT package (14-speaker Bose premium audio system, heated and ventilated GT2 performance seats with premium leather upholstery, Performance Data Recorder, rear-cross-traffic alert with blind-zone detection, head-up display, leather-wrapped instrument and door panels, microfiber upper interior trim), $11,750; Z51 Performance package (5.56:1 rear-axle ratio, summer tires, electronically controlled limited-slip differential, sport-tuned suspension, upgraded braking system, heavy-duty cooling system), $5395; quad center-exit exhaust system, $1995; Coupe Engine Appearance package, $1895; Z51 performance suspension with Magnetic Ride Control and Performance Traction Management), $1895; 10-spoke Gloss Black-painted forged-aluminum wheels, $1095; Bright-Red-painted brake calipers, $795; Stealth Interior Trim package, $695; Competition Sport seats, $595; engine cover in Edge Red, $595; Torch Red seat belts, $595',
      Valvetrain: 'pushrod', 'Number of valves': '16', 'Cylinder layout': 'V', 'Number of cylinders': '8',
      'Block material': 'aluminum', 'Head material': 'aluminum', 'Fuel injection': 'port and direct',
      'Displacement (in³)': '409', 'Displacement (cm³)': '6698', 'Power (hp)': '535', 'Power at (rpm)': '6100',
      'Torque (lb-ft)': '520', 'Torque at (rpm)': '4600', Transmission: '8-speed dual-clutch automatic',
      'Suspension, F/R': 'control arms/control arms', 'Brakes, F/R': '13.6-in vented disc/13.8-in vented disc',
      Tires: 'Michelin Pilot Sport S5', 'Tire Size, F/R': '245/35ZR-19 (93Y) TPC Spec 4015 / 305/30ZR-20 (105Y) TPC Spec 4016',
      Wheelbase: '107.0', Length: '182.3', Width: '76.1', Height: '48.6', 'Passenger Volume': '51',
      'Cargo Volume': '13', 'Curb Weight': '3702', '60 mph': '2.7', '100 mph': '6.9',
      '1/4-Mile': '11.0 @ 124 mph', '130 mph': '12.4', '150 mph': '18.6', '1-ft rollout': '0.2',
      'Rolling Start, 5–60 mph': '3.3', 'Top Gear, 30–50 mph': '1.9', 'Top Gear, 50–70 mph': '2.5',
      'Top Speed': '183', 'Braking, 70–0 mph': '149', 'Braking, 100–0 mph': '297',
      'Roadholding, 300-ft Skidpad': '1.02', 'Idle dBA': '53', 'Idle sone': '7', 'Full Throttle dBA': '96',
      '70-mph Cruising dBA': '73', '70-mph Cruising sone': '30', Observed: '14', 'Combined/City/Highway': '18/15/25',
    })) await control(caption).setValue(value)
    await wrapper.get('input[name="qualifier-vehicle-one-top-speed"][value="C/D est"]').setValue(true)
    await wrapper.get('button.copy-button').trigger('click')
    expect(writeText).toHaveBeenLastCalledWith(reference.trimEnd())
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'clipboard')
  }
})
