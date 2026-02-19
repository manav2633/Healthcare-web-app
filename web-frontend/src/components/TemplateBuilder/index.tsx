import React, { useState, useCallback, useEffect } from "react"
import { Box, Button, Input, Select, FormControl, FormLabel, Flex, Text, useToast } from "@chakra-ui/react"
import type { Template, Group } from "@/lib/types"
import FreeFormEditor from "./FreeFormEditor"
import GroupMasterPanel from "./GroupMasterPanel"
import ElementPropertiesPanel from "./ElementPropertiesPanel"

interface TemplateBuilderProps {
  template?: Template
  onSave: (template: Template) => Promise<void>
  onCancel: () => void
}

export default function TemplateBuilder({ template, onSave, onCancel }: TemplateBuilderProps) {
  const toast = useToast()
  const [name, setName] = useState(template?.templateName || "")
  const [description, setDescription] = useState(template?.templateDescription || "")
  const [type, setType] = useState<"normal" | "navigation_callback">(
    (template?.templateType as "normal" | "navigation_callback") || "normal"
  )
  const [status, setStatus] = useState<"active" | "inactive">(template?.status || "active")
  const [groups, setGroups] = useState<Group[]>(template?.groups || [])
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [templateContent, setTemplateContent] = useState(
    template?.templateContent || { type: "doc", content: [] }
  )
  const [editor, setEditor] = useState<any>(null)

  const handleGroupCreate = useCallback((newGroup: Omit<Group, "id">) => {
    const group: Group = {
      id: `group-${Date.now()}`,
      ...newGroup,
    }
    setGroups((prev) => [...prev, group])
  }, [])

  const handleGroupUpdate = useCallback((updatedGroup: Group) => {
    setGroups((prev) => prev.map((g) => (g.id === updatedGroup.id ? updatedGroup : g)))
  }, [])

  const handleGroupDelete = useCallback((groupId: string) => {
    setGroups((prev) => prev.filter((g) => g.id !== groupId))
  }, [])

  const handleSave = async () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Template name is required",
        status: "error",
        duration: 3000,
      })
      return
    }

    setIsSaving(true)
    try {
      const updatedTemplate: Template = {
        ...(template || {
          id: `template-${Date.now()}`,
          versionHistory: [],
          createdAt: new Date().toISOString(),
        }),
        templateName: name,
        templateDescription: description,
        templateType: type,
        status,
        groups,
        templateContent,
        updatedAt: new Date().toISOString(),
      } as Template

      await onSave(updatedTemplate)
      toast({
        title: "Success",
        description: "Template saved successfully",
        status: "success",
        duration: 3000,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save template",
        status: "error",
        duration: 3000,
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Box minH="100vh" bg="gray.50">
      <Box borderBottomWidth="1px" bg="white" p={3}>
        <Flex maxW="1400px" mx="auto" gap={3} align="center">
          <FormControl flex="1" maxW="300px">
            <FormLabel fontSize="xs" mb={1}>Name</FormLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Template name"
              size="sm"
            />
          </FormControl>

          <FormControl maxW="200px">
            <FormLabel fontSize="xs" mb={1}>Type</FormLabel>
            <Select
              value={type}
              onChange={(e) => setType(e.target.value as "normal" | "navigation_callback")}
              size="sm"
            >
              <option value="normal">Normal</option>
              <option value="navigation_callback">Navigation Callback</option>
            </Select>
          </FormControl>

          <FormControl maxW="150px">
            <FormLabel fontSize="xs" mb={1}>Status</FormLabel>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
              size="sm"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </FormControl>

          <Flex gap={2} ml="auto" pt={5}>
            <Button size="sm" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              size="sm"
              colorScheme="blue"
              onClick={handleSave}
              isLoading={isSaving}
              isDisabled={!name.trim()}
            >
              Save
            </Button>
          </Flex>
        </Flex>
      </Box>

      <Flex h="calc(100vh - 80px)">
        <Box w="250px" borderRightWidth="1px" bg="white" overflowY="auto">
          <GroupMasterPanel
            groups={groups}
            onGroupCreate={handleGroupCreate}
            onGroupUpdate={handleGroupUpdate}
            onGroupDelete={handleGroupDelete}
          />
        </Box>

        <Box flex="1" overflowY="auto">
          <FreeFormEditor
            template={template}
            onSave={handleSave}
            onCancel={onCancel}
            selectedElementId={selectedElementId}
            groups={groups}
            onElementSelected={setSelectedElementId}
            onTemplateContentChange={setTemplateContent}
            onEditorReady={setEditor}
          />
        </Box>

        <Box w="320px" borderLeftWidth="1px" bg="white" overflowY="auto">
          {selectedElementId ? (
            <ElementPropertiesPanel
              elementId={selectedElementId}
              groups={groups}
              templateContent={templateContent}
              onUpdate={setTemplateContent}
            />
          ) : (
            <Box p={3}>
              <Text fontSize="xs" color="gray.500">
                Double-click an element in the editor to view its properties
              </Text>
            </Box>
          )}
        </Box>
      </Flex>
    </Box>
  )
}
