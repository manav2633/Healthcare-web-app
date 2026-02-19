import React from "react";
import {
  Box,
  VStack,
  Text,
  Card,
  CardBody,
  Grid,
  Divider,
  Badge,
  Avatar,
  HStack,
} from "@chakra-ui/react";
import { format } from "date-fns";


const parseDate = (dateInput: any): Date => {
  if (!dateInput) {
    return new Date();
  }


  if (dateInput instanceof Date) {
    return dateInput;
  }


  if (Array.isArray(dateInput) && dateInput.length >= 3) {

    return new Date(dateInput[0], dateInput[1] - 1, dateInput[2]);
  }


  const parsed = new Date(dateInput);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }


  return new Date();
};


const safeFormatDate = (dateInput: any, formatString: string): string => {
  try {
    const date = parseDate(dateInput);
    return format(date, formatString);
  } catch (error) {
    console.error("Error formatting date:", error, dateInput);
    return "Invalid Date";
  }
};

interface HistoryEntry {
  id: string;
  timestamp: string;
  createdBy: string;
  createdByName: string;
  role: string;
}

interface VitalsHistoryEntry extends HistoryEntry {
  bloodPressure?: string;
  pulseRate?: string;
  bloodSugar?: string;
  spo2?: string;
  temperature?: string;
  height?: string;
  weight?: string;
  respiratoryRate?: string;
}

interface PhysicalExamHistoryEntry extends HistoryEntry {
  physicalExamination: {
    [key: string]: {
      findings: {
        [key: string]: "normal" | "abnormal";
      };
    };
  };
}

interface InvestigationHistoryEntry extends HistoryEntry {
  investigations: Array<{
    id: number;
    investigationName: string;
    notes?: string;
    templateId: number;
  }>;
}

interface MedicationHistoryEntry extends HistoryEntry {
  medications: Array<{
    id: number;
    medicineName: string;
    dosage: string;
    duration: string;
    when?: string;
    route?: string;
    remark?: string;
    instructions?: string;
    templateId: number;
  }>;
}

interface AdviceHistoryEntry extends HistoryEntry {
  advice: Array<{
    id: number;
    adviceText: string;
    templateId: number;
  }>;
}

interface FollowUpHistoryEntry extends HistoryEntry {
  followUpPlan: {
    duration: string;
    customDuration: string;
    durationUnit: string;
    consultationMethod: string;
  };
}

interface IpdNoteHistoryEntry extends HistoryEntry {
  formData: Record<string, string>;
  templateId: string;
  templateName: string;
  templateContent: string;
}

interface DischargeHistoryEntry extends HistoryEntry {
  dischargeNote: {
    id: string;
    notes: string;
    disposition: string;
    dischargeDate: string;
    conditionAtDischarge: string;
    linesAndTubesRemoved: boolean;
  };
}

interface Note {
  drName: string;
  notes: {
    chiefComplaint?: string;
    clinicalSummary?: string;
    notesHistory?: IpdNoteHistoryEntry[];
    vitalsHistory?: VitalsHistoryEntry[];
    physicalExaminationHistory?: PhysicalExamHistoryEntry[];
    investigationsHistory?: InvestigationHistoryEntry[];
    medicationsHistory?: MedicationHistoryEntry[];
    adviceHistory?: AdviceHistoryEntry[];
    followUpPlanHistory?: FollowUpHistoryEntry[];
    dischargeHistory?: DischargeHistoryEntry[];
  };
  timestamp: string;
}

interface NoteViewProps {
  note: Note;
}

