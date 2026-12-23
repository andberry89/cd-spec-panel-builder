<script setup lang="ts">
import { computed } from 'vue'
import { activePowertrainOptions } from '../data/powertrainOptions'
import SpecFieldForm from './SpecFieldForm.vue'
import VehicleTypeForm from './VehicleTypeForm.vue'
import PriceForm from './PriceForm.vue'
import CombinedPowertrainsForm from './CombinedPowertrainsForm.vue'
import { sectionLabels } from '../data/fieldCatalog'
import type { PowertrainVariant, SectionKey, SpecField, Vehicle, VehicleTypeSpec } from '../types/vehicle'
import type { PanelType } from '../types/panel'

const props = defineProps<{
  modelValue: Vehicle
  panelType: PanelType
  vehicleLabel: string
}>()

const emit = defineEmits<{
  'update:modelValue': [vehicle: Vehicle]
}>()

const updateVehicle = (changes: Partial<Vehicle>) => {
  emit('update:modelValue', {
    ...props.modelValue,
    ...changes,
  })
}

const updateIdentity = (field: 'year' | 'make' | 'model', value: string) => {
  updateVehicle({
    identity: {
      ...props.modelValue.identity,
      [field]: value,
    },
  })
}

const updateVehicleType = (vehicleType: VehicleTypeSpec) => {
  updateVehicle({ identity: { ...props.modelValue.identity, vehicleType } })
}

const updateIncludeTrimInHeading = (includeTrimInHeading: boolean) => {
  updateVehicle({ identity: { ...props.modelValue.identity, includeTrimInHeading } })
}

const updateTrims = (trims: Vehicle['trims']) => updateVehicle({ trims })

const updatePowertrainVariants = (powertrainVariants: PowertrainVariant[]) =>
  updateVehicle({ powertrainVariants })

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

const updateSectionEnabled = (sectionKey: SectionKey, enabled: boolean) => {
  updateVehicle({
    sections: {
      ...props.modelValue.sections,
      [sectionKey]: {
        ...props.modelValue.sections[sectionKey],
        enabled,
      },
    },
  })
}

const updateSectionFields = (sectionKey: SectionKey, fields: SpecField[]) => {
  updateVehicle({
    sections: {
      ...props.modelValue.sections,
      [sectionKey]: {
        ...props.modelValue.sections[sectionKey],
        fields,
      },
    },
  })
}

const visibleFields = (sectionKey: SectionKey) => props.modelValue.sections[sectionKey].fields

const updateVisibleFields = (sectionKey: SectionKey, fields: SpecField[]) => {
  updateSectionFields(sectionKey, fields)
}

const activeOptions = computed(() => activePowertrainOptions(props.modelValue.powertrainVariants))

const displaySectionLabel = (key: SectionKey) => {
  if (key === 'testing' && props.panelType === 'firstDrive') return 'Performance (C/D est)'
  if (key === 'testing' && props.panelType === 'longTerm') return 'C/D Test Results: New'
  if (key === 'fuelEconomy' && activeOptions.value.some((variant) => variant.type === 'electric')) {
    return 'Fuel Economy and Charging'
  }
  if (key === 'powertrain') {
    return activeOptions.value.some((variant) => variant.type !== 'combustion')
      ? 'Powertrains'
      : 'Engines'
  }
  if (key === 'transmission' && activeOptions.value.some((variant) => variant.type !== 'combustion')) return 'Transmission(s)'
  return sectionLabels[key]
}
</script>

