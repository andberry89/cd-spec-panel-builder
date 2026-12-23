import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.vue'
import { panelDraftStorageKey } from '../panelDraft'
import { formControl } from './formControl'
import { createStorage } from './storage'

// Single-motor EV section from Digital specs template 1.8.26 with illustrative readings.
const heading = '<p><strong>Specifications</strong></p>'
const powertrain = (lines: string) => `${heading}
<p><strong>POWERTRAIN</strong><br>
${lines}</p>`

describe('Single-motor EV output', () => {
  const mountEditor = () => mount(App)
  let editor: ReturnType<typeof mountEditor>
  const control = (caption: string) => formControl(editor, caption)
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  const copy = async () => {
    writeText.mockClear()
    await editor.get('.copy-button').trigger('click')
    return writeText.mock.lastCall?.[0]
  }

  beforeEach(async () => {
    vi.useFakeTimers()
    vi.stubGlobal('localStorage', createStorage())
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    editor = mountEditor()
    await control('Panel template').setValue('testedSpecs')
    await editor.get('.testing-link-toggle input').setValue(false)
    await control('System type').setValue('electric')
    await control('Number of electric motors').setValue('1')
    await control('Motor type').setValue('permanent-magnet synchronous AC')
    await control('Power (hp)').setValue('300')
    await control('Torque (lb-ft)').setValue('350')
  })

  afterEach(() => {
    editor.unmount()
    Reflect.deleteProperty(navigator, 'clipboard')
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('copies the full powertrain in template order for all three panel types', async () => {
    await control('Power at (rpm)').setValue('6000')
    await control('Torque at (rpm)').setValue('1500')
    await control('Battery cooling').setValue('liquid')
    await control('Battery chemistry').setValue('lithium-ion')
    await control('Battery capacity (kWh)').setValue('75')
    await control('Peak charge rate, AC (kW)').setValue('11.0')
    await control('Peak charge rate, DC (kW)').setValue('200')
    await control('Transmission').setValue('direct-drive')
    for (const panel of ['testedSpecs', 'firstDrive', 'longTerm']) {
      await control('Panel template').setValue(panel)
      expect(await copy()).toBe(powertrain(`Motor: permanent-magnet synchronous AC<br>
Power: 300 hp @ 6000 rpm<br>
Torque: 350 lb-ft @ 1500 rpm<br>
Battery Pack: liquid-cooled lithium-ion, 75 kWh<br>
Peak Charge Rate, AC/DC: 11.0/200 kW<br>
Transmission: direct-drive`))
    }
  })

  it('moves only the figure with a known rpm and returns cleared readings to the Motor line', async () => {
    const inline = powertrain('Motor: permanent-magnet synchronous AC, 300 hp, 350 lb-ft')
    expect(await copy()).toBe(inline)
    await control('Power at (rpm)').setValue(' 6000 RPM ')
    expect(await copy()).toBe(powertrain(`Motor: permanent-magnet synchronous AC, 350 lb-ft<br>
Power: 300 hp @ 6000 rpm`))
    await control('Power at (rpm)').setValue(' ')
    await control('Torque at (rpm)').setValue('0')
    expect(await copy()).toBe(powertrain(`Motor: permanent-magnet synchronous AC, 300 hp<br>
Torque: 350 lb-ft @ 0 rpm`))
    await control('Torque at (rpm)').setValue('')
    expect(await copy()).toBe(inline)
  })

  it('escapes rpm text and omits orphaned readings and empty lines', async () => {
    await control('Motor type').setValue('')
    await control('Power at (rpm)').setValue('<6000')
    await control('Torque at (rpm)').setValue('1500')
    await control('Torque (lb-ft)').setValue('')
    expect(await copy()).toBe(powertrain('Power: 300 hp @ &lt;6000 rpm'))
    await control('Power (hp)').setValue('')
    expect(await copy()).toBe(heading)
  })

  it('ignores hidden rpm and motor group settings when switching systems', async () => {
    await control('Power at (rpm)').setValue('6000')
    await control('Number of electric motors').setValue('2')
    await control('Motors in this group').setValue('2')
    expect(editor.get('.motor-grid').text()).not.toContain('at (rpm)')
    expect(await copy()).toBe(powertrain('Front Motors: 2 permanent-magnet synchronous AC, 300 hp each, 350 lb-ft each'))
    await control('Number of electric motors').setValue('1')
    for (const type of ['hybrid', 'phev']) {
      await control('System type').setValue(type)
      expect(editor.get('.motor-grid').text()).not.toContain('at (rpm)')
      expect(await copy()).toBe(powertrain('AC motor, 300 hp, 350 lb-ft'))
    }
    await control('System type').setValue('electric')
    expect(await copy()).toBe(powertrain(`Motor: permanent-magnet synchronous AC, 350 lb-ft<br>
Power: 300 hp @ 6000 rpm`))
  })

  it('loads drafts without motor rpm fields and restores both new values after editing', async () => {
    vi.advanceTimersByTime(300)
    expect(localStorage.getItem(panelDraftStorageKey)).toContain('350')
    editor.unmount()
    editor = mountEditor()
    expect(await copy()).toBe(powertrain('Motor: permanent-magnet synchronous AC, 300 hp, 350 lb-ft'))
    expect(control('Power at (rpm)').element).toHaveProperty('value', '')
    expect(control('Torque at (rpm)').element).toHaveProperty('value', '')
    await control('Power at (rpm)').setValue('6000')
    await control('Torque at (rpm)').setValue('1500')
    vi.advanceTimersByTime(300)
    editor.unmount()
    editor = mountEditor()
    expect(control('Power at (rpm)').element).toHaveProperty('value', '6000')
    expect(control('Torque at (rpm)').element).toHaveProperty('value', '1500')
    expect(await copy()).toBe(powertrain(`Motor: permanent-magnet synchronous AC<br>
Power: 300 hp @ 6000 rpm<br>
Torque: 350 lb-ft @ 1500 rpm`))
  })
})
