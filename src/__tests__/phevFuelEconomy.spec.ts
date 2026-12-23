import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.vue'
import { panelDraftStorageKey } from '../panelDraft'
import type { Panel } from '../types/panel'
import { formControl } from './formControl'
import { createStorage } from './storage'

// Dual-fuel sections from Digital specs template 1.8.26 with illustrative readings.
const heading = '<p><strong>Specifications</strong></p>'
const tested = `<p><em><strong>C/D</strong></em><strong> FUEL ECONOMY</strong><br>
Observed: 42 MPGe<br>
75-mph Highway Driving, EV/Hybrid Mode: 85 MPGe/32 mpg<br>
75-mph Highway Range, EV/Hybrid Mode: 35/390 mi</p>`
const epa = `<p><strong>EPA FUEL ECONOMY</strong><br>
Combined/City/Highway: 40/39/41 mpg<br>
Combined Gasoline + Electricity: 95 MPGe<br>
EV Range: 35 mi</p>`

describe('PHEV fuel economy', () => {
  let editor: ReturnType<typeof mountEditor>
  const mountEditor = () => mount(App)
  const writeText = vi.fn<(html: string) => Promise<void>>().mockResolvedValue(undefined)
  const control = (caption: string) => formControl(editor, caption)
  const mode = (line: 'Driving' | 'Range', name: 'EV' | 'Hybrid') =>
    editor.get(`input[aria-label="75-mph Highway ${line}, ${name} Mode"]`)
  const source = () => (editor.get('textarea[aria-label="Editable specifications HTML"]').element as HTMLTextAreaElement).value

  beforeEach(async () => {
    vi.stubGlobal('localStorage', createStorage())
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    editor = mountEditor()
    await control('Panel template').setValue('testedSpecs')
    await control('System type').setValue('phev')
    await editor.get('.testing-link-toggle input').setValue(false)
  })

  afterEach(() => {
    editor.unmount()
    writeText.mockClear()
    Reflect.deleteProperty(navigator, 'clipboard')
    vi.unstubAllGlobals()
  })

  it('copies the template lines and preserves measured values when switching templates', async () => {
    await control('Observed').setValue('42')
    await mode('Driving', 'EV').setValue('85')
    await mode('Driving', 'Hybrid').setValue('32')
    await mode('Range', 'EV').setValue('35.9')
    await mode('Range', 'Hybrid').setValue('399')
    await control('Combined/City/Highway').setValue('40/39/41')
    await control('Combined Gasoline + Electricity').setValue('95')
    await control('EV Range').setValue('35')
    for (const panel of ['testedSpecs', 'firstDrive', 'longTerm']) {
      await control('Panel template').setValue(panel)
      await editor.get('.copy-button').trigger('click')
      const expected = panel === 'firstDrive' ? [heading, epa] : [heading, tested, epa]
      expect(writeText).toHaveBeenLastCalledWith(expected.join('\n'))
    }
    expect(mode('Range', 'EV').element).toHaveProperty('value', '35.9')
    expect(mode('Range', 'Hybrid').element).toHaveProperty('value', '399')
  })

  it('labels individual modes, escapes values and omits cleared lines', async () => {
    await mode('Driving', 'Hybrid').setValue('32 mpg')
    await mode('Range', 'EV').setValue('0 mi')
    expect(source()).toContain('75-mph Highway Driving, Hybrid Mode: 32 mpg<br>')
    expect(source()).toContain('75-mph Highway Range, EV Mode: 0 mi</p>')
    await mode('Driving', 'Hybrid').setValue('')
    await mode('Range', 'EV').setValue('')
    expect(source()).toBe(heading)
    await mode('Range', 'Hybrid').setValue('399 mi')
    await mode('Driving', 'EV').setValue('<85 MPGe')
    expect(source()).toContain('75-mph Highway Driving, EV Mode: &lt;85 MPGe<br>')
    expect(source()).toContain('75-mph Highway Range, Hybrid Mode: 390 mi</p>')
  })

  it('restores both vehicles and keeps ordinary highway inputs independent of PHEV inputs', async () => {
    await mode('Driving', 'EV').setValue('82')
    await control('Combined Gasoline + Electricity').setValue('95')
    await control('System type').setValue('hybrid')
    await control('75-mph Highway Driving').setValue('28')
    expect(source()).toContain('75-mph Highway Driving: 28 mpg')
    expect(source()).not.toContain('MPGe')
    await control('System type').setValue('phev')
    expect(source()).not.toContain('28 mpg')
    await editor.get('.add-vehicle-button').trigger('click')
    const second = editor.get('form[aria-label="Vehicle 2 details"]')
    await formControl(second, 'System type').setValue('phev')
    await second.get('input[aria-label="75-mph Highway Range, Hybrid Mode"]').setValue('427')
    await vi.waitFor(() => expect(localStorage.getItem(panelDraftStorageKey)).toContain('427'))
    editor.unmount()
    editor = mountEditor()
    expect(source()).toContain('Driving, EV Mode: 82 MPGe')
    expect(source()).toContain('Range, Hybrid Mode: 420 mi')
    expect(source()).toContain('Combined Gasoline + Electricity: 95 MPGe')
    await control('System type').setValue('hybrid')
    expect(source()).toContain('Driving: 28 mpg')
    expect(source()).not.toContain('95 MPGe')
  })

  it('splits old paired readings and leaves ambiguous text and edited HTML intact', async () => {
    await vi.waitFor(() => expect(localStorage.getItem(panelDraftStorageKey)).toBeTruthy())
    editor.unmount()
    const draft: { panel: Panel; htmlOverride?: string } = JSON.parse(localStorage.getItem(panelDraftStorageKey)!)
    const fields = draft.panel.vehicleOne.sections.fuelEconomy.fields
    const driving = fields.find(field => field.id === 'highway-driving')!
    const range = fields.find(field => field.id === 'highway-range')!
    delete driving.phevModes
    delete range.phevModes
    driving.value = '85 MPGe / 32 mpg'
    range.value = '35/390 mi'
    localStorage.setItem(panelDraftStorageKey, JSON.stringify(draft))
    editor = mountEditor()
    expect(source()).toContain('Driving, EV/Hybrid Mode: 85 MPGe/32 mpg')
    expect(source()).toContain('Range, EV/Hybrid Mode: 35/390 mi')
    editor.unmount()
    range.value = '35 mi (estimated)'
    draft.htmlOverride = '<p>Manual copy</p>'
    localStorage.setItem(panelDraftStorageKey, JSON.stringify(draft))
    editor = mountEditor()
    expect(control('75-mph Highway Range').element).toHaveProperty('value', range.value)
    expect(editor.text()).toContain('Saved value kept as text')
    await control('75-mph Highway Range').setValue('')
    expect(mode('Range', 'Hybrid').element).toHaveProperty('value', '')
    expect(source()).toBe(draft.htmlOverride)
  })
})
