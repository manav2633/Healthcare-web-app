import { useState, useEffect } from "react"
import { useRouter } from "next/router"
import { Box, Button, Heading, Text, VStack, HStack, IconButton, Flex } from "@chakra-ui/react"
import { AddIcon, EditIcon, DeleteIcon } from "@chakra-ui/icons"
import Layout from "@/components/Layout"
import { getNotes, inactivateNote } from "@/lib/note-storage"
import { formatDateTime } from "@/lib/date-utils"

export default function NotesPage() {
  const router = useRouter()
  const [notes, setNotes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setNotes(getNotes().filter((n: any) => n.isActive !== false))
    setLoading(false)
  }, [])

  const handleInactivate = (noteId: string) => {
    if (confirm("Are you sure you want to delete this note? (It will be marked as inactive)")) {
      inactivateNote(noteId)
      setNotes(getNotes().filter((n: any) => n.isActive !== false))
    }
  }

  if (loading) return <Layout><Box p={4}>Loading...</Box></Layout>

  return (
      <Box p={6} maxW="1200px" mx="auto">
        <Flex justify="space-between" align="center" mb={8}>
          <Box>
            <Heading size="lg" mb={1}>Consultation Notes</Heading>
            <Text fontSize="sm" color="gray.600">View and manage consultation notes</Text>
          </Box>
          <Button
            leftIcon={<AddIcon />}
            colorScheme="blue"
            onClick={() => router.push("/notes/create")}
          >
            New Note
          </Button>
        </Flex>

        {notes.length === 0 ? (
          <Box textAlign="center" py={12}>
            <Text color="gray.500" mb={4}>No notes yet. Create one to get started.</Text>
          </Box>
        ) : (
          <VStack spacing={4} align="stretch">
            {notes.map((note) => {
              const versionCount = note.versionHistory?.length || 0
              const createdDate = formatDateTime(note.createdAt)
              const updatedDate = formatDateTime(note.updatedAt)

              return (
                <Box
                  key={note.id}
                  borderWidth="1px"
                  borderRadius="lg"
                  p={4}
                  _hover={{ bg: "gray.50" }}
                  transition="background 0.2s"
                >
                  <Flex justify="space-between" align="start">
                    <Box flex="1">
                      <Heading size="md" mb={2}>{note.templateName}</Heading>
                      <HStack spacing={4} fontSize="xs" color="gray.500">
                        <Text>Created: {createdDate}</Text>
                        <Text>Updated: {updatedDate}</Text>
                        <Text>Versions: {versionCount}</Text>
                      </HStack>
                    </Box>
                    <HStack spacing={2}>
                      <Button
                        size="sm"
                        leftIcon={<EditIcon />}
                        variant="outline"
                        onClick={() => router.push(`/notes/${note.id}`)}
                      >
                        Edit
                      </Button>
                      <IconButton
                        size="sm"
                        icon={<DeleteIcon />}
                        aria-label="Delete"
                        variant="outline"
                        colorScheme="red"
                        onClick={() => handleInactivate(note.id)}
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
