import React, { useState, useCallback } from 'react';
import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  Text,
  useToast,
  VStack,
  Divider,
  Tag,
  DrawerHeader,
  DrawerCloseButton,
  useDisclosure,
} from "@chakra-ui/react";
import { Plus } from 'lucide-react';
import { MdDelete } from "react-icons/md";
import { MedicationData } from "../Medicine";
import { CreateMedicineModal } from '@/components/Patient/HistroyConsultNoteLayout/ConsultNote/CreateMedicineModal';
import { MedicationForm, MedicationFormData } from '@/components/common/MedicationForm';

interface MedicationDrawerContentProps {
  isEditing: boolean;
  templateName: string;
  setTemplateName: (name: string) => void;
  medications: MedicationData[];
  setMedications: React.Dispatch<React.SetStateAction<MedicationData[]>>;
  onClose: () => void;
  onSave: () => void;
}

const MedicationDrawerContent: React.FC<MedicationDrawerContentProps> = ({
  isEditing,
  templateName,
  setTemplateName,
  medications,
  setMedications,
  onClose,
  onSave,
}) => {
  const toast = useToast();
  const { isOpen, onOpen, onClose: onModalClose } = useDisclosure();

  const isDuplicate = useCallback((medicationData: any) => {
    return medications.some((med) => {
      return (
        med.medication_varient_id === medicationData.medication_varient_id &&
        med.dosage === medicationData.dosage &&
        med.when === medicationData.when
      );
    });
  }, [medications]);

  const handleAddMore = useCallback((data: MedicationFormData, selectedVariant: any, newMedicine: any) => {
    const medicationData = {
      medicineName: data.medicineName,
      form: selectedVariant.form_name || '',
      strength: selectedVariant.strength_name || '',
      dosage: data.dosage,
      duration: data.duration || '',
      when: data.when,
      remark: data.remark || '',
      medication_varient_id: selectedVariant.medicine_variant_id,
      medication_varient_key: selectedVariant.medicine_variant_key || '',
      form_id: selectedVariant.form_id || 0,
      strength_id: selectedVariant.strength_id || 0,
      medicine_id: newMedicine.medicine_id || 0,
      composition_display: selectedVariant.composition_display || '',
    };

    if (isDuplicate(medicationData)) {
      toast({
        title: "Duplicate Medication",
        description: "This medication with the same variant, dosage, and timing already exists.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setMedications([...medications, medicationData]);

    toast({
      title: "Medication Added",
      description: "You can add another medication.",
      status: "success",
      duration: 2000,
      isClosable: true,
    });
  }, [medications, setMedications, isDuplicate, toast]);

  const handleDeleteMedication = (index: number) => {
    const updated = medications.filter((_, i) => i !== index);
    setMedications(updated);
    toast({
      title: "Success",
      description: "Medication removed",
      status: "success",
      duration: 2000,
      isClosable: true,
    });
  };

  const handleCreateMedicine = useCallback((newlyCreated: any) => {
    onModalClose();
  }, [onModalClose]);

  return (
    <>
      <Flex direction="column" height="100%">
        <DrawerHeader borderBottomWidth="1px" bg="white">
          <Flex justify="space-between" align="center">
            <Text fontSize="xl" fontWeight="bold" color="gray.800">
              {isEditing ? 'Edit Medicine Template' : 'Add Medicine Template'}
            </Text>
            <DrawerCloseButton position="relative" top="0" right="0" />
          </Flex>
        </DrawerHeader>

        <Box flex="1" overflowY="auto" p={6} bg="gray.50">
          <VStack spacing={4} align="stretch">
            <MedicationForm
              onSubmit={() => {}}
              onAddMore={handleAddMore}
              showAddMore={true}
              onCreateMedicineClick={onOpen}
            />

            {medications.length > 0 && (
              <>
                <Divider my={2} />
                <Box>
                  <Text fontSize="sm" fontWeight="semibold" mb={3} color="gray.700">
                    Added Medications ({medications.length})
                  </Text>
                  <VStack spacing={2} align="stretch">
                    {medications.map((med, index) => (
                      <Box
                        key={index}
                        p={3}
                        border="1px solid"
                        borderColor="gray.200"
                        borderRadius="md"
                        bg="white"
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
                            {med.remark && (
                              <Text fontSize="xs" color="gray.500" fontStyle="italic">
                                Note: {med.remark}
                              </Text>
                            )}
                          </VStack>
                          <IconButton
                            size="sm"
                            icon={<MdDelete />}
                            aria-label="Delete"
                            onClick={() => handleDeleteMedication(index)}
                            colorScheme="red"
                            variant="ghost"
                          />
                        </Flex>
                      </Box>
                    ))}
                  </VStack>
                </Box>
              </>
            )}
          </VStack>
        </Box>

        <Box p={4} borderTopWidth="1px" bg="white" boxShadow="md">
          <VStack spacing={3} align="stretch">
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
            <Button
              colorScheme="green"
              size="lg"
              onClick={onSave}
              isDisabled={!templateName.trim() || medications.length === 0}
              width="100%"
            >
              {isEditing ? 'Update Template' : 'Create Template'}
            </Button>
          </VStack>
        </Box>
      </Flex>

      <CreateMedicineModal
        isOpen={isOpen}
        onClose={onModalClose}
        onSuccess={handleCreateMedicine}
        closeOnOverlayClick={false}
      />
    </>
  );
};

export default MedicationDrawerContent;