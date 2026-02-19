import { Box, VStack, HStack, Text, IconButton, Card, CardBody } from "@chakra-ui/react";
import { X } from "lucide-react";
import { AddNoteForm } from "./AddNoteForm";
import { AddInvestigationForm } from "./AddInvestigationForm";
import { AddVitalsForm } from "./AddVitalsForm";
import { AddMedicationForm } from "./AddMedicationForm";
import { AddOrderForm } from "./AddOrderForm";
import { AddDischargeNoteForm } from "./AddDischargeNoteForm";
import { AddFollowupForm } from "./AddFollowupForm";
import { AddEmarForm } from "./AddEmarForm";
import { AddLabReportForm } from "./AddLabReportForm";
import IpdNotesPanel from "./IpdNotesPanel";
import NotePreviewPanel from "./NotePreviewPanel";
import { useUserStore, ROLE } from "@/stores/user-store";
import { useState } from "react";

interface IpdConsultationNoteProps {
  showHistoryPanel: boolean;
  panelWidthPercent: number;
  activeForm?: "note" | "investigation" | "vitals" | "medication" | "order" | "discharge" | "followup" | "emar" | "labreport" | "newnotes" | null;
  onCloseForm?: () => void;
  onFormSave?: () => void;
  patientId?: number;
  admissionId?: number;
  onOpenMedicationPanel?: () => void;
  medications?: any[];
  onMedicationsChange?: (medications: any[]) => void;
  onEditMedication?: (index: number, medication: any) => void;
  medicationRefreshTrigger?: number;
  onOpenMilestonePanel?: () => void;
  onOpenVaccinationPanel?: () => void;
  onNoteDataChange?: (data: any) => void;
}

export const IpdConsultationNote: React.FC<IpdConsultationNoteProps> = ({
  showHistoryPanel,
  panelWidthPercent,
  activeForm,
  onCloseForm,
  onFormSave,
  patientId,
  admissionId,
  onOpenMedicationPanel,
  medications = [],
  onMedicationsChange,
  onEditMedication,
  medicationRefreshTrigger,
  onNoteDataChange,
}) => {
  const user = useUserStore?.use?.user();
  const isNurse = user?.roles === ROLE.NURSE;
  const defaultForm = isNurse ? "vitals" : "order";

  const handleNoteDataChange = (editor: any, templateId: string, formData: Record<string, any>, generatePdf: () => void, saveNote: () => void) => {
    if (onNoteDataChange) {
      onNoteDataChange({
        editor,
        selectedTemplateId: templateId,
        onGeneratePdf: generatePdf,
        onSave: saveNote,
      })
    }
  }

  const getFormTitle = () => {
    const titles = {
      note: "Add Note",
      investigation: "Add Investigation",
      vitals: "Add Vitals",
      medication: "Add Medication",
      order: "Add Order",
      discharge: "Add Discharge Note",
      followup: "Add Follow-up Plan",
      emar: "Electronic Medication Administration (e-MAR)",
      labreport: "Lab Report Entry",
      newnotes: "Template Notes",
    };
    return titles[activeForm as keyof typeof titles] || (isNurse ? "Add Vitals" : "Add Order");
  };

  return (
    <Box
      flex={1}
      overflowX="hidden"
      overflowY="auto"
      bg="gray.50"
      position="relative"
    >
      {patientId && admissionId ? (
        <Box h="100%" p={4}>
          <Card h="100%">
            <CardBody h="100%">
              <VStack spacing={4} align="stretch" h="100%">
                <HStack justify="space-between" pb={2} borderBottomWidth={1} h="5%">
                  <Text fontSize="lg" fontWeight="bold" color="teal.700">
                    {getFormTitle()}
                  </Text>
                  <IconButton
                    aria-label="Close"
                    icon={<X size={20} />}
                    size="sm"
                    variant="ghost"
                    onClick={onCloseForm}
                  />
                </HStack>
                <Box flex={1} h="95%" overflowY="auto">
                    {activeForm === "note" && (
                      <AddNoteForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {activeForm === "investigation" && (
                      <AddInvestigationForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {(activeForm === "vitals" || (!activeForm && isNurse)) && (
                      <AddVitalsForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                        autoFillLatest={false}
                      />
                    )}
                    {activeForm === "medication" && (
                      <AddMedicationForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {(activeForm === "order" || (!activeForm && !isNurse)) && (
                      <AddOrderForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {activeForm === "discharge" && (
                      <AddDischargeNoteForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                        onOpenMedicationPanel={onOpenMedicationPanel}
                        medications={medications}
                        onMedicationsChange={onMedicationsChange}
                        onEditMedication={onEditMedication}
                        medicationRefreshTrigger={medicationRefreshTrigger}
                      />
                    )}
                    {activeForm === "followup" && (
                      <AddFollowupForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {activeForm === "emar" && (
                      <AddEmarForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {activeForm === "labreport" && (
                      <AddLabReportForm
                        patientId={patientId}
                        admissionId={admissionId}
                        onSave={onFormSave}
                        onCancel={onCloseForm}
                      />
                    )}
                    {activeForm === "newnotes" && (
                      <IpdNotesPanel
                        patientId={patientId}
                        admissionId={admissionId}
                        onNoteDataChange={handleNoteDataChange}
                      />
                    )}
                  </Box>
                </VStack>
              </CardBody>
            </Card>
        </Box>
      ) : (
        <Box
          h="100%"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <Text color="gray.400" fontSize="lg">
            Select an action from the history panel
          </Text>
        </Box>
      )}
    </Box>
  );
};

export default IpdConsultationNote;