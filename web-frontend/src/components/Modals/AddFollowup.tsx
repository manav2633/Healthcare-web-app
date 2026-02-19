import React, { useState, useEffect } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  VStack,
  HStack,
  Text,
  Textarea,
  useToast,
  Divider,
  Box,
  Checkbox,
  FormControl,
  FormLabel,
  Input,
  Badge,
  Flex,
  Card,
  CardBody,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import { useUserStore } from "@/stores/user-store";
import AsyncSelect from "react-select/async";

interface AddFollowupProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: number;
  admissionId: number;
  onSave?: () => void;
}

interface FollowupData {
  followupDate: string;
  followupType: string;
  selectedDoctor: any;
  homeMedications: any[];
  patientInstructions: string;
}

export const AddFollowup: React.FC<AddFollowupProps> = ({
  isOpen,
  onClose,
  patientId,
  admissionId,
  onSave,
}) => {
  const toast = useToast();
  const user = useUserStore?.use?.user();

  const [followupData, setFollowupData] = useState<FollowupData>({
    followupDate: "",
    followupType: "",
    selectedDoctor: null,
    homeMedications: [],
    patientInstructions: "",
  });

  const [ipdMedications, setIpdMedications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);


  useEffect(() => {
    if (isOpen && patientId && admissionId) {
      fetchIpdMedications();
    }
  }, [isOpen, patientId, admissionId]);

  const fetchIpdMedications = async () => {
    setIsLoading(true);
    try {
      const response = await fetcher(
        { path: "/user/get-ipd-orders" },
        {
          json: {
            patientId,
            admissionId,
          },
        }
      );
      console.log(response);

      if (response?.success && response?.data && Array.isArray(response.data)) {

        const medications = response.data.filter((item: any) => item.type === "medication");
        setIpdMedications(medications);
      }
    } catch (error) {
      console.error("Error fetching IPD medications:", error);
      toast({
        title: "Error",
        description: "Failed to load medications",
        status: "error",
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };


  const findDoctors = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: `/user/doctors` },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data.map((doc: any) => ({
          value: doc.id,
          label: `${doc.first_name} ${doc.last_name}`,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching doctors:", error);
      return [];
    }
  };

  const toggleMedicationSelection = (medication: any) => {
    setFollowupData((prev) => {
      const isSelected = prev.homeMedications.some(
        (med) => med.id === medication.id
      );

      if (isSelected) {
        return {
          ...prev,
          homeMedications: prev.homeMedications.filter(
            (med) => med.id !== medication.id
          ),
        };
      } else {
        return {
          ...prev,
          homeMedications: [...prev.homeMedications, medication],
        };
      }
    });
  };

  const handleSave = async () => {

    if (!followupData.followupDate) {
      toast({
        title: "Validation Error",
        description: "Please select a follow-up date",
        status: "error",
        duration: 3000,
      });
      return;
    }

    if (!followupData.followupType) {
      toast({
        title: "Validation Error",
        description: "Please select follow-up type",
        status: "error",
        duration: 3000,
      });
      return;
    }

    if (!followupData.selectedDoctor) {
      toast({
        title: "Validation Error",
        description: "Please select a doctor",
        status: "error",
        duration: 3000,
      });
      return;
    }

    setIsSaving(true);

    try {
      const followupNote = {
        id: crypto.randomUUID(),
        followupDate: followupData.followupDate,
        followupType: followupData.followupType,
        doctorId: followupData.selectedDoctor.value,
        doctorName: followupData.selectedDoctor.label,
        homeMedications: followupData.homeMedications.map((med) => ({
          id: med.id,
          medicineName: med.medicineName,
          dosage: med.dosage,
          duration: med.duration,
          whenToTake: med.whenToTake,
        })),
        patientInstructions: followupData.patientInstructions,
      };

      const response = await fetcher(
        { path: "/user/add-followup-note" },
        {
          json: {
            patientId,
            admissionId,
            followupNote,
          },
        }
      );

      if (response.success) {
        toast({
          title: "Success",
          description: "Follow-up note added successfully",
          status: "success",
          duration: 3000,
        });


        setFollowupData({
          followupDate: "",
          followupType: "",
          selectedDoctor: null,
          homeMedications: [],
          patientInstructions: "",
        });

        onSave?.();
        onClose();
      } else {
        throw new Error(response.message || "Failed to save follow-up note");
      }
    } catch (error: any) {
      console.error("Error saving follow-up note:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save follow-up note",
        status: "error",
        duration: 3000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setFollowupData({
      followupDate: "",
      followupType: "",
      selectedDoctor: null,
      homeMedications: [],
      patientInstructions: "",
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="4xl">
      <ModalOverlay />
      <ModalContent maxH="90vh">
        <ModalHeader borderBottomWidth={1}>Add Follow-up Plan</ModalHeader>
        <ModalCloseButton />

        <ModalBody overflowY="auto" py={6}>
          <VStack spacing={6} align="stretch">

            <Card boxShadow="sm">
              <CardBody>
                <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={4}>
                  Follow-up Details
                </Text>

                <HStack spacing={4} align="flex-start">
                  <FormControl flex={1}>
                    <FormLabel fontSize="sm" mb={2}>Follow-up Date</FormLabel>
                    <Input
                      type="date"
                      size="sm"
                      value={followupData.followupDate}
                      onChange={(e) =>
                        setFollowupData((prev) => ({
                          ...prev,
                          followupDate: e.target.value,
                        }))
                      }
                    />
                  </FormControl>

                  <FormControl flex={1}>
                    <FormLabel fontSize="sm" mb={2}>Follow-up Type</FormLabel>
                    <Wrap spacing={2}>
                      {["In person", "Tele"].map((type) => (
                        <WrapItem key={type}>
                          <Button
                            size="sm"
                            fontSize="xs"
                            variant={
                              followupData.followupType === type ? "solid" : "outline"
                            }
                            colorScheme={
                              followupData.followupType === type ? "teal" : "gray"
                            }
                            onClick={() =>
                              setFollowupData((prev) => ({
                                ...prev,
                                followupType: type,
                              }))
                            }
                            _hover={{
                              bg:
                                followupData.followupType === type
                                  ? "teal.600"
                                  : "gray.50",
                            }}
                          >
                            {type}
                          </Button>
                        </WrapItem>
                      ))}
                    </Wrap>
                  </FormControl>
                </HStack>
              </CardBody>
            </Card>


            <Card boxShadow="sm">
              <CardBody>
                <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={4}>
                  Select Doctor
                </Text>
                <AsyncSelect
                  placeholder="Type doctor name to search..."
                  isClearable
                  loadOptions={findDoctors}
                  onChange={(doctor) =>
                    setFollowupData((prev) => ({
                      ...prev,
                      selectedDoctor: doctor,
                    }))
                  }
                  value={followupData.selectedDoctor}
                  cacheOptions
                  defaultOptions
                  styles={{
                    control: (base) => ({
                      ...base,
                      fontSize: "14px",
                      minHeight: "36px",
                    }),
                  }}
                />
              </CardBody>
            </Card>


            <Card boxShadow="sm">
              <CardBody>
                <Flex justify="space-between" align="center" mb={4}>
                  <Text fontSize="sm" fontWeight="bold" color="gray.700">
                    Home Medications
                  </Text>
                  <Badge colorScheme="purple" fontSize="xs">
                    {followupData.homeMedications.length} selected
                  </Badge>
                </Flex>

                {isLoading ? (
                  <Text fontSize="sm" color="gray.500">
                    Loading medications...
                  </Text>
                ) : ipdMedications.length === 0 ? (
                  <Box
                    p={4}
                    bg="gray.50"
                    borderRadius="md"
                    borderWidth={1}
                    borderStyle="dashed"
                    borderColor="gray.300"
                  >
                    <Text fontSize="sm" color="gray.500" textAlign="center">
                      No inpatient medications available. Mark medications as
                      "Continue" from Inpatient Medications below.
                    </Text>
                  </Box>
                ) : (
                  <VStack spacing={2} align="stretch" maxH="300px" overflowY="auto">
                    {ipdMedications.map((medication) => {
                      const isSelected = followupData.homeMedications.some(
                        (med) => med.id === medication.id
                      );

                      return (
                        <Box
                          key={medication.id}
                          p={3}
                          bg={isSelected ? "teal.50" : "white"}
                          borderWidth={1}
                          borderColor={isSelected ? "teal.300" : "gray.200"}
                          borderRadius="md"
                          cursor="pointer"
                          onClick={() => toggleMedicationSelection(medication)}
                          _hover={{ bg: isSelected ? "teal.100" : "gray.50" }}
                          transition="all 0.2s"
                        >
                          <Flex justify="space-between" align="center">
                            <HStack spacing={3} flex={1}>
                              <Checkbox
                                isChecked={isSelected}
                                colorScheme="teal"
                                onChange={() => toggleMedicationSelection(medication)}
                                onClick={(e) => e.stopPropagation()}
                              />
                              <VStack align="flex-start" spacing={0} flex={1}>
                                <Text fontSize="sm" fontWeight="semibold">
                                  {medication.medicineName}
                                </Text>
                                <HStack spacing={3} fontSize="xs" color="gray.600">
                                  <Text>Dosage: {medication.dosage}</Text>
                                  <Text>•</Text>
                                  <Text>Duration: {medication.duration}</Text>
                                  <Text>•</Text>
                                  <Text>{medication.whenToTake}</Text>
                                </HStack>
                              </VStack>
                            </HStack>
                          </Flex>
                        </Box>
                      );
                    })}
                  </VStack>
                )}
              </CardBody>
            </Card>


            <Card boxShadow="sm">
              <CardBody>
                <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={4}>
                  Patient Instructions
                </Text>
                <Textarea
                  placeholder="Activity, diet, return precautions..."
                  size="sm"
                  rows={4}
                  value={followupData.patientInstructions}
                  onChange={(e) =>
                    setFollowupData((prev) => ({
                      ...prev,
                      patientInstructions: e.target.value,
                    }))
                  }
                />
              </CardBody>
            </Card>
          </VStack>
        </ModalBody>

        <ModalFooter borderTopWidth={1}>
          <Button variant="ghost" mr={3} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            colorScheme="teal"
            onClick={handleSave}
            isLoading={isSaving}
            loadingText="Saving..."
          >
            Save Follow-up
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
