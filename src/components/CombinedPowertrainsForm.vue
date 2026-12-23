<script setup lang="ts">
import EngineForm from './EngineForm.vue'
import EditorialHelp from './EditorialHelp.vue'
import { guidance } from '../data/editorialGuidance'
import type { ElectricMotor, EngineEntry, PowertrainVariant } from '../types/vehicle'

const props = defineProps<{ modelValue: PowertrainVariant[]; singleEngineId?: string }>()
const emit = defineEmits<{ 'update:modelValue': [variants: PowertrainVariant[]] }>()

const updateVariant = (id: string, changes: Partial<PowertrainVariant>) => {
  emit('update:modelValue', props.modelValue.map((variant) =>
    variant.id === id ? { ...variant, ...changes } : variant,
  ))
}

const updateEngine = (variant: PowertrainVariant, engine: EngineEntry) => updateVariant(variant.id, { engine })

const updateMotor = <K extends keyof ElectricMotor>(variant: PowertrainVariant, index: number, key: K, value: ElectricMotor[K]) => {
  const motors = [...variant.motors] as [ElectricMotor, ElectricMotor]
  const motor = motors[index]
  if (!motor) return
  motors[index] = { ...motor, [key]: value }
  updateVariant(variant.id, { motors })
}

const createVariant = (): PowertrainVariant => ({
  id: crypto.randomUUID(),
  type: 'combustion',
  plugInHybrid: false,
  engine: {
    forcedInduction: [],
    intercooled: false,
    valvetrain: '',
    valves: '',
    descriptors: [],
    layout: '',
    cylinders: '',
    blockMaterial: '',
    headMaterial: '',
    pluralHeads: true,
    fuelInjection: '',
    displacementIn3: '',
    displacementCm3: '',
    displacementLiters: '',
    power: '',
    powerRpm: '',
    torque: '',
    torqueRpm: '',
  },
  motors: [
    { type: '', power: '', torque: '' },
    { type: '', power: '', torque: '' },
  ],
  motorCount: 2,
  motorCurrent: 'AC',
  combinedPower: '',
  combinedTorque: '',
  batteryChemistry: '',
  batteryCooling: '',
  batteryCapacity: '',
  peakChargeAC: '',
  peakChargeDC: '',
})

const addVariant = () => emit('update:modelValue', [...props.modelValue, createVariant()])
const removeVariant = (id: string) => emit('update:modelValue', props.modelValue.filter((item) => item.id !== id))
const moveVariant = (index: number, direction: -1 | 1) => {
  const target = index + direction
  if (target < 0 || target >= props.modelValue.length) return
  const variants = [...props.modelValue]
  const current = variants[index]
  const next = variants[target]
  if (!current || !next) return
  variants[index] = next
  variants[target] = current
  emit('update:modelValue', variants)
}

const systemChoice = (variant: PowertrainVariant) =>
  variant.type === 'hybrid' && variant.plugInHybrid ? 'phev' : variant.type

const updateSystemChoice = (variant: PowertrainVariant, choice: string) => {
  if (choice === 'phev') updateVariant(variant.id, { type: 'hybrid', plugInHybrid: true })
  else if (choice === 'hybrid' || choice === 'combustion' || choice === 'electric') {
    updateVariant(variant.id, { type: choice, plugInHybrid: false })
  }
}

const text = (event: Event) => (event.target as HTMLInputElement).value
</script>

