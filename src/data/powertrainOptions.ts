import type { EngineEntry, PowertrainVariant } from '../types/vehicle'

const hasText = (value: string) => value.trim().length > 0

const hasEngineSpecs = (engine: EngineEntry) => {
  // Head count and intercooling modify other specs; their checkbox state alone prints nothing.
  return Object.values(engine).some((value: EngineEntry[keyof EngineEntry]) => {
    if (typeof value === 'string') return hasText(value)
    return Array.isArray(value) && value.some(hasText)
  })
}

const hasSpecs = (variant: PowertrainVariant) => {
  if (variant.type !== 'electric' && hasEngineSpecs(variant.engine)) return true
  if (variant.type === 'combustion') return false

  const motors = variant.motors.slice(0, variant.motorCount)
  if (motors.some(motor => hasText(motor.power) || hasText(motor.torque)
    || (variant.type === 'electric' && hasText(motor.type)))) return true

  if ([variant.combinedPower, variant.combinedTorque, variant.batteryChemistry].some(hasText)) return true
  if (variant.type === 'electric' && hasText(variant.batteryCooling)) return true
  return (variant.type === 'electric' || variant.plugInHybrid)
    && [variant.batteryCapacity, variant.peakChargeAC, variant.peakChargeDC].some(hasText)
}

export const activePowertrainOptions = (options: PowertrainVariant[]) => {
  const populated = options.filter(hasSpecs)
  // A vehicle with no specs yet still uses its first system type for form and output defaults.
  return populated.length ? populated : options.slice(0, 1)
}
