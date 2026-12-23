import { createEmptyFields } from './data/fieldCatalog'
import { isPhevOnly, restoreHighwayModes } from './data/fuelEconomy'
import { activePowertrainOptions } from './data/powertrainOptions'
import type { Panel } from './types/panel'
import type { SectionKey } from './types/vehicle'

export const panelDraftStorageKey = 'cd-spec-panel-builder:draft:v1'

export interface LoadedPanelDraft {
  panel: Panel
  htmlOverride?: string
}

const sectionKeys: SectionKey[] = [
  'price',
  'powertrain',
  'transmission',
  'chassis',
  'dimensions',
  'testing',
  'interiorSound',
  'fuelEconomy',
  'warranty',
]

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isString = (value: unknown): value is string => typeof value === 'string'

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString)

const isField = (value: unknown) =>
  isRecord(value) && isString(value.id) && isString(value.label) && isString(value.value) &&
  (value.linkSone === undefined || typeof value.linkSone === 'boolean') &&
  (value.phevModes === undefined || (isRecord(value.phevModes) &&
    isString(value.phevModes.ev) && isString(value.phevModes.hybrid))) &&
  (value.soundStructured === undefined || typeof value.soundStructured === 'boolean') &&
  (value.soundSone === undefined || isString(value.soundSone))

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean'

const isEngine = (value: unknown) =>
  isRecord(value) &&
  Array.isArray(value.forcedInduction) &&
  isBoolean(value.intercooled) &&
  isString(value.valvetrain) &&
  isString(value.valves) &&
  isStringArray(value.descriptors) &&
  isString(value.layout) &&
  isString(value.cylinders) &&
  isString(value.blockMaterial) &&
  isString(value.headMaterial) &&
  isBoolean(value.pluralHeads) &&
  isString(value.fuelInjection) &&
  isString(value.displacementIn3) &&
  isString(value.displacementCm3) &&
  isString(value.displacementLiters) &&
  isString(value.power) &&
  isString(value.powerRpm) &&
  isString(value.torque) &&
  isString(value.torqueRpm)

const isPowertrainVariant = (value: unknown) =>
  isRecord(value) &&
  isString(value.id) &&
  ['combustion', 'hybrid', 'electric'].includes(String(value.type)) &&
  isBoolean(value.plugInHybrid) &&
  isEngine(value.engine) &&
  Array.isArray(value.motors) &&
  value.motors.length === 2 &&
  value.motors.every((motor) =>
    isRecord(motor) && isString(motor.type) && isString(motor.power) && isString(motor.torque) &&
    (motor.powerRpm === undefined || isString(motor.powerRpm)) &&
    (motor.torqueRpm === undefined || isString(motor.torqueRpm)) &&
    (motor.count === undefined || motor.count === 1 || motor.count === 2),
  ) &&
  (value.motorCount === 1 || value.motorCount === 2) &&
  isString(value.motorCurrent) &&
  isString(value.combinedPower) &&
  isString(value.combinedTorque) &&
  isString(value.batteryChemistry) &&
  isString(value.batteryCooling) &&
  isString(value.batteryCapacity) &&
  isString(value.peakChargeAC) &&
  isString(value.peakChargeDC)

const isTrim = (value: unknown) =>
  isRecord(value) &&
  isString(value.id) &&
  isString(value.name) &&
  isRecord(value.basePrice) &&
  isString(value.basePrice.amount) &&
  isBoolean(value.basePrice.estimated) &&
  Array.isArray(value.fields) &&
  value.fields.every(isField)

