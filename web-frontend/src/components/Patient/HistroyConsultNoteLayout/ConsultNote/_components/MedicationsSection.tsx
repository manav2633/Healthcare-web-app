// MedicationsSection.tsx
import React from "react";
import {
  Box,
  Card,
  CardBody,
  Flex,
  Text,
  Button,
  HStack,
  VStack,
  IconButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from "@chakra-ui/react";
import { Plus, X as CloseIcon, Edit2 } from "lucide-react";

interface Template {
  id: number;
  name: string;
}

interface Medication {
  medicineName: string;
  form?: string;
  strength?: string;
  dosage: string;
  duration: string;
  medication_varient_id: number;
  medication_varient_key: string;
  form_id: number;
  strength_id: number;
  medicine_id: number;
  composition_display?: string;
  when?: string;
  remark?: string;
  templateId?: number;
}

interface MedicationsSectionProps {
  medications: Medication[];
  templates: Template[];
  onTemplateSelect: (templateId: number) => void;
  onTemplateDeselect: (templateId: number) => void;
  isTemplateApplied: (templateId: number) => boolean;
  onAddMedication: () => void;
  onRemoveMedication: (index: number) => void;
  onEditMedication: (index: number) => void;
  isWideLayout?: boolean;
}

export const MedicationsSection: React.FC<MedicationsSectionProps> = ({
  medications,
  templates,
  onTemplateSelect,
  onTemplateDeselect,
  isTemplateApplied,
  onAddMedication,
  onRemoveMedication,
  onEditMedication,
  isWideLayout = false,
}) => {
  console.log('medications', medications);

  const renderMedicationList = () => (
    <VStack spacing={1} align="stretch">
      {medications.map((medication, index) => (
        <Flex
          key={index}
          bg="white"
          p={2}
          borderRadius="md"
          borderWidth={1}
          borderColor={medication.templateId ? "purple.200" : "gray.200"}
          align="flex-start"
          gap={2}
        >
          <VStack spacing={0.5} align="flex-start" flex={1}>
            {/* Row 1: Medicine Name + Composition/Form/Strength */}
            <Flex align="baseline" gap={2} wrap="wrap">
              <Text fontSize="sm" mb={0} fontWeight="bold" color="gray.800">
                {medication.medicineName}
              </Text>
              {medication.composition_display && (
                <Text mb={0} fontSize="xs" color="gray.600" fontWeight="medium">
                  ({medication.composition_display})
                </Text>
              )}
              {medication.form && medication.strength && (
                <Text mb={0} fontSize="xs" color="gray.600">
                  • {medication.form} • {medication.strength}
                </Text>
              )}
            </Flex>

            {/* Row 2: Dosage, Duration, When, Remark */}
            <Text mb={0} fontSize="xs" color="gray.700">
              {medication.dosage && (
                <>
                  Dosage: <Text mb={0} as="span" fontWeight="semibold">{medication.dosage}</Text>
                </>
              )}
              {medication.duration && (
                <>
                  {" • "}Duration: <Text mb={0} as="span" fontWeight="semibold">{medication.duration}</Text>
                </>
              )}
              {medication.when && (
                <>
                  {" • "}When: <Text mb={0} as="span" fontWeight="semibold">{medication.when}</Text>
                </>
              )}
              {medication.remark && (
                <>
                  {" • "}Remark: <Text mb={0} as="span" fontWeight="semibold">{medication.remark}</Text>
                </>
              )}
            </Text>
          </VStack>

          <HStack spacing={1}>
            <IconButton
              size="xs"
              icon={<Edit2 size={14} />}
              aria-label="Edit medication"
              variant="ghost"
              colorScheme="blue"
              onClick={() => onEditMedication(index)}
            />
            <IconButton
              size="xs"
              icon={<CloseIcon size={14} />}
              aria-label="Remove medication"
              variant="ghost"
              colorScheme="red"
              onClick={() => onRemoveMedication(index)}
            />
          </HStack>
        </Flex>
      ))}
    </VStack>
  );

  const renderEmptyState = () => (
    <Flex
      justify="center"
      align="center"
      direction="column"
      bg="white"
      borderRadius="md"
      borderWidth={2}
      borderStyle="dashed"
      borderColor="gray.300"
      py={8}
    >
      <Text fontSize="sm" color="gray.500">
        No medications added yet
      </Text>
    </Flex>
  );

  const renderHeader = () => (
    <Flex justify="space-between" align="center" mb={3}>
      <Text fontWeight="bold" fontSize="sm" color="green.600">
        Medications
      </Text>
      <HStack spacing={2}>
        <Menu>
          <MenuButton as={Button} size="xs" colorScheme="green" variant="outline">
            Add Template
          </MenuButton>
          <MenuList maxH="200px" overflowY="auto">
            {templates.map((template) => {
              const isApplied = isTemplateApplied(template.id);
              return (
                <MenuItem
                  key={template.id}
                  onClick={() => {
                    isApplied ? onTemplateDeselect(template.id) : onTemplateSelect(template.id);
                  }}
                  bg={isApplied ? "green.50" : undefined}
                  fontWeight={isApplied ? "bold" : "normal"}
                >
                  {isApplied && "✓ "} {template.name}
                </MenuItem>
              );
            })}
          </MenuList>
        </Menu>
        <Button size="xs" colorScheme="teal" leftIcon={<Plus size={14} />} onClick={onAddMedication}>
          Add Medicine
        </Button>
      </HStack>
    </Flex>
  );

  if (isWideLayout) {
    return (
      <Box padding={0} bg="transparent">
        <Card boxShadow="sm">
          <CardBody>
            {renderHeader()}
            {medications.length > 0 ? renderMedicationList() : renderEmptyState()}
          </CardBody>
        </Card>
      </Box>
    );
  }

  return (
    <Box padding="12px" borderWidth={1} borderRadius="md" bg="gray.50">
      {renderHeader()}
      {medications.length > 0 ? renderMedicationList() : renderEmptyState()}
    </Box>
  );
};