import { useState, useEffect } from "react"
import { useRouter } from "next/router"
import { Box, Button, Flex, Text, Select } from "@chakra-ui/react"
import { ArrowBackIcon } from "@chakra-ui/icons"
import { getTemplates } from "@/lib/template-storage"
import { saveNote } from "@/lib/note-storage"
import NoteEditor from "@/components/NoteEditor"
import { useToast } from "@chakra-ui/react"
import type { Template } from "@/lib/types"

export default function CreateNotePage() {
  const router = useRouter()
  const toast = useToast()
  const [templates, setTemplates] = useState<Template[]>([])
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("")
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loaded = getTemplates()
    setTemplates(loaded)
    setLoading(false)
  }, [])

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId)
    const template = templates.find((t) => t.id === templateId)
    setSelectedTemplate(template || null)
    setFormData({})
  }

  const handleDataChange = (key: string, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleVersionRestore = (version: any) => {
    setFormData(version.data)
  }

  const handleSave = () => {
    if (!selectedTemplate) {
      toast({ title: "Error", description: "Please select a template", status: "error" })
      return
    }

    const newNote = {
      id: `note-${Date.now()}`,
      templateId: selectedTemplate.id,
      templateName: selectedTemplate.templateName,
      consultationData: formData,
      versionHistory: [
        {
          version: 1,
          timestamp: new Date().toISOString(),
          data: formData,
        },
      ],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    saveNote(newNote)
    toast({ title: "Success", description: "Note saved successfully", status: "success" })
    router.push("/notes")
  }

  if (loading) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <Text color="gray.500">Loading...</Text>
      </Box>
    )
  }

  return (
    <Box minH="100vh" display="flex" flexDirection="column">
      <Box borderBottomWidth="1px" bg="white" p={3}>
        <Flex justify="space-between" align="center" maxW="1400px" mx="auto">
          <Flex align="center" gap={2}>
            <Button
              leftIcon={<ArrowBackIcon />}
              variant="outline"
              size="sm"
              onClick={() => router.push("/notes")}
            >
              Back
            </Button>
            <Select
              value={selectedTemplateId}
              onChange={(e) => handleTemplateSelect(e.target.value)}
              placeholder="Select Template"
              w="300px"
              size="sm"
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.templateName}
                </option>
              ))}
            </Select>
          </Flex>
          <Button
            colorScheme="blue"
            size="sm"
            onClick={handleSave}
            isDisabled={!selectedTemplate}
          >
            Save
          </Button>
        </Flex>
      </Box>

      <Box flex="1">
        {selectedTemplate ? (
          <NoteEditor
            template={selectedTemplate}
            formData={formData}
            onDataChange={handleDataChange}
            onSave={handleSave}
            versionHistory={[]}
            onVersionRestore={handleVersionRestore}
          />
        ) : (
          <Flex align="center" justify="center" h="full">
            <Text color="gray.500">Select a template to start</Text>
          </Flex>
        )}
      </Box>
    </Box>
  )
}
