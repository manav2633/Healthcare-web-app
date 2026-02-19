import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  VStack,
  FormControl,
  FormLabel,
  Text,
  Divider,
  useToast,
} from "@chakra-ui/react";
import { useUserStore } from "@/stores/user-store";
import { fetcher } from "@/services/fetcher";
import AsyncSelect from "react-select/async";
import { GroupBase } from "react-select";
import { InvestigationForm } from "./InvestigationForm";
import { MedicationForm } from "./MedicationForm";

interface AddOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  patientId?: string;
  admissionId?: string;
}

interface OrderOption {
  value: string | number;
  label: string;
  type: "investigation" | "medication";
  data?: any;
}

interface GroupedOption {
  label: string;
  options: OrderOption[];
}

export const AddOrderModal: React.FC<AddOrderModalProps> = ({
  isOpen,
  onClose,
  onSave,
  patientId,
  admissionId,
}) => {
  const [selectedOrder, setSelectedOrder] = useState<OrderOption | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toast = useToast();
  const user = useUserStore.use.user();

  
  const [frequency, setFrequency] = useState("");
  const [duration, setDuration] = useState("");
  const [durationUnit, setDurationUnit] = useState("days");
  
  
  const [dosage, setDosage] = useState("");
  const [customDosage, setCustomDosage] = useState("");
  const [medDuration, setMedDuration] = useState("");
  const [medDurationUnit, setMedDurationUnit] = useState("Days");
  const [whenToTake, setWhenToTake] = useState("");
  const [customWhen, setCustomWhen] = useState("");
  const [remark, setRemark] = useState("");

  
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  
  const loadGroupedOrders = async (inputValue: string): Promise<GroupedOption[]> => {
    try {
      const searchTerm = inputValue?.trim() || "";

      
      const invPromise = fetcher(
        { path: "/user/investigations" },
        {
          json: {
            keywords: searchTerm,
          },
        }
      );

      
      const medPromise = fetcher(
        { path: "/user/medicines" },
        {
          json: {
            keywords: searchTerm,
          },
        }
      );

      const [invResponse, medResponse] = await Promise.all([invPromise, medPromise]);

      const groupedOptions: GroupedOption[] = [];

      
      if (invResponse?.data && invResponse.data.length > 0) {
        groupedOptions.push({
          label: "Investigations",
          options: invResponse.data.map((inv: any) => ({
            value: inv.value,
            label: inv.label,
            type: "investigation" as const,
            data: inv,
          })),
        });
      }

      
      if (medResponse?.data && medResponse.data.length > 0) {
        groupedOptions.push({
          label: "Medications",
          options: medResponse.data.map((med: any) => ({
            value: med.value,
            label: med.label,
            type: "medication" as const,
            data: med,
          })),
        });
      }

      return groupedOptions;
    } catch (error) {
      console.error("Error loading orders:", error);
      return [];
    }
  };

  
  useEffect(() => {
    const today = new Date();
    setStartDate(today.toISOString().split("T")[0]);

    if (selectedOrder?.type === "investigation" && duration && durationUnit) {
      const durationNum = parseInt(duration);
      if (isNaN(durationNum) || durationNum <= 0) {
        setEndDate("");
        return;
      }

      const end = new Date(today);
      switch (durationUnit) {
        case "times":
        case "hours":
          end.setDate(end.getDate() + 1);
          break;
        case "days":
          end.setDate(end.getDate() + durationNum);
          break;
        case "weeks":
          end.setDate(end.getDate() + durationNum * 7);
          break;
        default:
          end.setDate(end.getDate() + 1);
      }
      setEndDate(end.toISOString().split("T")[0]);
    } else if (selectedOrder?.type === "medication" && medDuration && medDurationUnit) {
      const durationNum = parseInt(medDuration);
      if (isNaN(durationNum) || durationNum <= 0) {
        setEndDate("");
        return;
      }

      const end = new Date(today);
      switch (medDurationUnit) {
        case "Days":
          end.setDate(end.getDate() + durationNum);
          break;
        case "Weeks":
          end.setDate(end.getDate() + durationNum * 7);
          break;
        case "Months":
          end.setMonth(end.getMonth() + durationNum);
          break;
        default:
          end.setDate(end.getDate() + durationNum);
      }
      setEndDate(end.toISOString().split("T")[0]);
    } else {
      setEndDate("");
    }
  }, [selectedOrder, duration, durationUnit, medDuration, medDurationUnit]);

  
  const resetForm = () => {
    setSelectedOrder(null);
    setFrequency("");
    setDuration("");
    setDurationUnit("days");
    setDosage("");
    setCustomDosage("");
    setMedDuration("");
    setMedDurationUnit("Days");
    setWhenToTake("");
    setCustomWhen("");
    setRemark("");
    setStartDate("");
    setEndDate("");
  };

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  
  const handleSave = async () => {
    if (!selectedOrder) {
      toast({
        title: "Please select an order",
        status: "warning",
        duration: 3000,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (selectedOrder.type === "investigation") {
        const response = await fetcher(
          { path: "/user/add-ipd-investigation" },
          {
            json: {
              patientId: patientId,
              admissionId: admissionId,
              investigation: {
                investigationName: selectedOrder.label,
                frequency: frequency,
                duration: duration,
                durationUnit: durationUnit,
                startDate: startDate,
                endDate: endDate,
              },
            },
          }
        );

        if (response.success) {
          toast({
            title: "Investigation added successfully",
            status: "success",
            duration: 3000,
          });
          resetForm();
          onClose();
          if (onSave) onSave();
        } else {
          throw new Error(response.message || "Failed to add investigation");
        }
      } else if (selectedOrder.type === "medication") {
        
        const finalDosage = dosage === "Custom" ? customDosage : dosage;
        const finalWhenToTake = whenToTake === "Custom" ? customWhen : whenToTake;

        const response = await fetcher(
          { path: "/user/add-ipd-medication" },
          {
            json: {
              patientId: patientId,
              admissionId: admissionId,
              medication: {
                medicineName: selectedOrder.label,
                dosage: finalDosage,
                duration: `${medDuration} ${medDurationUnit}`,
                whenToTake: finalWhenToTake,
                remark: remark.trim(),
                startDate: startDate,
                endDate: endDate,
              },
            },
          }
        );

        if (response.success) {
          toast({
            title: "Medication added successfully",
            status: "success",
            duration: 3000,
          });
          resetForm();
          onClose();
          if (onSave) onSave();
        } else {
          throw new Error(response.message || "Failed to add medication");
        }
      }
    } catch (error: any) {
      console.error("Error adding order:", error);
      toast({
        title: `Failed to add ${selectedOrder.type}`,
        description: error.message,
        status: "error",
        duration: 3000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent maxH="90vh">
        <ModalHeader>Add Order</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing={4} align="stretch">
            
            <FormControl isRequired>
              <FormLabel fontSize="sm" fontWeight="semibold">
                Select Investigation or Medication
              </FormLabel>
              <AsyncSelect<OrderOption, false, GroupBase<OrderOption>>
                cacheOptions
                defaultOptions
                loadOptions={loadGroupedOrders}
                value={selectedOrder}
                onChange={(option) => setSelectedOrder(option)}
                placeholder="Search for investigation or medication..."
                isClearable
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={{
                  menuPortal: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                  menu: (base) => ({
                    ...base,
                    zIndex: 9999,
                  }),
                  groupHeading: (base) => ({
                    ...base,
                    fontSize: '14px',
                    fontWeight: 'bold',
                    color: '#2D3748',
                    textTransform: 'uppercase',
                    padding: '8px 12px',
                    backgroundColor: '#EDF2F7',
                    marginTop: '4px',
                    marginBottom: '4px',
                  }),
                  option: (base, state) => ({
                    ...base,
                    paddingLeft: '24px',
                    fontSize: '14px',
                    backgroundColor: state.isSelected 
                      ? '#319795' 
                      : state.isFocused 
                      ? '#E6FFFA' 
                      : 'white',
                    color: state.isSelected ? 'white' : '#2D3748',
                    cursor: 'pointer',
                    '&:active': {
                      backgroundColor: '#319795',
                    },
                  }),
                  control: (base) => ({
                    ...base,
                    minHeight: '40px',
                    borderColor: '#E2E8F0',
                    '&:hover': {
                      borderColor: '#CBD5E0',
                    },
                  }),
                }}
                maxMenuHeight={300}
              />
            </FormControl>

            {selectedOrder && (
              <>
                <Divider />
                
                <Text fontSize="md" fontWeight="bold" color={selectedOrder.type === "investigation" ? "blue.600" : "green.600"}>
                  {selectedOrder.type === "investigation" ? "Investigation" : "Medication"} Details
                </Text>

                
                {selectedOrder.type === "investigation" && (
                  <InvestigationForm
                    frequency={frequency}
                    setFrequency={setFrequency}
                    duration={duration}
                    setDuration={setDuration}
                    durationUnit={durationUnit}
                    setDurationUnit={setDurationUnit}
                    startDate={startDate}
                    endDate={endDate}
                  />
                )}

                
                {selectedOrder.type === "medication" && (
                  <MedicationForm
                    dosage={dosage}
                    setDosage={setDosage}
                    customDosage={customDosage}
                    setCustomDosage={setCustomDosage}
                    duration={medDuration}
                    setDuration={setMedDuration}
                    durationUnit={medDurationUnit}
                    setDurationUnit={setMedDurationUnit}
                    whenToTake={whenToTake}
                    setWhenToTake={setWhenToTake}
                    customWhen={customWhen}
                    setCustomWhen={setCustomWhen}
                    remark={remark}
                    setRemark={setRemark}
                    startDate={startDate}
                    endDate={endDate}
                  />
                )}
              </>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            Cancel
          </Button>
          <Button
            colorScheme="teal"
            onClick={handleSave}
            isLoading={isSubmitting}
            isDisabled={!selectedOrder}
          >
            Save Order
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
