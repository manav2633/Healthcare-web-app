export interface FormElement {
  id: string
  type: "input" | "checkbox" | "select" | "datetime" | "signature" | "textarea" | "speech"
  label: string
  elementKey: string
  defaultValue: string
  required: boolean
  placeholder?: string
  helpText?: string
  metadata?: Record<string, any>
  hasMic?: boolean
  options?: string[]
  groupId?: string | null
  dataBinding?: DataBinding | null
  dataField?: string
  value?: any
  // NEW: Auto-fill properties
  dataFieldKey?: string
  autoFill?: boolean
}

export interface DataBinding {
  type: "manual" | "api"
  source?: string
  apiEndpoint?: string
  fallbackValue?: string
}

export interface ClinicalContext {
  appointmentDate?: string
  admissionDate?: string
  patientId?: string
  clinicianId?: string
  [key: string]: any
}

export interface SelectOptions {
  source: "static" | "api"
  values?: string[]
  endpoint?: string
}

export interface TemplateVersion {
  version: number
  timestamp: string
  templateContent: TemplateContent
  changedFields?: string[]
}

export interface Template {
  id: string
  name: string
  templateName: string
  description: string
  templateDescription: string
  templateType: "normal" | "navigation_callback"
  content: TemplateContent
  templateContent: TemplateContent
  versionHistory: TemplateVersion[]
  createdAt: string
  updatedAt: string
  status?: "active" | "inactive"
  groups?: Group[]
}

export interface Group {
  id: string
  group_name: string
  name: string
  status: "active" | "inactive"
  order_by: number
}

export interface TemplateContent {
  type: "doc"
  content: ContentNode[]
}

export interface ContentNode {
  type: "heading" | "paragraph" | "bulletList" | "orderedList" | "formElement"
  attrs?: Record<string, unknown>
  content?: ContentNode[] | TextNode[]
}

export interface TextNode {
  type: "text"
  text: string
  marks?: Mark[]
}

export interface Mark {
  type: "bold" | "italic"
}

export interface ConsultationNote {
  id: string
  templateId: string
  patientId: string
  admissionId: string
  templateVersionId?: number
  templateName: string
  data: Record<string, any>
  consultationData: Record<string, any>
  versionHistory: VersionEntry[]
  isActive?: boolean
  status?: "active" | "inactive"
  createdAt: string
  updatedAt: string
}

export interface VersionEntry {
  version: number
  timestamp: string
  data: Record<string, any>
  changedFields?: string[]
}
