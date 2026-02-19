import { useState, useEffect } from "react"
import { useRouter } from "next/router"
import { Box, Button, Heading, Text, VStack, HStack, IconButton, Flex, useToast } from "@chakra-ui/react"
import { AddIcon, EditIcon, DeleteIcon } from "@chakra-ui/icons"
import Layout from "@/components/Layout"
import { templateApi } from "@/services/template-api"

export default function TemplatesPage() {
  const router = useRouter()
  const toast = useToast()
  const [templates, setTemplates] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadTemplates = async () => {
    try {
      setLoading(true)
      const data = await templateApi.list()
      setTemplates(Array.isArray(data) ? data : [])
    } catch (error) {
      toast({ title: "Error", description: "Failed to load templates", status: "error" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTemplates()
  }, [])

  const handleDelete = async (templateId: number) => {
    if (confirm("Are you sure you want to delete this template?")) {
      try {
        await templateApi.delete(templateId)
        toast({ title: "Success", description: "Template deleted successfully", status: "success" })
        loadTemplates()
      } catch (error) {
        toast({ title: "Error", description: "Failed to delete template", status: "error" })
      }
    }
  }

  if (loading) return <Layout><Box p={4}>Loading...</Box></Layout>

  return (
    <Box p={6} maxW="1200px" mx="auto">
      <Flex justify="space-between" align="center" mb={8}>
        <Box>
          <Heading size="lg" mb={1}>Templates</Heading>
          <Text fontSize="sm" color="gray.600">Manage consultation note templates</Text>
        </Box>
        <Button
          leftIcon={<AddIcon />}
          colorScheme="blue"
          onClick={() => router.push("/templates/create")}
        >
          Create Template
        </Button>
      </Flex>

      {templates.length === 0 ? (
        <Box textAlign="center" py={12}>
          <Text color="gray.500" mb={4}>No templates yet. Create one to get started.</Text>
        </Box>
      ) : (
        <VStack spacing={4} align="stretch">
          {templates.map((template) => {
            return (
              <Box
                key={template.id}
                borderWidth="1px"
                borderRadius="lg"
                p={4}
                _hover={{ bg: "gray.50" }}
                transition="background 0.2s"
              >
                <Flex justify="space-between" align="start">
                  <Box flex="1">
                    <Heading size="md" mb={1}>{template.templateName}</Heading>
                    {template.templateDescription && (
                      <Text fontSize="sm" color="gray.600" mb={2}>{template.templateDescription}</Text>
                    )}
                    <HStack spacing={4} fontSize="xs" color="gray.500">
                      <Text>{template.versionHistoryCount} version{template.versionHistoryCount !== 1 ? "s" : ""}</Text>
                      <Text>Type: {template.templateType || "normal"}</Text>
                      <Text>Status: {template.status || "active"}</Text>
                    </HStack>
                  </Box>
                  <HStack spacing={2}>
                    <Button
                      size="sm"
                      leftIcon={<EditIcon />}
                      variant="outline"
                      onClick={() => router.push(`/templates/${template.id}`)}
                    >
                      Edit
                    </Button>
                    <IconButton
                      size="sm"
                      icon={<DeleteIcon />}
                      aria-label="Delete"
                      variant="outline"
                      colorScheme="red"
                      onClick={() => handleDelete(template.id)}
                    />
                  </HStack>
                </Flex>
              </Box>
            )
          })}
        </VStack>
      )}
    </Box>
  )
}
