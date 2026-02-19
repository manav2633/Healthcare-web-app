import React, { useState, useEffect } from "react";
import {
  Box,
  Flex,
  IconButton,
  useBreakpointValue,
  Drawer,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  DrawerBody,
  useDisclosure,
  Spinner,
  Center,
  VStack,
  Text,
  Button,
  Badge,
  HStack,
} from "@chakra-ui/react";
import { Menu, Plus } from "lucide-react";
import { useConsultationStore } from "@/stores/consultation-store";
import { fetcher } from "@/services/fetcher";
import { useUserStore, ROLE } from "@/stores/user-store";
import { format } from "date-fns";

// Helper to safely format date
const safeFormatDate = (dateString: string, formatStr: string) => {
  try {
    return format(new Date(dateString), formatStr);
  } catch {
    return "Invalid date";
  }
};

// Each item = one notesHistory entry
interface IpdNoteEntry {
  id: string;
  createdByName: string;
  templateName: string;
  templateContent: string;
  timestamp: string;
}

interface NotesLayoutProps {
  onOpenAddForm?: () => void;
}

export const NotesLayout: React.FC<NotesLayoutProps> = ({ onOpenAddForm }) => {
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const [notes, setNotes] = useState<IpdNoteEntry[]>([]);
  const [selectedIpdNoteIdx, setSelectedIpdNoteIdx] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const user = useUserStore?.use?.user();

  const isDoctor = user?.roles === ROLE.DOCTOR;

  useEffect(() => {
    const fetchNotes = async () => {
      if (!activePatient?.patientId) return;

      setLoading(true);
      try {
        const response = await fetcher(
          { path: "/user/get-notes-by-patient" },
          { json: { patientId: activePatient.patientId } }
        );

        const flattened: IpdNoteEntry[] = [];

        response.data.forEach((note: any) => {
          const noteContent = note.noteContent || {};
          const notesHistory = noteContent.notesHistory || [];
          notesHistory.forEach((entry: any) => {
            flattened.push({
              id: entry.id || Math.random().toString(),
              createdByName: entry.createdByName || "Doctor",
              templateName: entry.templateName || "IPD Note",
              templateContent: entry.templateContent || "",
              timestamp: entry.timestamp || note.createdAt || new Date().toISOString(),
            });
          });
        });

        // Sort by timestamp (latest first)
        flattened.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        setNotes(flattened);

        if (flattened.length > 0) {
          setSelectedIpdNoteIdx(0);
        }
      } catch (error) {
        console.error("Error fetching notes:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotes();
  }, [activePatient?.patientId]);

  const isMobile = useBreakpointValue({ base: true, md: false });
  const sidebarWidth = "180px";

  const handleSelect = (idx: number) => {
    setSelectedIpdNoteIdx(idx);
    if (isMobile) onClose();
  };

  if (loading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  // --- Left Panel: Notes List with Header ---
  const NotesList = () => (
    <VStack spacing={2} align="stretch" p={2} bg="gray.50" h="100%" overflowY="auto">
      {isDoctor && (
        <Button
          leftIcon={<Plus size={14} />}
          size="xs"
          bg="#0d9488"
          onClick={onOpenAddForm}
          width="100%"
          mb={1}
        >
          Add Note
        </Button>
      )}

      {notes.length === 0 ? (
        <Text fontSize="xs" color="gray.500" textAlign="center" mt={2}>
          No notes yet
        </Text>
      ) : (
        notes.map((noteEntry, idx) => (
          <Box
            key={noteEntry.id || idx}
            cursor="pointer"
            bg={selectedIpdNoteIdx === idx ? "cyan.100" : "transparent"}
            borderRadius="md"
            p={0.5}
            mb={0.25}
            minH="24px"
            borderWidth={selectedIpdNoteIdx === idx ? 2 : 1}
            borderColor={selectedIpdNoteIdx === idx ? "cyan.400" : "cyan.100"}
            boxShadow={selectedIpdNoteIdx === idx ? "md" : "none"}
            onClick={() => handleSelect(idx)}
            transition="all 0.2s"
            display="flex"
            flexDirection="column"
            justifyContent="center"
          >
            <Text fontWeight="bold" fontSize="10px" color="cyan.700" mb={0.25} noOfLines={1}>
              {noteEntry.templateName}
            </Text>
            <Text fontSize="9px" color="gray.600" mb={0} noOfLines={1}>
              Dr. {noteEntry.createdByName}
            </Text>

            <HStack align="center" w="100%">
              <Badge
                colorScheme="blue"
                fontSize="6px"
                w="100%"
                display="flex"
                alignItems="center"
                gap={2}
              >
                {idx === 0 ? <span>Latest</span> : <span />}
                <span style={{ marginLeft: "auto", textAlign: "right" }}>
                  {safeFormatDate(noteEntry.timestamp, "MMM d, yyyy h:mm a")}
                </span>
              </Badge>
            </HStack>
          </Box>
        ))
      )}
    </VStack >
  );

  // --- Right Panel: Note View ---
  const NoteView = () => {
    if (notes.length === 0) return null;
    const note = notes[selectedIpdNoteIdx];
    return (
      <Box bg="white" h="100%" p={4} overflowY="auto">
        <VStack spacing={3} align="stretch">
          <Box>
            {user?.tenantName && (
              <Text
                fontSize="md"
                fontWeight="bold"
                color="gray.600"
                textAlign="center"
                textTransform="uppercase"
                letterSpacing="wider"
                mb={1}
              >
                {user.tenantName}
              </Text>
            )}
            <Text textAlign="center"
              fontWeight="bold" fontSize="xs" borderBottom={'2px'} color="cyan.700" mb={1}>
              {note.templateName}
            </Text>
            <Text whiteSpace="pre-wrap" fontFamily="monospace" fontSize="sm" color="gray.800" mb={2}>
              {note.templateContent}
            </Text>
            <Text fontSize="xs" textAlign="right" color="gray.500" mt={2}>
              {safeFormatDate(note.timestamp, "MMM d, yyyy h:mm a")} • Dr. {note.createdByName}
            </Text>
          </Box>
        </VStack>
      </Box>
    );
  };

  // --- Mobile Layout ---
  if (isMobile) {
    return (
      <Box p={0} h="100vh" bg="white" display="flex" flexDirection="column">
        <Flex borderBottomWidth={1} borderColor="gray.200" align="center" px={2} py={1}>
          <IconButton
            icon={<Menu size={16} />}
            aria-label="Open notes list"
            onClick={onOpen}
            variant="ghost"
            size="sm"
          />

        </Flex>

        <Drawer isOpen={isOpen} placement="left" onClose={onClose}>
          <DrawerOverlay />
          <DrawerContent maxW={sidebarWidth}>
            <DrawerCloseButton />
            <DrawerBody p={0}>
              <NotesList />
            </DrawerBody>
          </DrawerContent>
        </Drawer>

        <Box flex={1} overflow="hidden">
          <NoteView />
        </Box>
      </Box>
    );
  }

  // --- Desktop Layout ---
  return (
    <Flex h="100%" overflow="hidden">
      <Box w={sidebarWidth} borderRightWidth={1} borderColor="gray.200" overflow="hidden">
        <NotesList />
      </Box>
      <Box flex={1} overflow="hidden">
        <NoteView />
      </Box>
    </Flex>
  );
};