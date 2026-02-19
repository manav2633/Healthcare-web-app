import React from 'react';
import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  Tag,
  Text,
  VStack,
} from "@chakra-ui/react";
import { MdClose, MdDelete } from "react-icons/md";
import { MedicationData } from "../Medicine";

interface TemplateInfoPanelProps {
  isEditing: boolean;
  templateName: string;
  setTemplateName: (name: string) => void;
  medications: MedicationData[];
  setMedications: React.Dispatch<React.SetStateAction<MedicationData[]>>;
  onClose: () => void;
  onSave: () => void;
  editingMedicationIndex: number | null;
  setEditingMedicationIndex: (index: number | null) => void;
}

const TemplateInfoPanel: React.FC<TemplateInfoPanelProps> = ({
  isEditing,
  templateName,
  setTemplateName,
  medications,
  setMedications,
  onClose,
  onSave,
  editingMedicationIndex,
  setEditingMedicationIndex,
}) => {
  const handleDeleteMedication = (index: number) => {
    const updated = medications.filter((_, i) => i !== index);
    setMedications(updated);
  };

  const handleAddMedicationClick = () => {
    setEditingMedicationIndex(null);
  };

  return (
    <Box
      flex="0 0 35%"
      borderRight="1px solid"
      borderColor="gray.200"
      display="flex"
      flexDirection="column"
      height="100%"
    >
      <Flex
        p={4}
        borderBottom="1px solid"
        borderColor="gray.200"
        bg="white"
        justify="space-between"
        align="center"
      >
        <Text fontSize="lg" fontWeight="semibold" color="gray.800">
          {isEditing ? 'Edit Template' : 'Add Template'}
        </Text>
        <IconButton
          icon={<MdClose size={20} />}
          aria-label="Close"
          size="sm"
          variant="ghost"
          onClick={onClose}
        />
      </Flex>

      <Box flex="1" overflowY="auto" p={4}>
        <VStack spacing={4} align="stretch">
          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.700">
              Template Name <span style={{ color: "red" }}>*</span>
            </Text>
            <Input
              placeholder="Enter template name"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              size="md"
            />
          </Box>

          <Box>
            <HStack justify="space-between" mb={3}>
              <Text fontSize="sm" fontWeight="medium">
                Medications ({medications.length})
              </Text>
              <Button
                size="sm"
                colorScheme="teal"
                onClick={handleAddMedicationClick}
              >
                Add Medication
              </Button>
            </HStack>

            {medications.length === 0 ? (
              <Box
                p={6}
                textAlign="center"
                border="2px dashed"
                borderColor="gray.300"
                borderRadius="md"
                bg="gray.50"
              >
                <Text color="gray.500" fontSize="sm">
                  No medications added yet
                </Text>
              </Box>
            ) : (
              <VStack spacing={2} align="stretch">
                {medications.map((med, index) => (
                  <Box
                    key={index}
                    p={3}
                    border="1px solid"
                    borderColor={editingMedicationIndex === index ? "teal.400" : "gray.200"}
                    borderRadius="md"
                    bg={editingMedicationIndex === index ? "teal.50" : "white"}
                    cursor="pointer"
                    onClick={() => setEditingMedicationIndex(index)}
                  >
                    <Flex justify="space-between" align="start">
                      <VStack align="start" spacing={1} flex="1">
                        <Text fontWeight="bold" fontSize="sm">
                          {med.medicineName}
                        </Text>
                        {med.form && (
                          <Text fontSize="xs" color="gray.600">
                            {med.form}
                            {med.strength && ` • ${med.strength}`}
                          </Text>
                        )}
                        <HStack spacing={1} flexWrap="wrap">
                          <Tag size="sm" colorScheme="blue">
                            {med.dosage}
                          </Tag>
                          {med.duration && (
                            <Tag size="sm" colorScheme="green">
                              {med.duration}
                            </Tag>
                          )}
                          {med.when && (
                            <Tag size="sm" colorScheme="purple">
                              {med.when}
                            </Tag>
                          )}
                        </HStack>
                      </VStack>
                      <IconButton
                        size="sm"
                        icon={<MdDelete />}
                        aria-label="Delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteMedication(index);
                        }}
                        colorScheme="red"
                        variant="ghost"
                      />
                    </Flex>
                  </Box>
                ))}
              </VStack>
            )}
          </Box>
        </VStack>
      </Box>

      <Box p={4} borderTop="1px solid" borderColor="gray.200" bg="gray.50">
        <Button
          colorScheme="green"
          width="100%"
          onClick={onSave}
          isDisabled={!templateName.trim() || medications.length === 0}
        >
          {isEditing ? 'Update' : 'Save'} Template
        </Button>
      </Box>
    </Box>
  );
};

export default TemplateInfoPanel;