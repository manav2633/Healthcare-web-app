import React, { useState, useEffect } from "react";
import {
    Button,
    VStack,
    HStack,
    Text,
    Textarea,
    Box,
    Checkbox,
    FormControl,
    FormLabel,
    Input,
    Badge,
    Flex,
    Wrap,
    WrapItem,
} from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import AsyncSelect from "react-select/async";

interface AddFollowupFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

interface FollowupData {
    followupDate: string;
    followupType: string;
    selectedDoctor: any;
    homeMedications: any[];
    patientInstructions: string;
}

export const AddFollowupForm: React.FC<AddFollowupFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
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
        if (patientId && admissionId) {
            fetchIpdMedications();
        }
    }, [patientId, admissionId]);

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

            if (response?.success && response?.data && Array.isArray(response.data)) {
                const medications = response.data.filter((item: any) => item.type === "medication");
                setIpdMedications(medications);
            }
        } catch (error) {
            console.error("Error fetching IPD medications:", error);
            toast.error("Failed to load medications");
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
            toast.error("Please select a follow-up date");
            return;
        }

        if (!followupData.followupType) {
            toast.error("Please select follow-up type");
            return;
        }

        if (!followupData.selectedDoctor) {
            toast.error("Please select a doctor");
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
                toast.success("Follow-up note added successfully");
                handleReset();
                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to save follow-up note");
            }
        } catch (error: any) {
            console.error("Error saving follow-up note:", error);
            toast.error(error.message || "Failed to save follow-up note");
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = () => {
        setFollowupData({
            followupDate: "",
            followupType: "",
            selectedDoctor: null,
            homeMedications: [],
            patientInstructions: "",
        });
    };

    const handleCancel = () => {
        handleReset();
        if (onCancel) onCancel();
    };

    return (
        <VStack spacing={6} align="stretch">

            <Box>
                <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={4}>
                    Follow-up Details
                </Text>

                <VStack spacing={4} align="stretch">
                    <FormControl>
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

                    <FormControl>
                        <FormLabel fontSize="sm" mb={2}>Follow-up Type</FormLabel>
                        <Wrap spacing={2}>
                            {["In person", "Tele"].map((type) => (
                                <WrapItem key={type}>
                                    <Button
                                        size="sm"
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
                                    >
                                        {type}
                                    </Button>
                                </WrapItem>
                            ))}
                        </Wrap>
                    </FormControl>
                </VStack>
            </Box>


            <Box>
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
                />
            </Box>


            <Box>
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
                            No inpatient medications available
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
                                                    {medication.whenToTake && (
                                                        <>
                                                            <Text>•</Text>
                                                            <Text>{medication.whenToTake}</Text>
                                                        </>
                                                    )}
                                                </HStack>
                                            </VStack>
                                        </HStack>
                                    </Flex>
                                </Box>
                            );
                        })}
                    </VStack>
                )}
            </Box>


            <Box>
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
            </Box>


            <HStack justify="flex-end" pt={4}>
                <Button variant="ghost" onClick={handleCancel}>
                    Cancel
                </Button>
                <Button
                    colorScheme="teal"
                    onClick={handleSave}
                    isLoading={isSaving}
                    isDisabled={!followupData.followupDate || !followupData.followupType || !followupData.selectedDoctor}
                >
                    Save Follow-up
                </Button>
            </HStack>
        </VStack>
    );
};
