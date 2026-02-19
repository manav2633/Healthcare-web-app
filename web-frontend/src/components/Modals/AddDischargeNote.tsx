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

interface VitalsData {
  bloodPressure: string;
  pulseRate: string;
  respiratoryRate: string;
  temperature: string;
  spo2: string;
  height: string;
  weight: string;
  bmi: string;
}

interface PhysicalExamData {
  [key: string]: {
    [finding: string]: "normal" | "abnormal";
  };
}

interface DischargeNoteData {
  disposition: string;
  conditionAtDischarge: string;
  physicalExam: PhysicalExamData;
  vitals: VitalsData;
  linesAndTubesRemoved: boolean;
  dischargeDate: string;
  notes: string;
}

interface AddDischargeNoteProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: number;
  admissionId: number;
  onSave?: () => void;
}

interface VitalsConfig {
  bpMeasured: boolean;
  rbs: boolean;
  spo2: boolean;
  pr: boolean;
  rr: boolean;
  temp: boolean;
  height: boolean;
  weight: boolean;
  bmi: boolean;
}

interface PhysicalExamSection {
  enabled: boolean;
  findings: string[];
}

interface PhysicalExamConfig {
  pulmonary: PhysicalExamSection;
  cardiovascular: PhysicalExamSection;
  neurological: PhysicalExamSection;
  abdominal: PhysicalExamSection;
}

