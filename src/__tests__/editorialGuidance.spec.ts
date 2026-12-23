import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from '../App.vue'
import { panelDraftStorageKey } from '../panelDraft'
import { formControl } from './formControl'
import { createStorage } from './storage'

describe('editorial guidance', () => {
  const mountEditor = () => mount(App, { attachTo: document.body })
  let editor: ReturnType<typeof mountEditor>
  const control = (caption: string) => formControl(editor, caption)
  const help = (caption: string) => editor.get(`button[aria-label="C/D guidance for ${caption}"]`)
  const note = (caption: string) => editor.get(`#${help(caption).attributes('popovertarget')}`).text()

  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
    editor = mountEditor()
  })

  afterEach(() => {
    editor.unmount()
    vi.unstubAllGlobals()
  })

  it('links each help button to its own note across vehicles and powertrains', async () => {
    await editor.get('.variants-header .add-button').trigger('click')
    for (const variant of editor.findAll('.variant-entry')) {
      await formControl(variant, 'System type').setValue('electric')
    }
    await editor.get('button.add-vehicle-button').trigger('click')
    expect(editor.findAll('button[aria-label="C/D guidance for Battery capacity"]')).toHaveLength(2)
    const buttons = editor.findAll('button[popovertarget]')
    expect(editor.findAll('button[aria-label="C/D guidance for Width"]')).toHaveLength(2)
    const targets = buttons.map(button => button.attributes('popovertarget'))
    expect(new Set(targets).size).toBe(buttons.length)
    for (const button of buttons) {
      const id = button.attributes('popovertarget')
      expect(button.attributes('type')).toBe('button')
      expect(button.attributes('aria-describedby')).toBe(id)
      expect(button.attributes('aria-label')).toMatch(/^C\/D guidance for .+/)
      expect(button.element.closest('label, summary')).toBeNull()
      expect(editor.get(`#${id}[popover="auto"][role="note"]`).text()).toBeTruthy()
    }
  })

  it('distinguishes estimated and tested results and keeps the latest top-speed style', async () => {
    expect(note('Base price by trim')).toContain('each trim')
    expect(note('100 mph')).toContain('blank')
    expect(note('1/4-Mile')).toContain('estimate')
    expect(note('1-ft rollout')).toContain('omits')
    for (const panel of ['testedSpecs', 'longTerm']) {
      await control('Panel template').setValue(panel)
      expect(note(panel === 'testedSpecs' ? 'Base/As Tested' : 'Base')).toContain('trim named in the heading')
      expect(note('1/4-Mile')).toContain('100 or 130 mph')
      expect(note('1-ft rollout')).toContain('linked')
      expect(note('Top Speed')).toContain('gov ltd or redline ltd')
      expect(note('Top Speed')).toContain('mfr claim')
      expect(note('Interior Sound')).toContain('CPG east-west straight')
    }
  })

  it('uses the active powertrain for charging and highway guidance', async () => {
    await control('Panel template').setValue('testedSpecs')
    for (const type of ['combustion', 'hybrid']) {
      await control('System type').setValue(type)
      expect(note('75-mph Highway Range')).toContain('tank capacity')
      expect(note('75-mph Highway Range')).toContain('10 miles')
    }
    await control('System type').setValue('phev')
    expect(note('Battery capacity')).toContain('nearest whole kWh')
    expect(note('Combined system output')).toContain('manufacturer')
    expect(note('75-mph Highway Driving')).toContain('MPGe/28 mpg')
    expect(note('75-mph Highway Range')).toContain('EV/Hybrid Mode')
    await control('System type').setValue('electric')
    expect(note('75-mph Highway Range')).toContain('nearest whole mile')
    expect(note('75-mph Highway Driving')).toContain('MPGe')
    await control('Number of electric motors').setValue('1')
    expect(note('Electric motor output')).toContain('rpm')
  })

  it('distinguishes mixed systems from an empty second engine', async () => {
    await control('Power (hp)').setValue('200')
    await editor.get('.variants-header .add-button').trigger('click')
    const second = editor.findAll('.variant-entry')[1]!
    await formControl(second, 'System type').setValue('electric')
    expect(note('75-mph Highway Range')).toContain('tank capacity')
    await formControl(second, 'Total power (hp)').setValue('225')
    expect(note('75-mph Highway Driving')).toContain('mpg for gasoline')
    expect(note('75-mph Highway Driving')).toContain('MPGe for electric')
  })

  it('keeps help separate from entered values, saved drafts and editable HTML', async () => {
    expect(note('Motor position')).toContain('electric power alone')
    expect(note('Body style and seating')).toContain('2+2')
    expect(note('Cargo Volume')).toContain('rearmost row')
    expect(note('Tire Size, F/R')).toContain('265/35ZR-20 (92Y)')
    expect(note('Width')).toContain('without mirrors')
    await control('Width').setValue('74.8')
    const source = editor.get('textarea[aria-label="Editable specifications HTML"]')
    expect(source.element).toHaveProperty('value', expect.stringContaining('Width: 74.8 in'))
    await source.setValue('<p>Edited specifications</p>')
    await vi.waitFor(() => expect(localStorage.getItem(panelDraftStorageKey)).toContain('Edited specifications'))
    const saved = localStorage.getItem(panelDraftStorageKey)
    expect(saved).not.toContain(note('Width'))
    await help('Width').trigger('click')
    expect(source.element).toHaveProperty('value', '<p>Edited specifications</p>')
    expect(localStorage.getItem(panelDraftStorageKey)).toBe(saved)
  })
})
