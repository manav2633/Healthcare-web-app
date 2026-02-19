import React from 'react';
import { Box } from "@chakra-ui/react";
import { MedicationData } from "../Medicine";
import MedicationFormPanel from './MedicationFormPanel';
import TemplateInfoPanel from './TemplateInfoPanel';

interface TemplateSidePanelProps {
  isEditing: boolean;
  templateName: string;
  setTemplateName: (name: string) => void;
  medications: MedicationData[];
  setMedications: React.Dispatch<React.SetStateAction<MedicationData[]>>;
  onClose: () => void;
  onSave: () => void;
}

const TemplateSidePanel: React.FC<TemplateSidePanelProps> = ({
  isEditing,
  templateName,
  setTemplateName,
  medications,
  setMedications,
  onClose,
  onSave,
}) => {
  const [editingMedicationIndex, setEditingMedicationIndex] = React.useState<number | null>(null);

  return (
    <Box width="100%" height="100%" bg="white" display="flex" flexDirection="row" overflow="hidden">
      <TemplateInfoPanel
        isEditing={isEditing}
        templateName={templateName}
        setTemplateName={setTemplateName}
        medications={medications}
        setMedications={setMedications}
        onClose={onClose}
        onSave={onSave}
        editingMedicationIndex={editingMedicationIndex}
        setEditingMedicationIndex={setEditingMedicationIndex}
      />

      <MedicationFormPanel
        medications={medications}
        setMedications={setMedications}
        editingMedicationIndex={editingMedicationIndex}
        setEditingMedicationIndex={setEditingMedicationIndex}
      />
    </Box>
  );
};

export default TemplateSidePanel;