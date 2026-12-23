<script setup lang="ts">
import { computed } from 'vue'
import EditorialHelp from './EditorialHelp.vue'
import { fieldGuidance } from '../data/editorialGuidance'
import { epaEconomyUnit, measuredEconomyUnit } from '../data/fieldCatalog'
import type { PowertrainVariant, SpecField } from '../types/vehicle'
import type { PanelType } from '../types/panel'

const props = defineProps<{
  vehicleId: string
  sectionLabel: string
  panelType: PanelType
  powertrainOptions?: PowertrainVariant[]
  fields: SpecField[]
}>()

const fieldRows = computed(() => props.fields.map(field => ({
  field,
  note: fieldGuidance(field.id, props.panelType, props.powertrainOptions),
  unit: props.powertrainOptions && ['observed-fuel-economy', 'highway-driving'].includes(field.id)
    ? measuredEconomyUnit(field.id, props.powertrainOptions)
    : props.powertrainOptions && field.id === 'epa-fuel-economy'
      ? epaEconomyUnit(props.powertrainOptions) : field.unit,
})))

const emit = defineEmits<{
  'update:fields': [fields: SpecField[]]
}>()

const updateField = (fieldId: string, changes: Partial<SpecField>) => {
  emit(
    'update:fields',
    props.fields.map((field) => (field.id === fieldId ? { ...field, ...changes } : field)),
  )
}

const updateQualifier = (fieldId: string, qualifier: string | undefined) => {
  updateField(fieldId, { qualifier })
}

const displayFieldLabel = (field: SpecField) => {
  if (field.id === 'base-price' && props.panelType === 'testedSpecs') return 'Base/As Tested'
  if (field.id === 'base-price') return 'Base'
  return field.label
}
</script>

<template>
  <section class="field-editor" :aria-label="`${sectionLabel} fields`">
    <p v-if="fields.length === 0" class="empty-text">No fields are available in this section.</p>

    <div v-else class="field-list">
      <div v-for="{ field, unit, note } in fieldRows" :key="field.id" class="field-row">
        <div v-if="field.soundStructured" class="sound-inputs">
          <span class="sound-name">
            {{ field.label }}
            <EditorialHelp v-if="note" label="Interior Sound" :note="note" />
          </span>
          <label class="sound-reading">
            <span class="visually-hidden">{{ field.label }} dBA</span>
            <input :value="field.value" type="text" inputmode="decimal"
              :aria-label="`${field.label} dBA`" placeholder="dBA"
              @input="updateField(field.id, { value: ($event.target as HTMLInputElement).value })" />
            <small>dBA</small>
          </label>
          <label v-if="field.id !== 'sound-full-throttle'" class="sound-reading">
            <span class="visually-hidden">{{ field.label }} sone</span>
            <input :value="field.soundSone ?? ''" type="text" inputmode="decimal"
              :aria-label="`${field.label} sone`" placeholder="sone"
              @input="updateField(field.id, { soundSone: ($event.target as HTMLInputElement).value })" />
            <small>sone</small>
          </label>
        </div>
        <div v-else class="field-entry">
          <label>
            <span :class="{ 'has-note': note }">{{ displayFieldLabel(field) }}<small v-if="unit"> · {{ unit }}</small></span>
            <input
              :value="field.value"
              type="text"
              :placeholder="field.id === 'tire-size' ? 'Front / rear (separate with  /  )' : unit ? `Enter value (${unit})` : 'Enter value'"
              @input="updateField(field.id, { value: ($event.target as HTMLInputElement).value })"
            />
          </label>
          <EditorialHelp v-if="note" :label="displayFieldLabel(field)" :note="note" />
        </div>

        <p v-if="sectionLabel === 'Interior Sound' && !field.soundStructured" class="legacy-sound">
          Saved sound value could not be separated. Edit it here as text.
        </p>
        <fieldset class="qualifier-control">
          <legend class="qualifier-label">Qualifier for {{ displayFieldLabel(field) }}</legend>

          <div class="qualifier-options" role="radiogroup" :aria-label="`Qualifier for ${displayFieldLabel(field)}`">
            <label class="qualifier-option">
              <input
                :name="`qualifier-${vehicleId}-${field.id}`"
                type="radio"
                value=""
                :checked="!field.qualifier"
                @change="updateQualifier(field.id, undefined)"
              />
              <span>None</span>
            </label>

            <label class="qualifier-option">
              <input
                :name="`qualifier-${vehicleId}-${field.id}`"
                type="radio"
                value="C/D est"
                :checked="field.qualifier === 'C/D est'"
                @change="updateQualifier(field.id, 'C/D est')"
              />
              <span><em>C/D</em> est</span>
            </label>

            <label v-if="field.id === 'top-speed'" class="qualifier-option">
              <input
                :name="`qualifier-${vehicleId}-${field.id}`"
                type="radio"
                value="gov ltd"
                :checked="field.qualifier === 'gov ltd'"
                @change="updateQualifier(field.id, 'gov ltd')"
              />
              <span>gov ltd</span>
            </label>
            <label v-if="field.id === 'top-speed'" class="qualifier-option">
              <input
                :name="`qualifier-${vehicleId}-${field.id}`"
                type="radio"
                value="mfr claim"
                :checked="field.qualifier === 'mfr claim'"
                @change="updateQualifier(field.id, 'mfr claim')"
              />
              <span>mfr claim</span>
            </label>
            <label v-if="field.id === 'top-speed'" class="qualifier-option">
              <input
                :name="`qualifier-${vehicleId}-${field.id}`"
                type="radio"
                value="redline ltd"
                :checked="field.qualifier === 'redline ltd'"
                @change="updateQualifier(field.id, 'redline ltd')"
              />
              <span>redline ltd</span>
            </label>
          </div>
          <span v-if="field.id !== 'top-speed' && field.qualifier === 'gov ltd'" class="legacy-qualifier">
            Saved qualifier: gov ltd. Select None to remove it.
          </span>
        </fieldset>
        <p v-if="powertrainOptions && ['observed-fuel-economy', 'highway-driving', 'epa-fuel-economy'].includes(field.id) && !unit" class="economy-unit-help">
          Include mpg or MPGe with this value.
        </p>
        <label v-if="field.id === 'sound-cruising'" class="sone-link-option">
          <input type="checkbox" :checked="field.linkSone === true"
            @change="updateField(field.id, { linkSone: ($event.target as HTMLInputElement).checked })" />
          Link sone to C/D explanation
        </label>
      </div>
    </div>
  </section>