export const AddDischargeNote: React.FC<AddDischargeNoteProps> = ({
  isOpen,
  onClose,
  patientId,
  admissionId,
  onSave,
}) => {
  const user = useUserStore?.use?.user();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [vitalsConfig, setVitalsConfig] = useState<VitalsConfig | null>(null);
  const [physicalExamConfig, setPhysicalExamConfig] = useState<PhysicalExamConfig | null>(null);

  const [dischargeData, setDischargeData] = useState<DischargeNoteData>({
    disposition: "",
    conditionAtDischarge: "",
    physicalExam: {},
    vitals: {
      bloodPressure: "",
      pulseRate: "",
      respiratoryRate: "",
      temperature: "",
      spo2: "",
      height: "",
      weight: "",
      bmi: "",
    },
    linesAndTubesRemoved: false,
    dischargeDate: new Date().toISOString(),
    notes: "",
  });

  useEffect(() => {
    if (isOpen) {
      fetchConfigs();
    }
  }, [isOpen]);

  const fetchConfigs = async () => {
    setIsLoading(true);
    try {

      const vitalsResponse = await fetcher({ path: "/vitals/get" });
      if (vitalsResponse) {
        setVitalsConfig(vitalsResponse);
      }


      const physicalExamResponse = await fetcher(
        { path: "/physical-examination/get" },
        {
          json: { userId: 1 },
        }
      );

      if (physicalExamResponse?.access) {
        setPhysicalExamConfig(physicalExamResponse.access);
      }
    } catch (error) {
      console.error("Error fetching configurations:", error);
      toast({
        title: "Error loading configurations",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getActiveVitals = () => {
    if (!vitalsConfig) return [];

    const vitalMappings = [
      {
        key: "bpMeasured",
        label: "Blood Pressure",
        field: "bloodPressure",
        placeholder: "120/80",
        unit: "mm/Hg",
      },
      {
        key: "pr",
        label: "Heart Rate",
        field: "pulseRate",
        placeholder: "bpm",
        unit: "bpm",
      },
      {
        key: "rr",
        label: "Respiratory Rate",
        field: "respiratoryRate",
        placeholder: "/min",
        unit: "/min",
      },
      {
        key: "temp",
        label: "Temperature",
        field: "temperature",
        placeholder: "°F",
        unit: "°F",
      },
      {
        key: "spo2",
        label: "SpO₂",
        field: "spo2",
        placeholder: "%",
        unit: "%",
      },
      {
        key: "height",
        label: "Height",
        field: "height",
        placeholder: "cm",
        unit: "cm",
      },
      {
        key: "weight",
        label: "Weight",
        field: "weight",
        placeholder: "kg",
        unit: "kg",
      },
      {
        key: "bmi",
        label: "BMI",
        field: "bmi",
        placeholder: "kg/m²",
        unit: "kg/m²",
      },
    ];

    return vitalMappings.filter(
      (vital) => vitalsConfig[vital.key as keyof VitalsConfig]
    );
  };

  const getActivePhysicalExams = () => {
    if (!physicalExamConfig) return [];

    const examLabels: Record<string, string> = {
      pulmonary: "Pulmonary",
      cardiovascular: "Cardiovascular",
      neurological: "Neurological",
      abdominal: "Abdominal",
    };

    return Object.entries(physicalExamConfig)
      .filter(([_, data]) => data.enabled)
      .map(([key, data]) => ({
        id: key,
        label: examLabels[key],
        findings: data.findings,
      }));
  };

  const updateVital = (field: string, value: string) => {
    setDischargeData(prev => ({
      ...prev,
      vitals: {
        ...prev.vitals,
        [field]: value,
      },
    }));
  };

  const updatePhysicalExam = (sectionId: string, finding: string, status: "normal" | "abnormal") => {
    setDischargeData(prev => ({
      ...prev,
      physicalExam: {
        ...prev.physicalExam,
        [sectionId]: {
          ...prev.physicalExam[sectionId],
          [finding]: status,
        },
      },
    }));
  };

  const handleSave = async () => {
    if (!dischargeData.disposition || !dischargeData.conditionAtDischarge) {
      toast({
        title: "Please fill all required fields",
        description: "Disposition and condition at discharge are required",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetcher(
        { path: "/user/add-discharge-note" },
        {
          json: {
            patientId,
            admissionId,
            dischargeNote: dischargeData,
          },
        }
      );

      if (response?.success) {
        toast({
          title: "Discharge note saved successfully",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
        onSave?.();
        handleClose();
      } else {
        throw new Error(response?.message || "Failed to save discharge note");
      }
    } catch (error: any) {
      console.error("Error saving discharge note:", error);
      toast({
        title: "Error saving discharge note",
        description: error.message,
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setDischargeData({
      disposition: "",
      conditionAtDischarge: "",
      physicalExam: {},
      vitals: {
        bloodPressure: "",
        pulseRate: "",
        respiratoryRate: "",
        temperature: "",
        spo2: "",
        height: "",
        weight: "",
        bmi: "",
      },
      linesAndTubesRemoved: false,
      dischargeDate: new Date().toISOString(),
      notes: "",
    });
    onClose();
  };

  const activeVitals = getActiveVitals();
  const activePhysicalExams = getActivePhysicalExams();

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="6xl">
      <ModalOverlay />
      <ModalContent maxH="90vh" overflowY="auto">
        <ModalHeader>
          <Text fontSize="lg" fontWeight="bold" color="purple.700">
            Discharge Note
          </Text>
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody pb={6}>
          {isLoading ? (
            <Text>Loading configurations...</Text>
          ) : (
            <VStack spacing={6} align="stretch">

              <Card boxShadow="sm">
                <CardBody>
                  <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={4}>
                    Discharge Information
                  </Text>


                  <Box mb={4}>
                    <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={2}>
                      Disposition
                    </Text>
                    <Wrap spacing={2}>
                      {["Home", "Rehabilitation", "Skilled nursing", "Transfer to higher care"].map((option) => (
                        <WrapItem key={option}>
                          <Button
                            size="sm"
                            fontSize="xs"
                            variant={dischargeData.disposition === option ? "solid" : "outline"}
                            colorScheme={dischargeData.disposition === option ? "teal" : "gray"}
                            bg={dischargeData.disposition === option ? "teal.500" : "white"}
                            color={dischargeData.disposition === option ? "white" : "gray.700"}
                            borderColor={dischargeData.disposition === option ? "teal.500" : "gray.300"}
                            onClick={() => setDischargeData(prev => ({ ...prev, disposition: option }))}
                            px={3}
                            py={1}
                            minW="80px"
                            _hover={{
                              bg: dischargeData.disposition === option ? "teal.600" : "gray.50",
                              borderColor: dischargeData.disposition === option ? "teal.600" : "gray.400"
                            }}
                          >
                            {option}
                          </Button>
                        </WrapItem>
                      ))}
                    </Wrap>
                  </Box>


                  <Box mb={4}>
                    <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={2}>
                      Condition at Discharge
                    </Text>
                    <Wrap spacing={2}>
                      {["Stable", "Improved", "Unchanged", "Critical"].map((option) => (
                        <WrapItem key={option}>
                          <Button
                            size="sm"
                            fontSize="xs"
                            variant={dischargeData.conditionAtDischarge === option ? "solid" : "outline"}
                            colorScheme={dischargeData.conditionAtDischarge === option ? "teal" : "gray"}
                            bg={dischargeData.conditionAtDischarge === option ? "teal.500" : "white"}
                            color={dischargeData.conditionAtDischarge === option ? "white" : "gray.700"}
                            borderColor={dischargeData.conditionAtDischarge === option ? "teal.500" : "gray.300"}
                            onClick={() => setDischargeData(prev => ({ ...prev, conditionAtDischarge: option }))}
                            px={3}
                            py={1}
                            minW="70px"
                            _hover={{
                              bg: dischargeData.conditionAtDischarge === option ? "teal.600" : "gray.50",
                              borderColor: dischargeData.conditionAtDischarge === option ? "teal.600" : "gray.400"
                            }}
                          >
                            {option}
                          </Button>
                        </WrapItem>
                      ))}
                    </Wrap>
                  </Box>


                  <Box>
                    <Checkbox
                      isChecked={dischargeData.linesAndTubesRemoved}
                      onChange={(e) => setDischargeData(prev => ({
                        ...prev,
                        linesAndTubesRemoved: e.target.checked
                      }))}
                      size="md"
                      colorScheme="teal"
                    >
                      <Text fontSize="sm" fontWeight="medium" color="gray.700">
                        Lines/Tubes removed
                      </Text>
                    </Checkbox>
                  </Box>
                </CardBody>
              </Card>


              {activeVitals.length > 0 && (
                <Card boxShadow="sm">
                  <CardBody>
                    <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={3}>
                      Show Vitals at Discharge
                    </Text>
                    <Box display="grid" gridTemplateColumns="repeat(4, 1fr)" gap={3}>
                      {activeVitals.map((vital) => (
                        <FormControl key={vital.field} size="sm">
                          <FormLabel fontSize="xs" mb={1} color="gray.600">
                            {vital.label}
                          </FormLabel>
                          <Input
                            placeholder={vital.placeholder}
                            value={dischargeData.vitals[vital.field as keyof VitalsData]}
                            onChange={(e) => updateVital(vital.field, e.target.value)}
                            bg="white"
                            size="sm"
                            fontSize="xs"
                            borderColor="gray.300"
                            _focus={{
                              borderColor: "teal.400",
                              boxShadow: "0 0 0 1px #38B2AC"
                            }}
                          />
                          <Text fontSize="xs" color="gray.500" mt={0.5}>
                            {vital.unit}
                          </Text>
                        </FormControl>
                      ))}
                    </Box>
                  </CardBody>
                </Card>
              )}


              {activePhysicalExams.length > 0 && (
                <Card boxShadow="sm">
                  <CardBody>
                    <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={3}>
                      Physical Examination
                    </Text>
                    <Box display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={3}>
                      {activePhysicalExams.map((section) => (
                        <Box
                          key={section.id}
                          bg="white"
                          p={3}
                          borderRadius="md"
                          borderWidth={1}
                          borderColor="gray.200"
                        >
                          <Text
                            fontWeight="semibold"
                            fontSize="xs"
                            color="teal.600"
                            mb={2}
                          >
                            {section.label}
                          </Text>
                          <Wrap spacing={1.5}>
                            {section.findings.map((finding: string) => {
                              const status = dischargeData.physicalExam[section.id]?.[finding];

                              let colorScheme = "gray";
                              let variant = "outline";
                              let bgColor = "white";

                              if (status === "normal") {
                                colorScheme = "green";
                                variant = "outline";
                                bgColor = "green.50";
                              } else if (status === "abnormal") {
                                colorScheme = "red";
                                variant = "outline";
                                bgColor = "red.50";
                              }

                              return (
                                <WrapItem key={finding}>
                                  <Box position="relative" role="group">
                                    <Button
                                      size="xs"
                                      fontSize="9px"
                                      colorScheme={colorScheme}
                                      variant={variant}
                                      bg={status ? bgColor : "white"}
                                      onClick={() => {

                                        let newStatus: "normal" | "abnormal" | undefined;
                                        if (!status) {
                                          newStatus = "normal";
                                        } else if (status === "normal") {
                                          newStatus = "abnormal";
                                        } else {
                                          newStatus = undefined;
                                        }

                                        setDischargeData(prev => ({
                                          ...prev,
                                          physicalExam: {
                                            ...prev.physicalExam,
                                            [section.id]: {
                                              ...prev.physicalExam[section.id],
                                              ...(newStatus ? { [finding]: newStatus } :
                                                (() => {
                                                  const { [finding]: removed, ...rest } = prev.physicalExam[section.id] || {};
                                                  return rest;
                                                })()
                                              ),
                                            },
                                          },
                                        }));
                                      }}
                                      px={1}
                                      minW="50px"
                                      position="relative"
                                      _hover={{
                                        transform: "scale(1.02)"
                                      }}
                                    >
                                      {finding}
                                    </Button>


                                    <Box
                                      position="absolute"
                                      top="0"
                                      left="0"
                                      width="100%"
                                      height="100%"
                                      opacity={0}
                                      _groupHover={{ opacity: 0.5 }}
                                      transition="opacity 0.2s"
                                      zIndex={2}
                                      display="flex"
                                      borderRadius="md"
                                      overflow="hidden"
                                    >

                                      <Box
                                        flex="1"
                                        bg="green.400"
                                        display="flex"
                                        alignItems="center"
                                        justifyContent="center"
                                        cursor="pointer"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updatePhysicalExam(section.id, finding, "normal");
                                        }}
                                        _hover={{ bg: "green.500" }}
                                        transition="background 0.2s"
                                      />

                                      <Box
                                        flex="1"
                                        bg="red.400"
                                        display="flex"
                                        alignItems="center"
                                        justifyContent="center"
                                        cursor="pointer"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          updatePhysicalExam(section.id, finding, "abnormal");
                                        }}
                                        _hover={{ bg: "red.500" }}
                                        transition="background 0.2s"
                                      />
                                    </Box>
                                  </Box>
                                </WrapItem>
                              );
                            })}
                          </Wrap>
                        </Box>
                      ))}
                    </Box>
                  </CardBody>
                </Card>
              )}


              <Card>
                <CardBody>
                  <FormControl>
                    <FormLabel fontSize="sm">Additional Notes</FormLabel>
                    <Textarea
                      placeholder="Enter any additional discharge notes..."
                      value={dischargeData.notes}
                      onChange={(e) => setDischargeData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={4}
                    />
                  </FormControl>
                </CardBody>
              </Card>
            </VStack>
          )}
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            colorScheme="purple"
            onClick={handleSave}
            isLoading={isSubmitting}
            loadingText="Saving..."
            isDisabled={isLoading}
          >
            Save Discharge Note
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};
