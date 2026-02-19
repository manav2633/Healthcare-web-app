import React from "react";
import {
  VStack,
  Box,
  Text,
  Card,
  CardBody,
  Avatar,
  HStack,
  Badge,
  Button,
} from "@chakra-ui/react";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import { useUserStore, ROLE } from "@/stores/user-store";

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

interface NotesListProps {
  notes: Note[];
  selectedNoteId?: string;
  onNoteSelect: (note: Note, index: number) => void;
  onOpenAddForm?: () => void;
}

export const NotesList: React.FC<NotesListProps> = ({
  notes,
  selectedNoteId,
  onNoteSelect,
  onOpenAddForm,
}) => {
  const user = useUserStore?.use?.user();
  const isDoctor = user?.roles === ROLE.DOCTOR;

  return (
    <VStack
      spacing={1}
      align="stretch"
      p={1}
      bg="gray.50"
      h="100%"
      overflowY="auto"
    >
      {/* {isDoctor && (
        <Button
          leftIcon={<Plus size={16} />}
          colorScheme="teal"
          size="sm"
          onClick={onOpenAddForm}
          width="100%"
        >
          Add Note
        </Button>
      )} */}

      {notes?.map((note, index) => (
        <Card
          key={index}
          cursor="pointer"
          onClick={() => onNoteSelect(note, index)}
          bg={selectedNoteId === index.toString() ? "teal.50" : "white"}
          borderWidth={1}
          borderColor={
            selectedNoteId === index.toString() ? "teal.200" : "gray.200"
          }
          _hover={{ bg: "teal.50" }}
          boxShadow="sm"
          size="sm"
        >
          <CardBody py={1.5} px={2}>
            <HStack spacing={1.5}>
              <Avatar
                size="2xs"
                name={note?.drName}
                bg="teal.500"
                color="white"
              />
              <Box flex={1} minW={0}>
                <Text
                  fontWeight="bold"
                  fontSize="2xs"
                  color="gray.700"
                  noOfLines={1}
                  mb={0}
                >
                  Dr. {note?.drName}
                </Text>
                <Text fontSize="2xs" color="gray.500" noOfLines={1}>
                  {/* TODO - format this according timestamp */}
                  {/* {note?.timestamp && format(new Date(note?.timestamp), "MMM d, yy")} */}
                </Text>
              </Box>
            </HStack>
          </CardBody>
        </Card>
      ))}
    </VStack>
  );
};
