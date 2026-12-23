<script setup lang="ts">
import type { VehicleTypeSpec } from '../types/vehicle'
import { guidance } from '../data/editorialGuidance'
import EditorialHelp from './EditorialHelp.vue'

const props = defineProps<{ modelValue: VehicleTypeSpec }>()
const emit = defineEmits<{ 'update:modelValue': [value: VehicleTypeSpec] }>()

const update = (changes: Partial<VehicleTypeSpec>) => {
  emit('update:modelValue', { ...props.modelValue, ...changes })
}

const bodyStyles = [
  'sedan',
  'coupe',
  'hatchback',
  'suv',
  'wagon',
  'van',
  'convertible',
  'pickup',
  'targa',
]

const toggleMotor = (position: 'front' | 'mid' | 'rear', checked: boolean) => {
  const positions = new Set(props.modelValue.motorPositions)
  if (checked) positions.add(position)
  else positions.delete(position)
  update({ motorPositions: ['front', 'mid', 'rear'].filter((item) => positions.has(item as typeof position)) as VehicleTypeSpec['motorPositions'] })
}

const toggleBodyStyle = (style: string, checked: boolean) => {
  const styles = new Set(props.modelValue.bodyStyles)
  if (checked) styles.add(style)
  else styles.delete(style)
  update({ bodyStyles: bodyStyles.filter((item) => styles.has(item)) })
}
</script>

<template>
  <div class="vehicle-type-form">
    <label>
      Engine position
      <select
        :value="modelValue.enginePosition"
        @change="update({ enginePosition: ($event.target as HTMLSelectElement).value as VehicleTypeSpec['enginePosition'] })"
      >
        <option value="">No engine</option>
        <option value="front">Front</option>
        <option value="mid">Mid</option>
        <option value="rear">Rear</option>
      </select>
    </label>

    <label>
      Driven wheels
      <select
        :value="modelValue.driveLayout"
        @change="update({ driveLayout: ($event.target as HTMLSelectElement).value as VehicleTypeSpec['driveLayout'] })"
      >
        <option value="">Select layout</option>
        <option value="front">Front-wheel drive</option>
        <option value="rear">Rear-wheel drive</option>
        <option value="all">All-wheel drive</option>
        <option value="rear/4">Rear/4-wheel drive</option>
        <option value="rear/all">Rear/all-wheel drive</option>
        <option value="rear-or-all">Rear- or all-wheel drive</option>
      </select>
    </label>

    <label>
      Passengers
      <input
        :value="modelValue.passengers"
        type="text"
        placeholder="5"
        @input="update({ passengers: ($event.target as HTMLInputElement).value })"
      />
    </label>

    <label>
      Doors
      <input
        :value="modelValue.doors"
        type="number"
        min="1"
        placeholder="4"
        @input="update({ doors: ($event.target as HTMLInputElement).value })"
      />
    </label>

    <fieldset class="choice-group" aria-label="Motor position">
      <legend>Motor position <EditorialHelp label="Motor position" :note="guidance.motorPosition" /></legend>
      <label v-for="position in ['front', 'mid', 'rear'] as const" :key="position" class="choice">
        <input
          type="checkbox"
          :checked="modelValue.motorPositions.includes(position)"
          @change="toggleMotor(position, ($event.target as HTMLInputElement).checked)"
        />
        {{ position }} motor
      </label>
    </fieldset>

    <fieldset class="choice-group" aria-label="Body style">
      <legend>Body style <EditorialHelp label="Body style and seating" :note="guidance.bodyStyle" /></legend>
      <label v-for="style in bodyStyles" :key="style" class="choice">
        <input
          type="checkbox"
          :checked="modelValue.bodyStyles.includes(style)"
          @change="toggleBodyStyle(style, ($event.target as HTMLInputElement).checked)"
        />
        {{ style }}
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
.vehicle-type-form {
  display: grid;
  grid-template-columns: 1fr 1fr repeat(2, minmax(0, 0.48fr));
  align-items: start;
  gap: 0.65rem 0.75rem;
}

label,
legend {
  color: #55574f;
  font-size: 0.82rem;
  font-weight: 600;
}

label {
  display: grid;
  gap: 0.4rem;
  min-width: 0;
}

input:not([type="checkbox"]) {
  width: 100%;
  min-height: 2.25rem;
  padding: 0.4rem 0.5rem;
  border: 1px solid #b8b9b1;
  border-radius: 0.25rem;
  background: #fff;
  color: #20211f;
  font: inherit;
}

.choice-group {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.85rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

legend {
  float: left;
  width: 8rem;
  padding: 0;
}

.choice {
  display: flex;
  align-items: center;
  min-height: 1.6rem;
  gap: 0.35rem;
  color: #343530;
  font-size: 0.8rem;
  font-weight: 400;
}

.choice input {
  margin: 0;
  accent-color: #315443;
}

@container (max-width: 42rem) {
  .vehicle-type-form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container (max-width: 50rem) {
  legend {
    float: none;
    width: auto;
    margin-bottom: 0.25rem;
  }
}

@container (max-width: 26rem) {
  .vehicle-type-form {
    grid-template-columns: 1fr;
  }
}
</style>