<template>
  <section class="variants-form" aria-label="Engine and powertrain options">
    <div class="variants-header">
      <button type="button" class="add-button" @click="addVariant">Add engine / powertrain</button>
      <EditorialHelp label="Engine order" :note="guidance.engines" />
    </div>

    <details v-for="(variant, index) in modelValue" :key="variant.id" class="variant-entry" :open="index === 0">
      <summary>{{ variant.type === 'combustion' ? `Engine ${index + 1}` : `Powertrain ${index + 1}` }}</summary>
      <div class="variant-content">
      <label>
        System type
        <select :value="systemChoice(variant)" @change="updateSystemChoice(variant, text($event))">
          <option value="combustion">ICE (combustion engine)</option>
          <option value="hybrid">Hybrid</option>
          <option value="phev">PHEV (plug-in hybrid)</option>
          <option value="electric">EV</option>
        </select>
      </label>

      <EngineForm v-if="variant.type !== 'electric'"
        :model-value="variant.engine"
        :format="variant.id === singleEngineId ? 'classic' : 'powertrain'"
        @update:model-value="updateEngine(variant, $event)"
      />

      <template v-if="variant.type !== 'combustion'">
        <div class="variant-grid">
          <label>
            Number of electric motors
            <select :value="variant.motorCount" @change="updateVariant(variant.id, { motorCount: Number(text($event)) as 1 | 2 })">
              <option :value="1">1</option>
              <option :value="2">2</option>
            </select>
          </label>
          <label>
            Motor current
            <select :value="variant.motorCurrent" @change="updateVariant(variant.id, { motorCurrent: text($event) as 'AC' | 'DC' })">
              <option value="AC">AC</option>
              <option value="DC">DC</option>
            </select>
          </label>
        </div>

        <div class="motor-grid">
          <fieldset v-for="motorIndex in variant.motorCount" :key="motorIndex" class="motor-entry">
            <legend>
              {{ variant.motorCount === 1 ? 'Electric motor' : `Motor ${motorIndex}` }}
              <EditorialHelp v-if="variant.type === 'electric' && variant.motorCount === 1"
                label="Electric motor output" :note="guidance.motorRpm" />
            </legend>
            <div class="variant-grid">
              <label v-if="variant.type === 'electric' && variant.motorCount === 2">
                Motors in this group
                <select :value="variant.motors[motorIndex - 1]?.count ?? 1" @change="updateMotor(variant, motorIndex - 1, 'count', Number(text($event)) as 1 | 2)">
                  <option :value="1">1</option>
                  <option :value="2">2</option>
                </select>
              </label>
              <label v-if="variant.type === 'electric'" :class="{ 'single-motor-type': variant.motorCount === 1 }">
                Motor type
                <select :value="variant.motors[motorIndex - 1]?.type" @change="updateMotor(variant, motorIndex - 1, 'type', text($event) as ElectricMotor['type'])">
                  <option value="">Select</option>
                  <option value="permanent-magnet synchronous AC">Permanent-magnet synchronous AC</option>
                  <option value="current-excited synchronous AC">Current-excited synchronous AC</option>
                  <option value="induction AC">Induction AC</option>
                  <option value="DC">DC</option>
                </select>
              </label>
              <label>
                Power (hp)
                <input :value="variant.motors[motorIndex - 1]?.power" inputmode="numeric" @input="updateMotor(variant, motorIndex - 1, 'power', text($event))" />
              </label>
              <label v-if="variant.type === 'electric' && variant.motorCount === 1">
                Power at (rpm)
                <input :value="variant.motors[0].powerRpm ?? ''" inputmode="numeric" placeholder="Optional"
                  @input="updateMotor(variant, 0, 'powerRpm', text($event))" />
              </label>
              <label>
                Torque (lb-ft)
                <input :value="variant.motors[motorIndex - 1]?.torque" inputmode="numeric" @input="updateMotor(variant, motorIndex - 1, 'torque', text($event))" />
              </label>
              <label v-if="variant.type === 'electric' && variant.motorCount === 1">
                Torque at (rpm)
                <input :value="variant.motors[0].torqueRpm ?? ''" inputmode="numeric" placeholder="Optional"
                  @input="updateMotor(variant, 0, 'torqueRpm', text($event))" />
              </label>
            </div>
          </fieldset>
        </div>

        <fieldset class="system-output" aria-label="Combined system output">
          <legend>Combined system output (if provided) <EditorialHelp label="Combined system output" :note="guidance.combined" /></legend>
          <div class="variant-grid">
            <label>
              Total power (hp)
              <input :value="variant.combinedPower" inputmode="numeric" placeholder="232" @input="updateVariant(variant.id, { combinedPower: text($event) })" />
            </label>
            <label>
              Total torque (lb-ft)
              <input :value="variant.combinedTorque" inputmode="numeric" placeholder="271" @input="updateVariant(variant.id, { combinedTorque: text($event) })" />
            </label>
          </div>
        </fieldset>

        <fieldset class="variant-grid battery-group" aria-label="Battery">
          <legend>Battery <EditorialHelp label="Battery capacity" :note="guidance.battery" /></legend>
          <label v-if="variant.type === 'electric'">
            Battery cooling
            <select :value="variant.batteryCooling" @change="updateVariant(variant.id, { batteryCooling: text($event) as PowertrainVariant['batteryCooling'] })">
              <option value="">Select</option>
              <option value="air">Air-cooled</option>
              <option value="liquid">Liquid-cooled</option>
            </select>
          </label>
          <label>
            Battery chemistry
            <select :value="variant.batteryChemistry" @change="updateVariant(variant.id, { batteryChemistry: text($event) as PowertrainVariant['batteryChemistry'] })">
              <option value="">Select</option>
              <option value="lithium-ion">Lithium-ion</option>
              <option value="nickel-metal hydride">Nickel-metal hydride</option>
            </select>
          </label>
          <template v-if="variant.type === 'electric' || variant.plugInHybrid">
            <label>
              Battery capacity (kWh)
              <input :value="variant.batteryCapacity" inputmode="decimal" @input="updateVariant(variant.id, { batteryCapacity: text($event) })" />
            </label>
            <label>
              Peak charge rate, AC (kW)
              <input :value="variant.peakChargeAC" inputmode="decimal" @input="updateVariant(variant.id, { peakChargeAC: text($event) })" />
            </label>
            <label>
              Peak charge rate, DC (kW)
              <input :value="variant.peakChargeDC" inputmode="decimal" @input="updateVariant(variant.id, { peakChargeDC: text($event) })" />
            </label>
          </template>
        </fieldset>
      </template>

      <div class="variant-actions">
        <button type="button" :aria-label="`Move ${variant.type === 'combustion' ? 'engine' : 'powertrain'} ${index + 1} up`" :disabled="index === 0" @click="moveVariant(index, -1)">Move up</button>
        <button type="button" :aria-label="`Move ${variant.type === 'combustion' ? 'engine' : 'powertrain'} ${index + 1} down`" :disabled="index === modelValue.length - 1" @click="moveVariant(index, 1)">Move down</button>
        <button v-if="modelValue.length > 1" type="button" class="remove-button" :aria-label="`Remove ${variant.type === 'combustion' ? 'engine' : 'powertrain'} ${index + 1}`" @click="removeVariant(variant.id)">Remove option</button>
      </div>
      </div>
    </details>
    <p class="help-text">Combustion options output as an engine list. Hybrid and EV details are grouped under POWERTRAIN.</p>
  </section>
