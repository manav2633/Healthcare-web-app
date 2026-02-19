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
} from "@chakra-ui/react";
import { Menu } from "lucide-react";
import { NotesList } from "./NotesList";
import { NoteView } from "./NoteView";
import { useConsultationStore } from "@/stores/consultation-store";
import { fetcher } from "@/services/fetcher";

interface Note {
  drName: string;
  notes: {
    chiefComplaint?: string;
    clinicalSummary?: string;
    notesHistory?: any[];
    vitalsHistory?: any[];
    physicalExaminationHistory?: any[];
    investigationsHistory?: any[];
    medicationsHistory?: any[];
    adviceHistory?: any[];
    followUpPlanHistory?: any[];
    dischargeHistory?: any[];
  };
  timestamp: string;
}

interface NotesLayoutProps {
  onOpenAddForm?: () => void;
}

export const ConsultationNotesLayout: React.FC<NotesLayoutProps> = ({ onOpenAddForm }) => {
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string>("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();

  useEffect(() => {
    const fetchNotes = async () => {
      if (activePatient?.id) {
        setLoading(true);
        try {
          const response = await fetcher(
            {
              path: "/user/get-notes-by-patient",
            },
            {
              json: { patientId: activePatient.patientId },
            }
          );
          console.log("Fetched notes response:", response);

          const transformedNotes: Note[] = response.data.map((note: any) => {
            const getLatestTimestamp = () => {
              const timestamps = [
                ...(note.noteContent?.notesHistory || []).map((n: any) => n.timestamp),
                ...(note.noteContent?.vitalsHistory || []).map((v: any) => v.timestamp),
                ...(note.noteContent?.physicalExaminationHistory || []).map((p: any) => p.timestamp),
                ...(note.noteContent?.investigationsHistory || []).map((i: any) => i.timestamp),
                ...(note.noteContent?.medicationsHistory || []).map((m: any) => m.timestamp),
                ...(note.noteContent?.adviceHistory || []).map((a: any) => a.timestamp),
                ...(note.noteContent?.followUpPlanHistory || []).map((f: any) => f.timestamp),
                ...(note.noteContent?.dischargeHistory || []).map((d: any) => d.timestamp),
              ].filter(Boolean);

              // Return the latest timestamp (most recent)
              return timestamps.length > 0
                ? new Date(Math.max(...timestamps.map((ts) => new Date(ts).getTime()))).toISOString()
                : note.createdAt || new Date().toISOString();  // Fallback to note creation time if no timestamps
            };

            const getDoctorName = () => {
              const allHistories = [
                ...(note.noteContent?.notesHistory || []),
                ...(note.noteContent?.vitalsHistory || []),
                ...(note.noteContent?.physicalExaminationHistory || []),
                ...(note.noteContent?.investigationsHistory || []),
                ...(note.noteContent?.medicationsHistory || []),
                ...(note.noteContent?.adviceHistory || []),
                ...(note.noteContent?.followUpPlanHistory || []),
                ...(note.noteContent?.dischargeHistory || []),
              ];

              const latestEntry = allHistories
                .filter((h: any) => h.createdByName)
                .sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

              return latestEntry?.createdByName || "Doctor";
            };

            return {
              drName: getDoctorName(),
              notes: note.noteContent || {},
              timestamp: getLatestTimestamp(),
            };
          });

          // Sort notes by timestamp (latest first)
          transformedNotes.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

          setNotes(transformedNotes);

          if (transformedNotes.length > 0 && !selectedNote) {
            setSelectedNote(transformedNotes[0]); // Set the first note (latest)
            setSelectedNoteId("0");
          }
        } catch (error) {
          console.error("Error fetching notes:", error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchNotes();
  }, [activePatient?.id]);


  const isMobile = useBreakpointValue({ base: true, md: false });
  const sidebarWidth = "180px";

  const handleNoteSelect = (note: Note, index: number) => {
    setSelectedNote(note);
    setSelectedNoteId(index.toString());
    if (isMobile) {
      onClose();
    }
  };

  if (loading) {
    return (
      <Center h="100vh">
        <Spinner size="xl" />
      </Center>
    );
  }

  if (isMobile) {
    return (
      <Box p={0} h="100vh" bg="white" display="flex" flexDirection="column">
        <Flex borderBottomWidth={1} borderColor="gray.200" align="center">
          <IconButton
            icon={<Menu />}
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
              <NotesList
                notes={notes}
                selectedNoteId={selectedNoteId}
                onNoteSelect={handleNoteSelect}
                onOpenAddForm={onOpenAddForm}
              />
            </DrawerBody>
          </DrawerContent>
        </Drawer>

        <Box flex={1} overflow="hidden">
          {selectedNote && <NoteView note={selectedNote} />}
        </Box>
      </Box>
    );
  }

  return (
    <Flex h="100%" overflow="hidden">
      <Box w={sidebarWidth} borderRightWidth={1} borderColor="gray.200" overflow="hidden">
        <NotesList
          notes={notes}
          selectedNoteId={selectedNoteId}
          onNoteSelect={handleNoteSelect}
          onOpenAddForm={onOpenAddForm}
        />
      </Box>
      <Box flex={1} overflow="hidden">
        {selectedNote && <NoteView note={selectedNote} />}
      </Box>
    </Flex>
  );
};
