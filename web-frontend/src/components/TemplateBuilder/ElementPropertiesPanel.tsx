import { useState, useEffect, useCallback } from "react"
import type { Group } from "@/lib/types"
import { PREDEFINED_DATA_FIELDS } from "@/lib/predefined-data-fields"
import {
  Box, Button, Input, Select, Checkbox, VStack, FormControl, FormLabel,
  Text, Tabs, TabList, TabPanels, Tab, TabPanel, Textarea
} from "@chakra-ui/react"
import { FiTrash2 } from "react-icons/fi"

interface ElementPropertiesPanelProps {
  elementId: string
  groups: Group[]
  templateContent: any
  onUpdate: (content: any) => void
}

export default function ElementPropertiesPanel({
  elementId,
  groups,
  templateContent,
  onUpdate,
}: ElementPropertiesPanelProps) {
  const [element, setElement] = useState<any>(null)

  useEffect(() => {
    const traverse = (nodes: any[]): any => {
      for (const node of nodes) {
        if (node.type === "formElement" && node.attrs?.elementKey === elementId) {
          return node
        }
        if (Array.isArray(node.content)) {
          const result = traverse(node.content)
          if (result) return result
        }
      }
      return null
    }

    const found = traverse(templateContent?.content || [])
    setElement(found)
  }, [elementId, templateContent])

  const handleUpdate = useCallback((key: string, value: any) => {
    setElement((prev: any) => {
      if (!prev) return prev
      const updated = {
        ...prev,
        attrs: {
          ...prev.attrs,
          [key]: value,
        },
      }
      
      const newContent = updateElementInContent(templateContent, elementId, updated)
      onUpdate(newContent)
      return updated
    })
  }, [elementId, templateContent, onUpdate])

  const handleDelete = useCallback(() => {
    const newContent = removeElementFromContent(templateContent, elementId)
    onUpdate(newContent)
  }, [elementId, templateContent, onUpdate])

  if (!element) {
    return (
      <Box p={3}>
        <Text fontSize="xs" color="gray.500">Select an element to edit its properties</Text>
      </Box>
    )
  }

  const attrs = element.attrs || {}

  return (
    <Box p={3}>
      <Box display="flex" justify="space-between" align="center" mb={4}>
        <Text fontSize="sm" fontWeight="semibold">Element Properties</Text>
        <Button size="sm" colorScheme="red" leftIcon={<FiTrash2 />} onClick={handleDelete}>
          Delete
        </Button>
      </Box>

      <Tabs size="sm">
        <TabList>
          <Tab fontSize="xs">Properties</Tab>
          <Tab fontSize="xs">Data Binding</Tab>
        </TabList>

        <TabPanels>
          <TabPanel px={0}>
            <VStack spacing={3} align="stretch">
              <FormControl>
                <FormLabel fontSize="xs">Label *</FormLabel>
                <Input
                  key={`label-${elementId}`}
                  defaultValue={attrs.label || ""}
                  onBlur={(e) => handleUpdate("label", e.target.value)}
                  placeholder="Field label"
                  size="sm"
                />
              </FormControl>

              {/* COMMENTED: Element Key
              <FormControl>
                <FormLabel fontSize="xs">Element Key</FormLabel>
                <Input value={attrs.elementKey || ""} isDisabled size="sm" bg="gray.100" />
              </FormControl>
              */}

              <FormControl>
                <FormLabel fontSize="xs">Type</FormLabel>
                <Select value={attrs.elementType || "input"} size="sm" isDisabled>
                  <option value="input">Text Input</option>
                  <option value="numeric">Numeric</option>
                  <option value="checkbox">Checkbox</option>
                  <option value="select">Dropdown</option>
                  <option value="textarea">Text Area</option>
                  <option value="datetime">Date/Time</option>
                  <option value="signature">Signature</option>
                  <option value="voice_to_text">Voice to Text</option>
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs">Group</FormLabel>
                <Select
                  value={attrs.group_id || ""}
                  onChange={(e) => handleUpdate("group_id", e.target.value || null)}
                  size="sm"
                >
                  <option value="">No Group</option>
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>{group.group_name}</option>
                  ))}
                </Select>
              </FormControl>

              <FormControl display="flex" alignItems="center">
                <Checkbox
                  isChecked={attrs.required || false}
                  onChange={(e) => handleUpdate("required", e.target.checked)}
                  size="sm"
                >
                  <Text fontSize="xs">Required</Text>
                </Checkbox>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs">Default Value</FormLabel>
                <Input
                  key={`default-${elementId}`}
                  defaultValue={attrs.defaultValue || ""}
                  onBlur={(e) => handleUpdate("defaultValue", e.target.value)}
                  placeholder="Default value"
                  size="sm"
                />
              </FormControl>

              {/* COMMENTED: Placeholder
              <FormControl>
                <FormLabel fontSize="xs">Placeholder</FormLabel>
                <Input
                  key={`placeholder-${elementId}`}
                  defaultValue={attrs.placeholder || ""}
                  onBlur={(e) => handleUpdate("placeholder", e.target.value)}
                  placeholder="Placeholder text"
                  size="sm"
                />
              </FormControl>
              */}

              {/* COMMENTED: Help Text
              <FormControl>
                <FormLabel fontSize="xs">Help Text</FormLabel>
                <Input
                  key={`helpText-${elementId}`}
                  defaultValue={attrs.helpText || ""}
                  onBlur={(e) => handleUpdate("helpText", e.target.value)}
                  placeholder="Help text for users"
                  size="sm"
                />
              </FormControl>
              */}

              {attrs.elementType === "select" && (
                <Box p={3} borderWidth="1px" borderRadius="md" bg="gray.50">
                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="bold">Dropdown Options *</FormLabel>
                    <Text fontSize="xs" color="gray.500" mb={2}>
                      Either add options OR select a data field (required)
                    </Text>
                    <FormLabel fontSize="xs">Options (comma-separated)</FormLabel>
                    <Input
                      key={`options-${elementId}`}
                      defaultValue={attrs.options?.values?.join(", ") || ""}
                      onBlur={(e) =>
                        handleUpdate("options", {
                          source: "static",
                          values: e.target.value
                            .split(",")
                            .map((v) => v.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Option 1, Option 2, Option 3"
                      size="sm"
                    />
                    {(!attrs.options?.values || attrs.options.values.length === 0) && !attrs.dataField && (
                      <Text fontSize="xs" color="red.500" mt={2}>
                        ⚠️ Add options or select a data field
                      </Text>
                    )}
                  </FormControl>
                </Box>
              )}

              {/* Validation Properties */}
              {(attrs.elementType === "input" || attrs.elementType === "numeric" || attrs.elementType === "textarea") && (
                <Box p={3} borderWidth="1px" borderRadius="md" bg="gray.50">
                  <FormLabel fontSize="xs" fontWeight="bold">Validation</FormLabel>
                  
                  {(attrs.elementType === "input" || attrs.elementType === "textarea") && (
                    <VStack spacing={2} align="stretch">
                      <FormControl>
                        <FormLabel fontSize="xs">Min Length</FormLabel>
                        <Input
                          type="number"
                          key={`minLength-${elementId}`}
                          defaultValue={attrs.minLength || ""}
                          onBlur={(e) => handleUpdate("minLength", e.target.value ? Number(e.target.value) : undefined)}
                          placeholder="Minimum length"
                          size="sm"
                        />
                      </FormControl>
                      <FormControl>
                        <FormLabel fontSize="xs">Max Length</FormLabel>
                        <Input
                          type="number"
                          key={`maxLength-${elementId}`}
                          defaultValue={attrs.maxLength || ""}
                          onBlur={(e) => handleUpdate("maxLength", e.target.value ? Number(e.target.value) : undefined)}
                          placeholder="Maximum length"
                          size="sm"
                        />
                      </FormControl>
                      <FormControl>
                        <FormLabel fontSize="xs">Pattern (Regex)</FormLabel>
                        <Input
                          key={`pattern-${elementId}`}
                          defaultValue={attrs.pattern || ""}
                          onBlur={(e) => handleUpdate("pattern", e.target.value)}
                          placeholder="^[A-Za-z]+$"
                          size="sm"
                        />
                      </FormControl>
                    </VStack>
                  )}
                  
                  {attrs.elementType === "numeric" && (
                    <VStack spacing={2} align="stretch">
                      <FormControl>
                        <FormLabel fontSize="xs">Min Value</FormLabel>
                        <Input
                          type="number"
                          key={`min-${elementId}`}
                          defaultValue={attrs.min || ""}
                          onBlur={(e) => handleUpdate("min", e.target.value ? Number(e.target.value) : undefined)}
                          placeholder="Minimum value"
                          size="sm"
                        />
                      </FormControl>
                      <FormControl>
                        <FormLabel fontSize="xs">Max Value</FormLabel>
                        <Input
                          type="number"
                          key={`max-${elementId}`}
                          defaultValue={attrs.max || ""}
                          onBlur={(e) => handleUpdate("max", e.target.value ? Number(e.target.value) : undefined)}
                          placeholder="Maximum value"
                          size="sm"
                        />
                      </FormControl>
                      <FormControl>
                        <FormLabel fontSize="xs">Step</FormLabel>
                        <Input
                          type="number"
                          key={`step-${elementId}`}
                          defaultValue={attrs.step || 1}
                          onBlur={(e) => handleUpdate("step", e.target.value ? Number(e.target.value) : 1)}
                          placeholder="Step value"
                          size="sm"
                        />
                      </FormControl>
                    </VStack>
                  )}
                  
                  <FormControl mt={2}>
                    <FormLabel fontSize="xs">Custom Validation Message</FormLabel>
                    <Input
                      key={`validationMessage-${elementId}`}
                      defaultValue={attrs.validationMessage || ""}
                      onBlur={(e) => handleUpdate("validationMessage", e.target.value)}
                      placeholder="Error message"
                      size="sm"
                    />
                  </FormControl>
                </Box>
              )}
            </VStack>
          </TabPanel>

          <TabPanel px={0}>
            <VStack spacing={3} align="stretch">
              <Text fontSize="xs" color="gray.500">Configure data binding for this field</Text>

              <FormControl>
                <FormLabel fontSize="xs">Clinical Data Field</FormLabel>
                <Select
                  value={attrs.dataField || ""}
                  onChange={(e) => handleUpdate("dataField", e.target.value)}
                  size="sm"
                  maxH="200px"
                  overflowY="auto"
                >
                  <option value="">Select field...</option>
                  {PREDEFINED_DATA_FIELDS.map((field) => (
                    <option key={field.id} value={field.id}>
                      {field.label} ({field.category})
                    </option>
                  ))}
                </Select>
                {attrs.dataField && (
                  <Text fontSize="xs" color="gray.500" mt={2} p={2} bg="gray.100" borderRadius="md">
                    Field ID: <code>{attrs.dataField}</code>
                  </Text>
                )}
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs">Binding Type</FormLabel>
                <Select
                  value={attrs.data_binding?.type || "manual"}
                  onChange={(e) =>
                    handleUpdate("data_binding", {
                      ...(attrs.data_binding || {}),
                      type: e.target.value,
                    })
                  }
                  size="sm"
                >
                  <option value="manual">Manual</option>
                  <option value="api">API</option>
                </Select>
              </FormControl>
            </VStack>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  )
}

function updateElementInContent(content: any, elementId: string, updatedElement: any): any {
  if (!content || !content.content) return content

  const traverse = (nodes: any[]): any[] => {
    return nodes.map((node) => {
      if (node.type === "formElement" && node.attrs?.elementKey === elementId) {
        return updatedElement
      }
      if (Array.isArray(node.content)) {
        return {
          ...node,
          content: traverse(node.content),
        }
      }
      return node
    })
  }

  return {
    ...content,
    content: traverse(content.content),
  }
}

function removeElementFromContent(content: any, elementId: string): any {
  if (!content || !content.content) return content

  const traverse = (nodes: any[]): any[] => {
    return nodes
      .filter((node) => !(node.type === "formElement" && node.attrs?.elementKey === elementId))
      .map((node) => {
        if (Array.isArray(node.content)) {
          return {
            ...node,
            content: traverse(node.content),
          }
        }
        return node
      })
  }

  return {
    ...content,
    content: traverse(content.content),
  }
}