</template>

<style scoped>
.variants-form { display: grid; gap: 0.45rem; }
.variants-header { display: flex; align-items: center; gap: 0.4rem; }
h4 { margin: 0; font-size: 0.95rem; }
.variant-entry { border-bottom: 1px solid #deded8; }
.variant-entry > summary { padding: 0.7rem 0; color: #343530; font-size: 0.88rem; font-weight: 600; }
.variant-content { display: grid; min-width: 0; gap: 0.75rem; padding: 0.1rem 0 0.9rem 1.1rem; }
.variant-content > label, .single-motor-type { max-width: 25rem; }
.single-motor-type { grid-column: 1 / -1; }
.motor-entry, .system-output, .battery-group { display: grid; min-width: 0; gap: 0.65rem; margin: 0; padding: 0.55rem 0; border: 0; border-top: 1px solid #ecece7; }
.variant-content legend { padding: 0 0.3rem 0 0; color: #55574f; font-size: 0.78rem; font-weight: 600; }
.check-option { display: flex; align-items: center; gap: 0.45rem; }
.check-option input { width: auto; }
.variant-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.65rem; }
.variant-grid > * { min-width: 0; }
.motor-grid { display: grid; gap: 0.65rem; }
label { display: grid; gap: 0.3rem; color: #55574f; font-size: 0.8rem; font-weight: 600; }
input:not([type="checkbox"]) { width: 100%; min-height: 2.25rem; padding: 0.4rem 0.5rem; border: 1px solid #b8b9b1; border-radius: 0.25rem; background: #fff; color: #20211f; font: inherit; }
.variant-actions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.variant-actions button, .add-button { min-height: 2rem; padding: 0.35rem 0.6rem; border: 1px solid #b8b9b1; border-radius: 0.25rem; background: transparent; color: #3e4940; cursor: pointer; font: inherit; font-size: 0.78rem; }
.variant-actions button:disabled { opacity: 0.45; cursor: default; }
.variant-actions .remove-button { border-color: #c6a8a2; color: #873e36; }
.add-button { border-color: #aeb5ac; color: #315443; }
.help-text { margin: 0; color: #686a63; font-size: 0.78rem; }
@media (max-width: 640px) { .variants-header { align-items: stretch; flex-direction: column; } .variant-content { padding-left: 0.5rem; } .variant-grid { grid-template-columns: 1fr; } }
</style>
