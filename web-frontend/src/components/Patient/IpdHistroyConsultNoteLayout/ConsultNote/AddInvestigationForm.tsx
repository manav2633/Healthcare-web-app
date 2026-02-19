import { fetcher } from "@/services/fetcher";
import {
    Box,
    Button,
    FormControl,
    FormLabel,
    HStack,
    Input,
    VStack,
    Text,
    Wrap,
    WrapItem,
    Icon,
} from "@chakra-ui/react";
import React, { useState } from "react";
import { toast } from "react-toastify";
import AsyncSelect from "react-select/async";
import { FaClock, FaCalendarAlt } from "react-icons/fa";

interface AddInvestigationFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

const frequencyOptions = [
    "Once",
    "STAT",
    "AM Draw",
    "Daily",
    "BID",
    "TID",
    "QID",
    "Pend D/C",
    "Code",
];

const durationUnits = ["times", "hours", "days", "weeks"];

export const AddInvestigationForm: React.FC<AddInvestigationFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
    const [selectedInvestigation, setSelectedInvestigation] = useState<any>(null);
    const [frequency, setFrequency] = useState("Once");
    const [duration, setDuration] = useState("1");
    const [durationUnit, setDurationUnit] = useState("days");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadInvestigations = async (inputText: string) => {
        try {
            const response = await fetcher(
                { path: "/user/investigations" },
                {
                    json: {
                        keywords: inputText,
                    },
                }
            );
            return response.data || [];
        } catch (error) {
            console.error("Error loading investigations:", error);
            return [];
        }
    };

    const calculateEndDate = () => {
        const startDate = new Date();
        const endDate = new Date(startDate);
        const durationValue = parseInt(duration) || 1;

        switch (durationUnit) {
            case "times":
            case "hours":
                endDate.setDate(endDate.getDate() + 1);
                break;
            case "days":
                endDate.setDate(endDate.getDate() + durationValue);
                break;
            case "weeks":
                endDate.setDate(endDate.getDate() + durationValue * 7);
                break;
        }

        return endDate;
    };

    const handleSubmit = async () => {
        if (!selectedInvestigation?.label) {
            toast.error("Please select an investigation");
            return;
        }

        const startDate = new Date();
        const endDate = calculateEndDate();

        const startDateStr = startDate.toISOString().split("T")[0];
        const endDateStr = endDate.toISOString().split("T")[0];

        setIsSubmitting(true);

        try {
            const response = await fetcher(
                { path: "/user/add-ipd-investigation" },
                {
                    json: {
                        patientId,
                        admissionId,
                        investigation: {
                            investigationName: selectedInvestigation.label,
                            frequency,
                            duration,
                            durationUnit,
                            startDate: startDateStr,
                            endDate: endDateStr,
                        },
                    },
                }
            );

            if (response.success) {
                toast.success("Investigation added successfully");
                handleReset();
                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to add investigation");
            }
        } catch (error: any) {
            console.error("Error adding investigation:", error);
            toast.error(error.message || "Error adding investigation");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setSelectedInvestigation(null);
        setFrequency("Once");
        setDuration("1");
        setDurationUnit("days");
    };

    const handleCancelClick = () => {
        handleReset();
        if (onCancel) onCancel();
    };

    const startDateStr = new Date().toISOString().split("T")[0];
    const endDateStr = calculateEndDate().toISOString().split("T")[0];

    return (
        <VStack spacing={5} align="stretch">

            <FormControl>
                <FormLabel fontSize="sm" fontWeight="semibold">
                    Select Investigation
                </FormLabel>
                <AsyncSelect
                    cacheOptions
                    loadOptions={loadInvestigations}
                    defaultOptions
                    onChange={(selected) => setSelectedInvestigation(selected)}
                    value={selectedInvestigation}
                    placeholder="Type to search investigation..."
                    isClearable
                />
            </FormControl>


            {selectedInvestigation && (
                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold">
                        <HStack spacing={2}>
                            <Icon as={FaClock} />
                            <Text>Select Frequency</Text>
                        </HStack>
                    </FormLabel>
                    <Wrap spacing={3}>
                        {frequencyOptions.map((freq) => (
                            <WrapItem key={freq}>
                                <Button
                                    size="md"
                                    variant={frequency === freq ? "solid" : "outline"}
                                    colorScheme={frequency === freq ? "teal" : "gray"}
                                    onClick={() => setFrequency(freq)}
                                    fontWeight="medium"
                                >
                                    {freq}
                                </Button>
                            </WrapItem>
                        ))}
                    </Wrap>
                </FormControl>
            )}


            {selectedInvestigation && (
                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold">
                        <HStack spacing={2}>
                            <Icon as={FaCalendarAlt} />
                            <Text>Set Duration</Text>
                        </HStack>
                    </FormLabel>
                    <VStack align="stretch" spacing={3}>
                        <HStack spacing={3}>
                            <Text fontSize="sm" fontWeight="medium" minW="40px">
                                For
                            </Text>
                            <Input
                                type="number"
                                min="1"
                                value={duration}
                                onChange={(e) => setDuration(e.target.value)}
                                size="md"
                                width="120px"
                                textAlign="center"
                            />
                        </HStack>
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
                    </VStack>
                </FormControl>
            )}


            {selectedInvestigation && (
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


            <HStack spacing={3} pt={4}>
                <Button
                    variant="ghost"
                    onClick={handleCancelClick}
                    flex={1}
                >
                    Cancel
                </Button>
                <Button
                    colorScheme="teal"
                    onClick={handleSubmit}
                    isLoading={isSubmitting}
                    isDisabled={!selectedInvestigation}
                    flex={1}
                >
                    Add Investigation
                </Button>
            </HStack>
        </VStack>
    );
};
