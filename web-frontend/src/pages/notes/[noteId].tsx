import { useEffect, useState } from "react"
import { useRouter } from "next/router"
import { Box, Button, Flex, Text, Heading } from "@chakra-ui/react"
import { ArrowBackIcon } from "@chakra-ui/icons"
import { getNote, addNoteVersion } from "@/lib/note-storage"
import { getTemplate } from "@/lib/template-storage"
import NoteEditor from "@/components/NoteEditor"
import { useToast } from "@chakra-ui/react"
import type { Template } from "@/lib/types"

export default function EditNotePage() {
  const router = useRouter()
  const { noteId } = router.query
  const toast = useToast()
  const [note, setNote] = useState<any>(null)
  const [template, setTemplate] = useState<Template | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (noteId && typeof noteId === "string") {
      const n = getNote(noteId)
      if (n) {
        setNote(n)
        setFormData(n.consultationData)
        const t = getTemplate(n.templateId)
        if (t) {
          setTemplate(t)
        }
      }
      setLoading(false)
    }
  }, [noteId])

  const handleDataChange = (key: string, value: any) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleVersionRestore = (version: any) => {
    setFormData(version.data)
  }

  const handleSave = () => {
    if (!note || !template || typeof noteId !== "string") {
      toast({ title: "Error", description: "Note not found", status: "error" })
      return
    }

    const updatedNote = addNoteVersion(noteId, formData)
    if (updatedNote) {
      toast({ title: "Success", description: "Note updated successfully", status: "success" })
      router.push("/notes")
    }
  }

  if (loading) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <Text color="gray.500">Loading...</Text>
      </Box>
    )
  }

  if (!note || !template) {
    return (
      <Box minH="100vh" display="flex" flexDirection="column" alignItems="center" justifyContent="center" gap={2}>
        <Text color="gray.500">Note not found</Text>
        <Button
          leftIcon={<ArrowBackIcon />}
          variant="outline"
          size="sm"
          onClick={() => router.push("/notes")}
        >
          Back
        </Button>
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
            <Heading size="md">{template.templateName}</Heading>
          </Flex>
          <Button colorScheme="blue" size="sm" onClick={handleSave}>
            Update
          </Button>
        </Flex>
      </Box>

      <Box flex="1">
        <NoteEditor
          template={template}
          formData={formData}
          onDataChange={handleDataChange}
          onSave={handleSave}
          versionHistory={note.versionHistory || []}
          onVersionRestore={handleVersionRestore}
        />
      </Box>
    </Box>
  )
}