<template>
  <form class="vehicle-form" :aria-label="`${vehicleLabel} details`" @submit.prevent>
    <section class="identity-section" aria-label="Vehicle identity">
      <div class="identity-grid">
        <label>
          Year
          <input :value="modelValue.identity.year" type="text" inputmode="numeric" placeholder="2026" @input="updateIdentity('year', ($event.target as HTMLInputElement).value)" />
        </label>
        <label>
          Make
          <input :value="modelValue.identity.make" type="text" placeholder="Porsche" @input="updateIdentity('make', ($event.target as HTMLInputElement).value)" />
        </label>
        <label>
          Model
          <input :value="modelValue.identity.model" type="text" placeholder="Macan" @input="updateIdentity('model', ($event.target as HTMLInputElement).value)" />
        </label>
      </div>
      <details class="vehicle-type-details" open>
        <summary>Vehicle type details</summary>
        <VehicleTypeForm :model-value="modelValue.identity.vehicleType" @update:model-value="updateVehicleType" />
      </details>
    </section>

    <section class="fields-section" aria-label="Vehicle specification sections">
      <details v-for="sectionKey in sectionKeys" :key="sectionKey" class="section-editor" :open="sectionKey === 'powertrain' || sectionKey === 'price'">
        <summary>
          <input
            type="checkbox"
            :checked="modelValue.sections[sectionKey].enabled"
            :aria-label="`Include ${displaySectionLabel(sectionKey)} for ${vehicleLabel}`"
            @click.stop
            @change="updateSectionEnabled(sectionKey, ($event.target as HTMLInputElement).checked)"
          />
          <span>{{ displaySectionLabel(sectionKey) }}</span>
        </summary>

        <div v-if="modelValue.sections[sectionKey].enabled" class="section-editor-content">
          <PriceForm
            v-if="sectionKey === 'price' && panelType === 'firstDrive'"
            :trims="modelValue.trims"
            :include-trim-in-heading="modelValue.identity.includeTrimInHeading"
            @update:trims="updateTrims"
            @update:include-trim-in-heading="updateIncludeTrimInHeading"
          />
          <CombinedPowertrainsForm
            v-else-if="sectionKey === 'powertrain'"
            :model-value="modelValue.powertrainVariants"
            :single-engine-id="activeOptions.length === 1 && activeOptions[0]?.type === 'combustion' ? activeOptions[0].id : undefined"
            @update:model-value="updatePowertrainVariants"
          />
          <SpecFieldForm
            v-else
            :vehicle-id="modelValue.id"
            :section-label="displaySectionLabel(sectionKey)"
            :panel-type="panelType"
            :fields="visibleFields(sectionKey)"
            :powertrain-options="sectionKey === 'fuelEconomy' ? activeOptions : undefined"
            @update:fields="updateVisibleFields(sectionKey, $event)"
          />
          <label v-if="sectionKey === 'fuelEconomy'" class="epa-spacing">
            <input type="checkbox" :checked="modelValue.blankLineBeforeEpa === true"
              @change="updateVehicle({ blankLineBeforeEpa: ($event.target as HTMLInputElement).checked })" />
            Blank line between C/D and EPA fuel economy
          </label>
        </div>
      </details>
    </section>
  </form>
</template>

<style scoped>
.epa-spacing { display: flex; align-items: center; margin-top: 0.5rem; }

.vehicle-form {
  display: grid;
  gap: 1rem;
}

.identity-section {
  display: grid;
  gap: 0.75rem;
}

.identity-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(110px, 1fr));
  gap: 0.75rem;
}

label {
  display: grid;
  gap: 0.4rem;
  color: #6a6258;
  font-size: 0.9rem;
  font-weight: 700;
}

input:not([type="checkbox"]) {
  width: 100%;
  min-height: 2.4rem;
  padding: 0.45rem 0.55rem;
  border: 1px solid #b8b8b2;
  border-radius: 0.25rem;
  background: #fff;
  color: #20211f;
  font: inherit;
}

.vehicle-type-details,
.section-editor {
  border-bottom: 1px solid #deded8;
}

.vehicle-form :deep(summary) {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  list-style: none;
  cursor: pointer;
}

.vehicle-form :deep(summary::-webkit-details-marker) {
  display: none;
}

.vehicle-form :deep(summary::after) {
  content: '';
  flex: none;
  width: 0.5rem;
  height: 0.5rem;
  border: solid #315443;
  border-width: 0 2px 2px 0;
  transform: rotate(-45deg);
}

.vehicle-form :deep(details[open] > summary::after) {
  transform: translateY(-2px) rotate(45deg);
}

.vehicle-form :deep(details > summary:hover) {
  color: #315443;
  background-color: #eef2ec;
}

.vehicle-type-details > summary,
.section-editor > summary {
  min-height: 2.75rem;
  color: #262724;
  font-size: 0.92rem;
  font-weight: 650;
}

.section-editor > summary input[type="checkbox"] {
  accent-color: #315443;
}

.section-editor-content {
  padding: 0.15rem 0 1rem 1.25rem;
  min-width: 0;
}

.vehicle-type-details {
  container-type: inline-size;
}

.vehicle-type-details > .vehicle-type-form {
  margin: 0.25rem 0 0.75rem;
}

.fields-section {
  display: grid;
  gap: 0;
}

@media (max-width: 640px) {
  .identity-grid {
    grid-template-columns: 1fr;
  }

  .section-editor-content {
    padding-left: 0.5rem;
  }
}
</style>