export const NoteView: React.FC<NoteViewProps> = ({ note }) => {
  console.log(note);


  const hasIpdNotes = note.notes.notesHistory && note.notes.notesHistory.length > 0;
  const hasDischargeHistory = note.notes.dischargeHistory && note.notes.dischargeHistory.length > 0;


  const hasVitals = note.notes.vitalsHistory && note.notes.vitalsHistory.length > 0;
  const hasPhysicalExam = note.notes.physicalExaminationHistory && note.notes.physicalExaminationHistory.length > 0;
  const hasInvestigations = note.notes.investigationsHistory && note.notes.investigationsHistory.length > 0;
  const hasMedications = note.notes.medicationsHistory && note.notes.medicationsHistory.length > 0;
  const hasAdvice = note.notes.adviceHistory && note.notes.adviceHistory.length > 0;
  const hasFollowUpPlan = note.notes.followUpPlanHistory && note.notes.followUpPlanHistory.length > 0;

  return (
    <Box bg="white" h="100%" display="flex" flexDirection="column" overflow="hidden">
      {/* <Box p={2} bg="teal.50" borderBottomWidth={1} borderColor="teal.100" flexShrink={0}>
        <HStack spacing={2}>
          <Avatar size="sm" name={note.drName} bg="teal.500" color="white" />
          <Box>
            <Text fontWeight="bold" fontSize="sm" color="gray.800">
              Dr. {note.drName}
            </Text>
            <Text fontSize="sm" color="gray.600">
              {safeFormatDate(note.timestamp, "MMM d, yyyy h:mm a")}
            </Text>
          </Box>
        </HStack>
      </Box> */}

      <Box flex={1} overflowY="auto">
        <VStack spacing={2} p={2} align="stretch">

          {note.notes.chiefComplaint && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" mb={1} fontSize="sm">
                  Chief Complaint
                </Text>
                <Text color="gray.800" fontSize="sm">{note.notes.chiefComplaint}</Text>
              </CardBody>
            </Card>
          )}


          {note.notes.clinicalSummary && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" mb={1} fontSize="sm">
                  Clinical Summary
                </Text>
                <Text color="gray.800" fontSize="sm">{note.notes.clinicalSummary}</Text>
              </CardBody>
            </Card>
          )}


          {hasIpdNotes && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  IPD Notes History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.notesHistory!.map((noteEntry: IpdNoteHistoryEntry, index: number) => (
                    <Box
                      key={noteEntry.id || index}
                      p={3}
                      bg={index === note.notes.notesHistory!.length - 1 ? "cyan.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.notesHistory!.length - 1 ? "cyan.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.notesHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Badge colorScheme="cyan" fontSize="xs">
                            {noteEntry.templateName}
                          </Badge>
                        </HStack>
                        <Text fontSize="xs" color="gray.600">
                          {safeFormatDate(noteEntry.timestamp, "MMM d, yyyy h:mm a")}
                        </Text>
                      </HStack>
                      {noteEntry.createdByName && (
                        <Badge colorScheme="blue" fontSize="2xs" mb={2}>
                          by {noteEntry.createdByName} ({noteEntry.role})
                        </Badge>
                      )}
                      <Box
                        p={3}
                        bg="white"
                        borderRadius="md"
                        borderWidth={1}
                        borderColor="gray.200"
                        maxH="400px"
                        overflowY="auto"
                      >
                        <Text
                          fontSize="xs"
                          whiteSpace="pre-wrap"
                          fontFamily="monospace"
                          color="gray.700"
                        >
                          {noteEntry.templateContent}
                        </Text>
                      </Box>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasDischargeHistory && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Discharge History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.dischargeHistory!.map((dischargeEntry: DischargeHistoryEntry, index: number) => (
                    <Box
                      key={dischargeEntry.id || index}
                      p={3}
                      bg={index === note.notes.dischargeHistory!.length - 1 ? "red.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.dischargeHistory!.length - 1 ? "red.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.dischargeHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(dischargeEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {dischargeEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {dischargeEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                        <Box>
                          <Text fontSize="xs" color="gray.500" mb={0.5}>
                            Discharge Date
                          </Text>
                          <Text fontWeight="semibold" fontSize="sm">
                            {safeFormatDate(dischargeEntry.dischargeNote.dischargeDate, "MMM d, yyyy h:mm a")}
                          </Text>
                        </Box>
                        <Box>
                          <Text fontSize="xs" color="gray.500" mb={0.5}>
                            Disposition
                          </Text>
                          <Badge colorScheme="purple" variant="subtle" fontSize="xs">
                            {dischargeEntry.dischargeNote.disposition}
                          </Badge>
                        </Box>
                        <Box>
                          <Text fontSize="xs" color="gray.500" mb={0.5}>
                            Condition at Discharge
                          </Text>
                          <Badge
                            colorScheme={
                              dischargeEntry.dischargeNote.conditionAtDischarge === "Improved" ? "green" :
                                dischargeEntry.dischargeNote.conditionAtDischarge === "Stable" ? "blue" :
                                  "orange"
                            }
                            variant="solid"
                            fontSize="xs"
                          >
                            {dischargeEntry.dischargeNote.conditionAtDischarge}
                          </Badge>
                        </Box>
                        <Box>
                          <Text fontSize="xs" color="gray.500" mb={0.5}>
                            Lines & Tubes Removed
                          </Text>
                          <Badge
                            colorScheme={dischargeEntry.dischargeNote.linesAndTubesRemoved ? "green" : "red"}
                            variant="outline"
                            fontSize="xs"
                          >
                            {dischargeEntry.dischargeNote.linesAndTubesRemoved ? "Yes" : "No"}
                          </Badge>
                        </Box>
                      </Grid>
                      {dischargeEntry.dischargeNote.notes && (
                        <Box mt={3}>
                          <Text fontSize="xs" color="gray.500" mb={1}>
                            Discharge Notes
                          </Text>
                          <Box p={2} bg="white" borderRadius="md" borderWidth={1} borderColor="gray.200">
                            <Text fontSize="sm" color="gray.800">
                              {dischargeEntry.dischargeNote.notes}
                            </Text>
                          </Box>
                        </Box>
                      )}
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasVitals && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Vital Signs History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.vitalsHistory!.map((vitalsEntry: VitalsHistoryEntry, index: number) => (
                    <Box
                      key={vitalsEntry.id || index}
                      p={3}
                      bg={index === note.notes.vitalsHistory!.length - 1 ? "teal.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.vitalsHistory!.length - 1 ? "teal.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.vitalsHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(vitalsEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {vitalsEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {vitalsEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <Grid
                        templateColumns="repeat(auto-fit, minmax(120px, 1fr))"
                        gap={2}
                      >
                        {Object.entries(vitalsEntry).map(([key, value]) =>
                          !['id', 'timestamp', 'createdBy', 'createdByName', 'role'].includes(key) && value ? (
                            <Box key={key}>
                              <Text fontSize="xs" color="gray.500" mb={0.5}>
                                {key === 'bloodPressure' ? 'BP' :
                                  key === 'pulseRate' ? 'Pulse' :
                                    key === 'bloodSugar' ? 'Sugar' :
                                      key === 'respiratoryRate' ? 'RR' :
                                        key.charAt(0).toUpperCase() + key.slice(1)}
                              </Text>
                              <Text fontWeight="semibold" fontSize="sm">{value}</Text>
                            </Box>
                          ) : null
                        )}
                      </Grid>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasPhysicalExam && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Physical Examination History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.physicalExaminationHistory!.map((examEntry: PhysicalExamHistoryEntry, index: number) => (
                    <Box
                      key={examEntry.id || index}
                      p={3}
                      bg={index === note.notes.physicalExaminationHistory!.length - 1 ? "teal.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.physicalExaminationHistory!.length - 1 ? "teal.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.physicalExaminationHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(examEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {examEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {examEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <VStack spacing={2} align="stretch">
                        {Object.entries(examEntry.physicalExamination).map(
                          ([system, data]) => (
                            <Box key={system}>
                              <Text fontWeight="medium" color="gray.700" mb={1} fontSize="xs">
                                {system.charAt(0).toUpperCase() + system.slice(1)}
                              </Text>
                              <Box pl={3}>
                                {Object.entries(data.findings).map(
                                  ([finding, status]) => (
                                    <HStack key={finding} spacing={2} mb={0.5}>
                                      <Badge
                                        colorScheme={
                                          status === "normal" ? "green" : "red"
                                        }
                                        fontSize="2xs"
                                      >
                                        {status}
                                      </Badge>
                                      <Text fontSize="xs">{finding}</Text>
                                    </HStack>
                                  )
                                )}
                              </Box>
                            </Box>
                          )
                        )}
                      </VStack>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasInvestigations && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Investigations History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.investigationsHistory!.map((invEntry: InvestigationHistoryEntry, index: number) => (
                    <Box
                      key={invEntry.id || index}
                      p={3}
                      bg={index === note.notes.investigationsHistory!.length - 1 ? "blue.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.investigationsHistory!.length - 1 ? "blue.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.investigationsHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(invEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {invEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {invEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <VStack spacing={1.5} align="stretch">
                        {invEntry.investigations.map((investigation, idx) => (
                          <HStack key={investigation.id || idx} spacing={2}>
                            <Badge colorScheme="blue" variant="subtle" fontSize="xs">
                              {investigation.investigationName}
                            </Badge>
                            {investigation.notes && (
                              <Text fontSize="xs" color="gray.600">
                                - {investigation.notes}
                              </Text>
                            )}
                          </HStack>
                        ))}
                      </VStack>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasMedications && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Medications History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.medicationsHistory!.map((medEntry: MedicationHistoryEntry, index: number) => (
                    <Box
                      key={medEntry.id || index}
                      p={3}
                      bg={index === note.notes.medicationsHistory!.length - 1 ? "purple.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.medicationsHistory!.length - 1 ? "purple.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.medicationsHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(medEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {medEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {medEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <VStack spacing={2} align="stretch">
                        {medEntry.medications.map((medication, idx) => (
                          <Box key={medication.id || idx} p={2} bg="white" borderRadius="md" borderWidth={1} borderColor="gray.200">
                            <HStack spacing={2} mb={1} flexWrap="wrap">
                              <Badge colorScheme="purple" fontSize="xs">
                                {medication.medicineName}
                              </Badge>
                              {medication.dosage && (
                                <Badge colorScheme="blue" variant="outline" fontSize="2xs">
                                  {medication.dosage}
                                </Badge>
                              )}
                              {medication.duration && (
                                <Badge colorScheme="green" variant="subtle" fontSize="2xs">
                                  {medication.duration}
                                </Badge>
                              )}
                              {medication.when && (
                                <Badge colorScheme="orange" variant="outline" fontSize="2xs">
                                  {medication.when}
                                </Badge>
                              )}
                            </HStack>
                            {(medication.route || medication.remark || medication.instructions) && (
                              <Text fontSize="xs" color="gray.600" pl={1}>
                                {medication.route && `Route: ${medication.route}`}
                                {medication.route && (medication.remark || medication.instructions) && " | "}
                                {medication.remark || medication.instructions}
                              </Text>
                            )}
                          </Box>
                        ))}
                      </VStack>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasAdvice && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Medical Advice History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.adviceHistory!.map((adviceEntry: AdviceHistoryEntry, index: number) => (
                    <Box
                      key={adviceEntry.id || index}
                      p={3}
                      bg={index === note.notes.adviceHistory!.length - 1 ? "orange.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.adviceHistory!.length - 1 ? "orange.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.adviceHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(adviceEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {adviceEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {adviceEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <VStack spacing={1.5} align="stretch">
                        {adviceEntry.advice.map((advice, idx) => (
                          <HStack key={advice.id || idx} spacing={2} align="start">
                            <Text fontSize="xs" color="gray.500" fontWeight="bold" mt={0.5}>
                              {idx + 1}.
                            </Text>
                            <Text fontSize="sm" color="gray.800">
                              {advice.adviceText}
                            </Text>
                          </HStack>
                        ))}
                      </VStack>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}


          {hasFollowUpPlan && (
            <Card size="sm">
              <CardBody p={3}>
                <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
                  Follow-up Plan History
                </Text>
                <VStack spacing={3} align="stretch">
                  {note.notes.followUpPlanHistory!.map((followUpEntry: FollowUpHistoryEntry, index: number) => (
                    <Box
                      key={followUpEntry.id || index}
                      p={3}
                      bg={index === note.notes.followUpPlanHistory!.length - 1 ? "green.50" : "gray.50"}
                      borderRadius="md"
                      borderWidth={1}
                      borderColor={index === note.notes.followUpPlanHistory!.length - 1 ? "green.200" : "gray.200"}
                    >
                      <HStack justify="space-between" mb={2}>
                        <HStack spacing={2}>
                          {index === note.notes.followUpPlanHistory!.length - 1 && (
                            <Badge colorScheme="green" fontSize="2xs">Latest</Badge>
                          )}
                          <Text fontSize="xs" color="gray.600">
                            {safeFormatDate(followUpEntry.timestamp, "MMM d, yyyy h:mm a")}
                          </Text>
                        </HStack>
                        {followUpEntry.createdByName && (
                          <Badge colorScheme="blue" fontSize="2xs">
                            by {followUpEntry.createdByName}
                          </Badge>
                        )}
                      </HStack>
                      <Grid templateColumns="repeat(2, 1fr)" gap={2}>
                        <Box>
                          <Text fontSize="xs" color="gray.500" mb={0.5}>
                            Duration
                          </Text>
                          <Badge colorScheme="green" variant="subtle" fontSize="xs">
                            {followUpEntry.followUpPlan.duration ||
                              `${followUpEntry.followUpPlan.customDuration} ${followUpEntry.followUpPlan.durationUnit}`}
                          </Badge>
                        </Box>
                        {followUpEntry.followUpPlan.consultationMethod && (
                          <Box>
                            <Text fontSize="xs" color="gray.500" mb={0.5}>
                              Method
                            </Text>
                            <Badge
                              colorScheme={
                                followUpEntry.followUpPlan.consultationMethod === "In Person"
                                  ? "orange"
                                  : followUpEntry.followUpPlan.consultationMethod === "Video Call"
                                    ? "cyan"
                                    : "purple"
                              }
                              variant="outline"
                              fontSize="xs"
                            >
                              {followUpEntry.followUpPlan.consultationMethod}
                            </Badge>
                          </Box>
                        )}
                      </Grid>
                    </Box>
                  ))}
                </VStack>
              </CardBody>
            </Card>
          )}
        </VStack>
      </Box>
    </Box>
  );
};
