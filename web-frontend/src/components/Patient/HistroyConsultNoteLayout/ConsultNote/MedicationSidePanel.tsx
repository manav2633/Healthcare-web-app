import React, { useState, useCallback } from 'react';
import {
  Box,
  Button,
  HStack,
  Text,
  Flex,
  IconButton,
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { X } from 'lucide-react';
import { CreateMedicineModal } from './CreateMedicineModal';
import { MedicationFormData, MedicationForm } from '@/components/common/MedicationForm';

interface MedicationSidePanelProps {
  isVisible: boolean;
  width: string;
  isResizing: boolean;
  medications: Array<{
    medicineName: string;
    form?: string;
    strength?: string;
    dosage: string;
    duration: string;
    medication_varient_id: number;
    medication_varient_key: string;
    composition_display?: string;
    form_id: number;
    strength_id: number;
    medicine_id: number;
    when?: string;
    remark?: string;
  }>;
  onMedicationsChange: (medications: any[]) => void;
  onClose: () => void;
  editingMedication?: {
    index: number;
    data: any;
  } | null;
}

export const MedicationSidePanel: React.FC<MedicationSidePanelProps> = ({
  isVisible,
  width,
  isResizing,
  medications,
  onMedicationsChange,
  onClose,
  editingMedication = null,
}) => {
  const toast = useToast();
  const { isOpen, onOpen, onClose: onModalClose } = useDisclosure();
  const formRef = React.useRef<{ submit: () => void }>(null);

  const isDuplicate = useCallback((medicationData: any, excludeIndex?: number) => {
    return medications.some((med, idx) => {
      if (excludeIndex !== undefined && idx === excludeIndex) return false;
      return (
        med?.medication_varient_id === medicationData.medication_varient_id &&
        med?.dosage === medicationData.dosage &&
        med?.when === medicationData.when
      );
    });
  }, [medications]);

  const handleSubmit = useCallback((data: MedicationFormData, selectedVariant: any, newMedicine: any) => {
    console.log('handleSubmit called in SidePanel', { data, selectedVariant, newMedicine, editingMedication });
    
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

    console.log('Created medicationData:', medicationData);

    if (editingMedication !== null) {
      console.log('Editing mode - index:', editingMedication.index);
      
      if (isDuplicate(medicationData, editingMedication.index)) {
        toast({
          title: "Duplicate Medication",
          description: "This medication with the same variant, dosage, and timing already exists.",
          status: "warning",
          duration: 3000,
          isClosable: true,
        });
        return;
      }

      const updatedMedicationData = editingMedication.data.templateId
        ? { ...medicationData, templateId: editingMedication.data.templateId }
        : medicationData;

      const updated = [...medications];
      updated[editingMedication.index] = updatedMedicationData;
      
      console.log('Updating medications:', updated);
      onMedicationsChange(updated);

      toast({
        title: "Medication Updated",
        description: "Medication has been updated successfully.",
        status: "success",
        duration: 2000,
        isClosable: true,
      });

      onClose();
    } else {
      console.log('Add mode');
      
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

      console.log('Adding medication to list');
      onMedicationsChange([...medications, medicationData]);

      toast({
        title: "Medication Added",
        description: "Medication has been added successfully.",
        status: "success",
        duration: 2000,
        isClosable: true,
      });

      onClose();
    }
  }, [medications, onMedicationsChange, isDuplicate, editingMedication, toast, onClose]);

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

    onMedicationsChange([...medications, medicationData]);

    toast({
      title: "Medication Added",
      description: "You can add another medication.",
      status: "success",
      duration: 2000,
      isClosable: true,
    });
  }, [medications, onMedicationsChange, isDuplicate, toast]);

  const handleCreateMedicine = useCallback((newlyCreated: any) => {
    onModalClose();
  }, [onModalClose]);

  if (!isVisible) return null;

  return (
    <>
      <Box 
        width={width} 
        bg="white" 
        borderRight="1px solid" 
        borderColor="gray.200" 
        display="flex" 
        flexDirection="column" 
        height="100%" 
        transition={isResizing ? 'none' : 'width 0.2s'} 
        overflow="hidden"
      >
        <Flex 
          pl={4} 
          pt={1} 
          pb={0} 
          borderBottom="1px solid" 
          borderColor="gray.200" 
          bg="white" 
          justify="space-between" 
          align="center"
        >
          <Text fontSize="lg" mb={1} fontWeight="semibold" color="gray.800">
            {editingMedication ? 'Edit Medication' : 'Add New Medication'}
          </Text>
          <IconButton 
            icon={<X size={20} />} 
            aria-label="Close" 
            size="sm" 
            variant="ghost" 
            onClick={onClose} 
            backgroundColor={'gray.100'} 
          />
        </Flex>

        <Box flex="1" overflowY="auto" pl={4} pr={4} pt={3} pb={0}>
          <MedicationForm
            formRef={formRef}
            onSubmit={handleSubmit}
            onAddMore={handleAddMore}
            editingData={editingMedication?.data}
            showAddMore={editingMedication === null}
            onCreateMedicineClick={onOpen}
          />
        </Box>

        <Box p={4} borderTop="1px solid" borderColor="gray.200" bg="gray.50">
          <HStack spacing={3} justify="flex-end">
            <Button
              colorScheme="green"
              onClick={() => formRef.current?.submit()}
              size="md"
              px={8}
            >
              {editingMedication ? 'Update' : 'Save'}
            </Button>
          </HStack>
        </Box>
      </Box>

      <CreateMedicineModal
        isOpen={isOpen}
        onClose={onModalClose}
        onSuccess={handleCreateMedicine}
        closeOnOverlayClick={false}
      />
    </>
  );
};