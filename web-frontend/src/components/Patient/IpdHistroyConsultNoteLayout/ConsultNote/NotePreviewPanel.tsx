import { Box, VStack, HStack, Heading, Button } from "@chakra-ui/react"
import { EditorContent, Editor } from "@tiptap/react"

interface NotePreviewPanelProps {
  editor: Editor | null
  selectedTemplateId: string
  onGeneratePdf: () => void
  onSave: () => void
}

export default function NotePreviewPanel({ editor, selectedTemplateId, onGeneratePdf, onSave }: NotePreviewPanelProps) {
  if (!selectedTemplateId) {
    return (
      <Box textAlign="center" color="gray.500" py={8}>
        Select a template from the right panel to begin
      </Box>
    )
  }

  return (
    <VStack spacing={2} align="stretch" h="full">
      <HStack justify="space-between">
        <Heading size="xs">Note Preview</Heading>
        <HStack spacing={1}>
          <Button size="xs" colorScheme="green" onClick={onSave}>
            Save
          </Button>
          <Button size="xs" colorScheme="blue" onClick={onGeneratePdf}>
            PDF
          </Button>
        </HStack>
      </HStack>
      <Box borderWidth={1} borderRadius="md" p={2} bg="white" flex={1} overflowY="auto">
        <EditorContent editor={editor} />
      </Box>
    </VStack>
  )
}
