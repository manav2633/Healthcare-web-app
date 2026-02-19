import { useEffect, useState } from "react"
import { useRouter } from "next/router"
import { Box, Button, Flex, Text, useToast } from "@chakra-ui/react"
import { ArrowBackIcon } from "@chakra-ui/icons"
import { templateApi } from "@/services/template-api"
import TemplateBuilder from "@/components/TemplateBuilder"
import type { Template } from "@/lib/types"

export default function EditTemplatePage() {
  const router = useRouter()
  const { templateId } = router.query
  const toast = useToast()
  const [template, setTemplate] = useState<Template | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadTemplate = async () => {
      if (templateId && typeof templateId === "string") {
        try {
          const data = await templateApi.view(Number(templateId))
          setTemplate(data)
        } catch (error) {
          toast({ title: "Error", description: "Failed to load template", status: "error" })
        } finally {
          setLoading(false)
        }
      }
    }
    loadTemplate()
  }, [templateId])

  const handleSave = async (savedTemplate: Template) => {
    try {
      const result = await templateApi.save({
        id: Number(templateId),
        templateName: savedTemplate.templateName,
        templateDescription: savedTemplate.templateDescription,
        templateType: savedTemplate.templateType,
        templateContent: savedTemplate.templateContent,
        groups: savedTemplate.groups,
        versionHistory: savedTemplate.versionHistory || [],
        status: savedTemplate.status || "active",
      })
      toast({ title: "Success", description: "Template updated successfully", status: "success" })
      router.push("/templates")
    } catch (error) {
      toast({ title: "Error", description: "Failed to update template", status: "error" })
    }
  }

  const handleCancel = () => {
    router.push("/templates")
  }

  if (loading) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <Text color="gray.500">Loading template...</Text>
      </Box>
    )
  }

  if (!template) {
    return (
      <Box minH="100vh" display="flex" flexDirection="column" alignItems="center" justifyContent="center" gap={4}>
        <Text color="gray.500">Template not found</Text>
        <Button
          leftIcon={<ArrowBackIcon />}
          variant="outline"
          onClick={() => router.push("/templates")}
        >
          Back to Templates
        </Button>
      </Box>
    )
  }

  return (
    <TemplateBuilder
      template={template}
      onSave={handleSave}
      onCancel={handleCancel}
    />
  )
}