const isVehicle = (value: unknown) => {
  if (!isRecord(value)) return false

  const { identity, sections } = value
  if (!isRecord(identity) || !isRecord(identity.vehicleType)) return false
  const vehicleType = identity.vehicleType
  if (
    !isString(value.id) ||
    !isString(identity.year) ||
    !isString(identity.make) ||
    !isString(identity.model) ||
    !isBoolean(identity.includeTrimInHeading) ||
    !isString(vehicleType.enginePosition) ||
    !isStringArray(vehicleType.motorPositions) ||
    !isString(vehicleType.driveLayout) ||
    !isString(vehicleType.passengers) ||
    !isString(vehicleType.doors) ||
    !isStringArray(vehicleType.bodyStyles) ||
    !Array.isArray(value.powertrainVariants) ||
    !value.powertrainVariants.every(isPowertrainVariant) ||
    !Array.isArray(value.trims) ||
    !value.trims.every(isTrim) ||
    !isRecord(sections)
  ) {
    return false
  }

  return sectionKeys.every((key) => {
    const section = sections[key]
    if (key === 'warranty' && section === undefined) return true
    return (
      isRecord(section) &&
      isBoolean(section.enabled) &&
      Array.isArray(section.fields) &&
      section.fields.every(isField)
    )
  })
}

const isPanel = (value: unknown): value is Panel =>
  isRecord(value) &&
  ['firstDrive', 'testedSpecs', 'longTerm'].includes(String(value.panelType)) &&
  isVehicle(value.vehicleOne) &&
  (value.vehicleTwo === undefined || isVehicle(value.vehicleTwo)) &&
  isBoolean(value.testingExplainedEnabled)

const getStorage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export const loadPanelDraft = (): LoadedPanelDraft | null => {
  try {
    const serialized = getStorage()?.getItem(panelDraftStorageKey)
    if (!serialized) return null
    const draft: unknown = JSON.parse(serialized)
    if (
      !isRecord(draft) ||
      draft.version !== 1 ||
      !isPanel(draft.panel) ||
      (draft.htmlOverride !== undefined && !isString(draft.htmlOverride))
    ) return null
    const panel = draft.panel
    for (const vehicle of [panel.vehicleOne, panel.vehicleTwo].filter((item) => item !== undefined)) {
      const phevOnly = isPhevOnly(activePowertrainOptions(vehicle.powertrainVariants))
      for (const field of vehicle.sections.fuelEconomy.fields) restoreHighwayModes(field, phevOnly)
      const topSpeed = vehicle.sections.testing.fields.find((field) => field.id === 'top-speed')
      if (topSpeed?.qualifier === "mfr's claim") topSpeed.qualifier = 'mfr claim'
      for (const field of vehicle.sections.interiorSound.fields) {
        if (field.soundStructured !== undefined) continue
        const isFullThrottle = field.id === 'sound-full-throttle'
        const pattern = isFullThrottle
          ? /^(\d+(?:\.\d+)?)\s*(?:dBA)?$/i
          : /^(\d+(?:\.\d+)?)\s*(?:dBA)?(?:\s*\/\s*(\d+(?:\.\d+)?)\s*(?:sone)?)?$/i
        const match = field.value.trim().match(pattern)
        if (!field.value.trim() || match) {
          field.value = match?.[1] ?? ''
          if (match?.[2]) field.soundSone = match[2]
          field.soundStructured = true
        }
      }
      const dimensions = vehicle.sections.dimensions.fields
      if (!dimensions.some((field) => field.id === 'front-trunk-volume')) {
        const frontTrunk = createEmptyFields('dimensions').find((field) => field.id === 'front-trunk-volume')
        const curbWeightIndex = dimensions.findIndex((field) => field.id === 'curb-weight')
        if (frontTrunk) dimensions.splice(curbWeightIndex < 0 ? dimensions.length : curbWeightIndex, 0, frontTrunk)
      }
      vehicle.sections.warranty ??= { enabled: true, fields: createEmptyFields('warranty') }
    }
    return {
      panel,
      ...(draft.htmlOverride === undefined ? {} : { htmlOverride: draft.htmlOverride }),
    }
  } catch {
    return null
  }
}

export const savePanelDraft = (panel: Panel, htmlOverride?: string): boolean => {
  try {
    const storage = getStorage()
    if (!storage) return false
    storage.setItem(panelDraftStorageKey, JSON.stringify({
      version: 1,
      panel,
      ...(htmlOverride === undefined ? {} : { htmlOverride }),
    }))
    return true
  } catch {
    return false
  }
}
