import { DATA_FIELD_REGISTRY } from "./data-field-registry"

// Convert registry to old format for backward compatibility
export const PREDEFINED_DATA_FIELDS = DATA_FIELD_REGISTRY.map(field => ({
  id: field.key,
  label: field.label,
  category: field.category,
}))

export function getDataFieldLabel(fieldId: string): string {
  const field = PREDEFINED_DATA_FIELDS.find((f) => f.id === fieldId)
  return field?.label || fieldId
}

export function getDataFieldsByCategory(category: string) {
  return PREDEFINED_DATA_FIELDS.filter((f) => f.category === category)
}

export function getAllCategories() {
  return Array.from(new Set(PREDEFINED_DATA_FIELDS.map((f) => f.category)))
}