</template>

<style scoped>
.field-entry,
.sound-inputs {
  display: grid;
  grid-template-columns: 15rem minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}
.field-entry > label {
  grid-area: 1 / 1 / 2 / -1;
  grid-template-columns: subgrid;
}
.field-entry > .editorial-help {
  grid-area: 1 / 1;
  justify-self: end;
}
.has-note {
  padding-right: 1.65rem;
  text-wrap: balance;
}
.sound-inputs { grid-template-columns: 15rem minmax(0, 1fr) minmax(0, 1fr); }
.sound-name { font-size: 0.85rem; font-weight: 550; color: #343530; }
.sound-reading { display: flex; gap: 0.35rem; min-width: 0; }
.sound-reading input { min-width: 0; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
.economy-unit-help { grid-column: 1 / -1; margin: 0; font-size: 0.8rem; color: #55574f; }
.legacy-sound { grid-column: 1 / -1; margin: 0; font-size: 0.8rem; }
.sone-link-option {
  grid-column: 1 / -1;
  display: flex;
  gap: 0.5rem;
  padding-left: 15.75rem;
}
.sone-link-option input { width: auto; min-height: auto; }

.field-editor {
  container-type: inline-size;
  display: grid;
  gap: 0.5rem;
}

.field-list {
  display: grid;
  gap: 0;
}

.field-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 21.5rem;
  min-width: 0;
  align-items: center;
  gap: 0.8rem;
  padding: 0.55rem 0;
  border-bottom: 1px solid #ecece7;
}

label {
  display: grid;
  min-width: 0;
  align-items: center;
  gap: 0.75rem;
  color: #343530;
  font-size: 0.85rem;
  font-weight: 550;
}

small {
  color: #777970;
  font-weight: 400;
  white-space: nowrap;
}

input {
  width: 100%;
  min-height: 2.2rem;
  padding: 0.4rem 0.5rem;
  border: 1px solid #b8b8b2;
  border-radius: 0.25rem;
  background: #fff;
  color: #20211f;
  font: inherit;
}

.empty-text {
  margin: 0;
  color: #6a6258;
}

.qualifier-control {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.qualifier-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.qualifier-options {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.qualifier-option {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: #55574f;
  font-size: 0.75rem;
  font-weight: 400;
  cursor: pointer;
  white-space: nowrap;
}

.qualifier-option input {
  width: auto;
  margin: 0;
  accent-color: #315443;
}

@container (max-width: 720px) {
  .field-row {
    grid-template-columns: 1fr;
  }

  .sound-inputs {
    grid-template-columns: minmax(0, 15rem) minmax(0, 1fr) minmax(0, 1fr);
  }

  .field-entry {
    grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
  }

  .qualifier-control {
    padding-left: min(15rem, 40%);
  }

  .sone-link-option {
    padding-left: min(15.75rem, 40%);
  }

}
</style>
