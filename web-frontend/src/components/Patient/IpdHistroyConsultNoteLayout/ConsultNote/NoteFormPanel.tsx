import { Box, VStack, FormControl, FormLabel, Select, Input, Textarea, Checkbox, Divider, Heading, HStack } from "@chakra-ui/react"
import type { Template, FormElement } from "@/lib/types"

interface NoteFormPanelProps {
  templates: Template[]
  selectedTemplateId: string
  onTemplateSelect: (templateId: string) => void
  formElements: FormElement[]
  formData: Record<string, any>
  onFieldChange: (fieldId: string, value: any) => void
}

export default function NoteFormPanel({ templates, selectedTemplateId, onTemplateSelect, formElements, formData, onFieldChange }: NoteFormPanelProps) {
  const groupedElements = formElements.reduce((acc, el) => {
    const group = el.groupId || "ungrouped"
    if (!acc[group]) acc[group] = []
    acc[group].push(el)
    return acc
  }, {} as Record<string, FormElement[]>)

  return (
    <VStack spacing={2} align="stretch" h="full">
      <Heading size="xs">Template Note</Heading>
      <FormControl>
        <FormLabel fontSize="xs" mb={1}>Template</FormLabel>
        <Select
          placeholder="Choose template"
          value={selectedTemplateId}
          onChange={(e) => onTemplateSelect(e.target.value)}
          size="xs"
        >
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name || template.templateName}
            </option>
          ))}
        </Select>
      </FormControl>

      {selectedTemplateId && formElements.length > 0 && (
        <>
          <Divider />
          <Box overflowY="auto" flex={1}>
            {Object.entries(groupedElements).map(([groupId, elements]) => (
              <Box key={groupId} mb={2}>
                {elements.map((element) => (
                  <HStack key={element.elementKey} mb={1} spacing={1} align="center">
                    <FormLabel fontSize="10px" w="80px" mb={0} flexShrink={0}>{element.label}</FormLabel>
                    {element.type === "input" && (
                      <Input
                        size="xs"
                        value={formData[element.elementKey] || ""}
                        onChange={(e) => onFieldChange(element.elementKey, e.target.value)}
                        placeholder={element.placeholder}
                        flex={1}
                      />
                    )}
                    {element.type === "textarea" && (
                      <Textarea
                        size="xs"
                        value={formData[element.elementKey] || ""}
                        onChange={(e) => onFieldChange(element.elementKey, e.target.value)}
                        placeholder={element.placeholder}
                        flex={1}
                        rows={2}
                      />
                    )}
                    {element.type === "checkbox" && (
                      <Checkbox
                        size="sm"
                        isChecked={formData[element.elementKey] || false}
                        onChange={(e) => onFieldChange(element.elementKey, e.target.checked)}
                      >
                        {element.placeholder}
                      </Checkbox>
                    )}
                    {element.type === "select" && element.options && (
                      <Select
                        size="xs"
                        value={formData[element.elementKey] || ""}
                        onChange={(e) => onFieldChange(element.elementKey, e.target.value)}
                        flex={1}
                      >
                        <option value="">Select...</option>
                        {(Array.isArray(element.options) ? element.options : element.options?.values || []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    )}
                    {element.type === "datetime" && (
                      <Input
                        size="xs"
                        type="datetime-local"
                        value={formData[element.elementKey] || ""}
                        onChange={(e) => onFieldChange(element.elementKey, e.target.value)}
                        flex={1}
                      />
                    )}
                  </HStack>
                ))}
              </Box>
            ))}
          </Box>
        </>
      )}
    </VStack>
  )
}
