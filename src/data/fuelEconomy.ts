import type { PanelType } from '../types/panel'
import type { PowertrainVariant, SpecField } from '../types/vehicle'

export const isPhev = (option: PowertrainVariant) =>
  option.type === 'hybrid' && option.plugInHybrid

export const isPhevOnly = (options: PowertrainVariant[]) =>
  options.length > 0 && options.every(isPhev)

export const isHighwayField = (id: string) => id === 'highway-driving' || id === 'highway-range'

export const showFuelField = (id: string, panel: PanelType, options: PowertrainVariant[]) => {
  if (id === 'epa-electricity') return options.some(isPhev)
  if (id === 'epa-range') return options.some(option => isPhev(option) || option.type === 'electric')
  if (!isPhevOnly(options)) return true
  if (panel === 'firstDrive') return id.startsWith('epa-')
  return id !== 'average-dc-rate' && id !== 'dc-charge-time'
}

// Old drafts used one text box. Only split readings whose modes are unambiguous.
export const restoreHighwayModes = (field: SpecField, phevOnly: boolean) => {
  if (!isHighwayField(field.id) || field.phevModes) return
  if (!phevOnly || !field.value.trim()) {
    field.phevModes = { ev: '', hybrid: '' }
    return
  }

  const driving = field.id === 'highway-driving'
  const pair = driving
    ? /^(\d+(?:\.\d+)?)\s*(?:MPGe)?\s*\/\s*(\d+(?:\.\d+)?)\s*(?:mpg)?$/i
    : /^(\d+(?:\.\d+)?)\s*(?:mi)?\s*\/\s*(\d+(?:\.\d+)?)\s*(?:mi)?$/i
  const match = field.value.trim().match(pair)
  const single = driving && field.value.trim().match(/^(\d+(?:\.\d+)?)\s*(MPGe|mpg)$/i)
  if (match) {
    field.phevModes = { ev: match[1]!, hybrid: match[2]! }
  } else if (single) {
    const ev = single[2]!.toLowerCase() === 'mpge'
    field.phevModes = { ev: ev ? single[1]! : '', hybrid: ev ? '' : single[1]! }
  } else {
    return
  }
  field.value = ''
}

const rangeMiles = (raw: string, step: number) => {
  const miles = raw.trim().replace(/\s*mi$/i, '')
  return /^\d+(?:\.\d+)?$/.test(miles) ? String(Math.floor(Number(miles) / step) * step) : miles
}

export const formatPhevHighway = (field: SpecField): SpecField => {
  if (!field.phevModes) return field
  const driving = field.id === 'highway-driving'
  const { ev, hybrid } = field.phevModes
  const electricValue = driving ? ev.trim().replace(/\s*MPGe$/i, '') : rangeMiles(ev, 1)
  const hybridValue = driving ? hybrid.trim().replace(/\s*mpg$/i, '') : rangeMiles(hybrid, 10)
  const mode = electricValue && hybridValue ? 'EV/Hybrid' : electricValue ? 'EV' : 'Hybrid'
  const value = [
    electricValue && (driving ? `${electricValue} MPGe` : electricValue),
    hybridValue && (driving ? `${hybridValue} mpg` : hybridValue),
  ].filter(Boolean).join('/')
  return { ...field, label: `${field.label}, ${mode} Mode`, value, unit: driving ? undefined : 'mi' }
}
