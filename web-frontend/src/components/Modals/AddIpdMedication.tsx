import { fetcher } from "@/services/fetcher";
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  HStack,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  VStack,
  Text,
  Wrap,
  WrapItem,
  Textarea,
} from "@chakra-ui/react";
import React, { useState } from "react";
import { toast } from "react-toastify";
import AsyncSelect from "react-select/async";

interface AddIpdMedicationProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: number;
  admissionId: number;
  onSave?: () => void;
}

const dosageOptions = [
  "1-0-0",
  "0-1-0",
  "0-0-1",
  "1-0-1",
  "1-1-1",
  "Custom",
  "Syrup",
];

const durationUnits = ["Days", "Weeks", "Months"];

const whenToTakeOptions = ["Before Food", "After Food", "Custom"];

export const AddIpdMedication: React.FC<AddIpdMedicationProps> = ({
  isOpen,
  onClose,
  patientId,
  admissionId,
  onSave,
}) => {
  const [selectedMedicine, setSelectedMedicine] = useState<any>(null);
  const [dosage, setDosage] = useState("1-0-1");
  const [customDosage, setCustomDosage] = useState("");
  const [duration, setDuration] = useState("7");
  const [durationUnit, setDurationUnit] = useState("Days");
  const [whenToTake, setWhenToTake] = useState("After Food");
  const [customWhen, setCustomWhen] = useState("");
  const [remark, setRemark] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadMedicines = async (inputText: string) => {
    try {
      const response = await fetcher(
        { path: "/user/medicines" },
        {
          json: {
            keywords: inputText,
          },
        }
      );
      return response.data || [];
    } catch (error) {
      console.error("Error loading medicines:", error);
      return [];
    }
  };

  const calculateEndDate = () => {
    const startDate = new Date();
    const endDate = new Date(startDate);
    const durationValue = parseInt(duration) || 1;

    switch (durationUnit) {
      case "Days":
        endDate.setDate(endDate.getDate() + durationValue);
        break;
      case "Weeks":
        endDate.setDate(endDate.getDate() + durationValue * 7);
        break;
      case "Months":
        endDate.setMonth(endDate.getMonth() + durationValue);
        break;
    }

    return endDate;
  };

  const handleSubmit = async () => {
    if (!selectedMedicine?.label) {
      toast.error("Please select a medicine");
      return;
    }

    const finalDosage = dosage === "Custom" ? customDosage : dosage;
    const finalWhen = whenToTake === "Custom" ? customWhen : whenToTake;

    if (!finalDosage.trim()) {
      toast.error("Please enter dosage");
      return;
    }

    const startDate = new Date();
    const endDate = calculateEndDate();

    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = endDate.toISOString().split("T")[0];

    setIsSubmitting(true);

    try {
      const response = await fetcher(
        { path: "/user/add-ipd-medication" },
        {
          json: {
            patientId,
            admissionId,
            medication: {
              medicineName: selectedMedicine.label,
              dosage: finalDosage,
              duration: `${duration} ${durationUnit}`,
              whenToTake: finalWhen,
              remark: remark.trim(),
              startDate: startDateStr,
              endDate: endDateStr,
            },
          },
        }
      );

      if (response.success) {
        toast.success("Medication added successfully");
        handleReset();
        onClose();
        if (onSave) onSave();
      } else {
        throw new Error(response.message || "Failed to add medication");
      }
    } catch (error: any) {
      console.error("Error adding medication:", error);
      toast.error(error.message || "Error adding medication");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedMedicine(null);
    setDosage("1-0-1");
    setCustomDosage("");
    setDuration("7");
    setDurationUnit("Days");
    setWhenToTake("After Food");
    setCustomWhen("");
    setRemark("");
  };

  const handleCancel = () => {
    handleReset();
    onClose();
  };

  const startDateStr = new Date().toISOString().split("T")[0];
  const endDateStr = calculateEndDate().toISOString().split("T")[0];

  return (
    <Modal isOpen={isOpen} onClose={handleCancel} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Add Medication</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing={5} align="stretch">
            
            <FormControl>
              <FormLabel fontSize="sm" fontWeight="semibold">
                Select Medicine
              </FormLabel>
              <AsyncSelect
                cacheOptions
                loadOptions={loadMedicines}
                defaultOptions
                onChange={(selected) => setSelectedMedicine(selected)}
                value={selectedMedicine}
                placeholder="Type to search medicine..."
                isClearable
              />
            </FormControl>

            
            {selectedMedicine && (
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="semibold">
                  Medicine Dose
                </FormLabel>
                <Wrap spacing={3}>
                  {dosageOptions.map((dose) => (
                    <WrapItem key={dose}>
                      <Button
                        size="md"
                        variant={dosage === dose ? "solid" : "outline"}
                        colorScheme={dosage === dose ? "teal" : "gray"}
                        onClick={() => setDosage(dose)}
                        fontWeight="medium"
                      >
                        {dose}
                      </Button>
                    </WrapItem>
                  ))}
                </Wrap>
                {dosage === "Custom" && (
                  <Input
                    mt={3}
                    placeholder="Enter custom dosage (e.g., 2-1-2)"
                    value={customDosage}
                    onChange={(e) => setCustomDosage(e.target.value)}
                  />
                )}
              </FormControl>
            )}

            
            {selectedMedicine && (
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="semibold">
                  Duration
                </FormLabel>
                <HStack spacing={3}>
                  <Input
                    type="number"
                    min="1"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    size="md"
                    width="120px"
                  />
                  <Wrap spacing={3}>
                    {durationUnits.map((unit) => (
                      <WrapItem key={unit}>
                        <Button
                          size="md"
                          variant={durationUnit === unit ? "solid" : "outline"}
                          colorScheme={durationUnit === unit ? "teal" : "gray"}
                          onClick={() => setDurationUnit(unit)}
                          fontWeight="medium"
                        >
                          {unit}
                        </Button>
                      </WrapItem>
                    ))}
                  </Wrap>
                </HStack>
              </FormControl>
            )}

            
            {selectedMedicine && (
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="semibold">
                  When to Take
                </FormLabel>
                <Wrap spacing={3}>
                  {whenToTakeOptions.map((when) => (
                    <WrapItem key={when}>
                      <Button
                        size="md"
                        variant={whenToTake === when ? "solid" : "outline"}
                        colorScheme={whenToTake === when ? "teal" : "gray"}
                        onClick={() => setWhenToTake(when)}
                        fontWeight="medium"
                      >
                        {when}
                      </Button>
                    </WrapItem>
                  ))}
                </Wrap>
                {whenToTake === "Custom" && (
                  <Input
                    mt={3}
                    placeholder="Enter custom timing"
                    value={customWhen}
                    onChange={(e) => setCustomWhen(e.target.value)}
                  />
                )}
              </FormControl>
            )}

            
            {selectedMedicine && (
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="semibold">
                  Remark (Optional)
                </FormLabel>
                <Textarea
                  placeholder="Add any additional instructions..."
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  size="md"
                  rows={2}
                />
              </FormControl>
            )}

            
            {selectedMedicine && (
              <Box
                bg="gray.50"
                p={4}
                borderRadius="md"
                borderWidth="1px"
                borderColor="gray.200"
              >
                <VStack spacing={2} align="stretch">
                  <HStack justify="space-between">
                    <Text fontSize="sm" fontWeight="semibold" color="gray.600">
                      Start Date:
                    </Text>
                    <Text fontSize="sm" fontWeight="bold">
                      {new Date(startDateStr).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                  </HStack>
                  <HStack justify="space-between">
                    <Text fontSize="sm" fontWeight="semibold" color="gray.600">
                      End Date:
                    </Text>
                    <Text fontSize="sm" fontWeight="bold">
                      {new Date(endDateStr).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </Text>
                  </HStack>
                </VStack>
              </Box>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={handleCancel}>
            Cancel
          </Button>
          <Button
            colorScheme="teal"
            onClick={handleSubmit}
            isLoading={isSubmitting}
            isDisabled={!selectedMedicine}
          >
            Add Medication
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
