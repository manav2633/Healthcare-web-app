import React, { useState, useEffect } from "react";
import {
    Box,
    VStack,
    Text,
    Spinner,
    HStack,
    IconButton,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalCloseButton,
    FormControl,
    FormLabel,
    Select,
    Textarea,
    Input,
    useToast,
    Grid,
    Badge,
    Button,
} from "@chakra-ui/react";
import { useConsultationStore } from "@/stores/consultation-store";
import { fetcher } from "@/services/fetcher";
import { Calendar, RefreshCw, ChevronLeft, ChevronRight, Clock, User, History } from "lucide-react";

// Helper functions
const formatDate = (dateString: string, format: string = "full"): string => {
    if (!dateString) return "N/A";
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return "Invalid Date";

        if (format === "full") {
            const day = date.getDate();
            const suffix = day === 1 || day === 21 || day === 31 ? "st" :
                day === 2 || day === 22 ? "nd" :
                    day === 3 || day === 23 ? "rd" : "th";
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            return `${day}${suffix} ${months[date.getMonth()]} ${date.getFullYear()}`;
        } else if (format === "time") {
            const hours = date.getHours().toString().padStart(2, '0');
            const minutes = date.getMinutes().toString().padStart(2, '0');
            return `${hours}:${minutes}`;
        }

        return dateString;
    } catch (error) {
        return "Invalid Date";
    }
};

const isDateInRange = (dateStr: string, startStr: string, endStr: string): boolean => {
    try {
        const date = new Date(dateStr);
        const start = new Date(startStr);
        const end = new Date(endStr);
        return date >= start && date <= end;
    } catch {
        return false;
    }
};

// Time slots configuration
const TIME_SLOTS = [
    { id: "00-04", label: "00-04", period: "AM" },
    { id: "04-08", label: "04-08", period: "AM" },
    { id: "08-12", label: "08-12", period: "AM" },
    { id: "12-16", label: "12-16", period: "PM" },
    { id: "16-20", label: "16-20", period: "PM" },
    { id: "20-24", label: "20-24", period: "PM" },
];

interface AdministrationRecord {
    id: string;
    timestamp: string;
    administeredBy: string;
    administeredByName: string;
    role: string;
    administrationDate: string;
    timeSlot: string;
    administrationStatus: "Taken" | "Refused" | "Unable to take";
    remark?: string;
    version: number;
    createdAt: string;
}

interface Medication {
    id: string;
    medicineName: string;
    dosage: string;
    startDate: string;
    endDate: string;
    duration: string;
    whenToTake: string;
    strength: string;
    form: string;
    remark?: string;
    administrationHistory?: AdministrationRecord[];
}

interface MedicationHistory {
    id: string;
    timestamp: string;
    createdBy: string;
    createdByName: string;
    role: string;
    medications: Medication[];
}

interface MedicationData {
    medicationsHistory: MedicationHistory[];
    availableDates: string[];
}

export const MARTable: React.FC = () => {
    const [medicationData, setMedicationData] = useState<MedicationData | null>(null);
    const [currentDate, setCurrentDate] = useState<string>("");
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [selectedMedication, setSelectedMedication] = useState<{
        medication: Medication;
        historyId: string;
        date: string;
        timeSlot: string;
    } | null>(null);
    const [formData, setFormData] = useState({
        status: "",
        remark: "",
        time: "",
    });

    const toast = useToast();
    const activeTabIndex = useConsultationStore.use.activeTabIndex();
    const tabs = useConsultationStore.use.tabs();
    const activeTab = tabs[activeTabIndex];

    const fetchMedicationData = async () => {
        if (!activeTab?.patient?.patientId || !activeTab?.patient?.admissionId) return;

        setIsLoading(true);
        try {
            const response = await fetcher(
                { path: "/user/get-ipd-mar" },
                {
                    json: {
                        patientId: activeTab.patient.patientId,
                        admissionId: activeTab.patient.admissionId,
                    },
                }
            );

            if (response?.success && response?.data) {
                setMedicationData(response.data);
                if (response.data.availableDates.length > 0) {
                    setCurrentDate(response.data.availableDates[0]);
                }
            }
        } catch (error) {
            console.error("Error fetching MAR data:", error);
            toast({
                title: "Error",
                description: "Failed to fetch medication data",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchMedicationData();
    }, [activeTab?.patient?.patientId, activeTab?.patient?.admissionId]);

    const handlePreviousDate = () => {
        if (!medicationData) return;
        const currentIndex = medicationData.availableDates.indexOf(currentDate);
        if (currentIndex > 0) {
            setCurrentDate(medicationData.availableDates[currentIndex - 1]);
        }
    };

    const handleNextDate = () => {
        if (!medicationData) return;
        const currentIndex = medicationData.availableDates.indexOf(currentDate);
        if (currentIndex < medicationData.availableDates.length - 1) {
            setCurrentDate(medicationData.availableDates[currentIndex + 1]);
        }
    };

    const getAllMedicationsForDate = () => {
        if (!medicationData || !currentDate) return [];

        const allMedications: Array<{
            medication: Medication;
            historyId: string;
            isActive: boolean;
        }> = [];

        medicationData.medicationsHistory.forEach((history) => {
            history.medications.forEach((medication) => {
                const isActive = isDateInRange(currentDate, medication.startDate, medication.endDate);
                allMedications.push({
                    medication,
                    historyId: history.id,
                    isActive,
                });
            });
        });

        return allMedications;
    };

    const getLatestAdministrationRecord = (medication: Medication, timeSlot: string): AdministrationRecord | null => {
        if (!medication.administrationHistory || medication.administrationHistory.length === 0) return null;

        const records = medication.administrationHistory.filter(
            (record) => record.administrationDate === currentDate && record.timeSlot === timeSlot
        );

        if (records.length === 0) return null;

        return records.reduce((latest, current) =>
            current.version > latest.version ? current : latest
        );
    };

    const getAllVersions = (medication: Medication, timeSlot: string): AdministrationRecord[] => {
        if (!medication.administrationHistory) return [];

        return medication.administrationHistory
            .filter((record) => record.administrationDate === currentDate && record.timeSlot === timeSlot)
            .sort((a, b) => b.version - a.version);
    };

    const handleSlotClick = (medication: Medication, historyId: string, timeSlot: string, isActive: boolean) => {
        if (!isActive) return;

        const latestRecord = getLatestAdministrationRecord(medication, timeSlot);

        setSelectedMedication({ medication, historyId, date: currentDate, timeSlot });

        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        setFormData({
            status: latestRecord?.administrationStatus || "",
            remark: latestRecord?.remark || "",
            time: latestRecord?.timestamp ? formatDate(latestRecord.timestamp, "time") : currentTime,
        });
        setShowHistory(false);
        setIsModalOpen(true);
    };
    const handleSubmitAdministration = async () => {
        if (!selectedMedication || !formData.status) {
            toast({
                title: "Validation Error",
                description: "Please select administration status",
                status: "warning",
                duration: 3000,
                isClosable: true,
            });
            return;
        }

        try {
            const updatedMedication = { ...selectedMedication.medication };

            if (!updatedMedication.administrationHistory) {
                updatedMedication.administrationHistory = [];
            }

            const existingRecords = updatedMedication.administrationHistory.filter(
                (record) => record.administrationDate === currentDate && record.timeSlot === selectedMedication.timeSlot
            );

            const maxVersion = existingRecords.length > 0
                ? Math.max(...existingRecords.map(r => r.version))
                : 0;

            const newRecord: AdministrationRecord = {
                id: `admin-${Date.now()}-v${maxVersion + 1}`,
                timestamp: `${currentDate}T${formData.time}:00Z`,
                administeredBy: activeTab?.patient?.patientId || "unknown",
                administeredByName: "Current User",
                role: "NURSE",
                administrationDate: currentDate,
                timeSlot: selectedMedication.timeSlot,
                administrationStatus: formData.status as "Taken" | "Refused" | "Unable to take",
                remark: formData.remark,
                version: maxVersion + 1,
                createdAt: new Date().toISOString(),
            };

            updatedMedication.administrationHistory.push(newRecord);

            const response = await fetcher(
                { path: "/user/update-ipd-medication" },
                {
                    json: {
                        patientId: activeTab.patient.patientId,
                        admissionId: activeTab.patient.admissionId,
                        medicationId: selectedMedication.medication.id,
                        medication: updatedMedication,
                    },
                }
            );

            if (response?.success) {
                toast({
                    title: "Success",
                    description: "Administration record saved successfully",
                    status: "success",
                    duration: 2000,
                    isClosable: true,
                });
                setIsModalOpen(false);
                await fetchMedicationData();
            } else {
                toast({
                    title: "Error",
                    description: response?.message || "Update failed",
                    status: "error",
                    duration: 3000,
                    isClosable: true,
                });
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: "Error saving administration record",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
            console.error(error);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Taken": return "green";
            case "Refused": return "red";
            case "Unable to take": return "orange";
            default: return "gray";
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "Taken": return "✓";
            case "Refused": return "✗";
            case "Unable to take": return "!";
            default: return "-";
        }
    };
    const filteredMedications = getAllMedicationsForDate();

    if (isLoading) {
        return (
            <Box display="flex" justifyContent="center" alignItems="center" h="400px">
                <Spinner size="xl" color="teal.500" />
            </Box>
        );
    }

    if (!medicationData || medicationData.medicationsHistory.length === 0) {
        return (
            <Box m={3} p={6} bg="white" borderRadius="md" textAlign="center">
                <Calendar size={40} color="gray" style={{ margin: "0 auto 12px" }} />
                <Text mb={0} fontSize="lg" fontWeight="semibold" color="gray.700">
                    No Medication Records
                </Text>
                <Text mb={0} fontSize="sm" color="gray.500" mt={1}>
                    No medications have been prescribed for this admission yet.
                </Text>
            </Box>
        );
    }

    const currentIndex = medicationData.availableDates.indexOf(currentDate);
    const allVersions = selectedMedication ? getAllVersions(selectedMedication.medication, selectedMedication.timeSlot) : [];

    return (
        <Box h="100vh" display="flex" flexDirection="column" bg="gray.50">
            {/* Header */}
            <Box p={3} bg="white" borderBottomWidth={1} borderColor="gray.200">
                <HStack justify="space-between" mb={2}>
                    <HStack spacing={2}>
                        <Calendar size={18} />
                        <Text mb={0} fontSize="lg" fontWeight="bold">Medication Record</Text>
                    </HStack>
                    <IconButton
                        aria-label="Refresh"
                        icon={<RefreshCw size={16} />}
                        size="sm"
                        variant="ghost"
                        onClick={fetchMedicationData}
                    />
                </HStack>

                {/* Date Navigation */}
                <HStack justify="space-between" align="center" spacing={3}>
                    <IconButton
                        aria-label="Previous date"
                        icon={<ChevronLeft size={18} />}
                        size="sm"
                        variant="ghost"
                        onClick={handlePreviousDate}
                        isDisabled={currentIndex === 0}
                    />
                    <Text mb={0} fontSize="md" fontWeight="semibold">
                        {formatDate(currentDate)}
                    </Text>
                    <IconButton
                        aria-label="Next date"
                        icon={<ChevronRight size={18} />}
                        size="sm"
                        variant="ghost"
                        onClick={handleNextDate}
                        isDisabled={currentIndex === medicationData.availableDates.length - 1}
                    />
                </HStack>
            </Box>

            {/* Time Slots Header */}
            <Grid templateColumns="repeat(6, 1fr)" gap={2} p={2} bg="white" borderBottomWidth={1}>
                {TIME_SLOTS.map((slot) => (
                    <Box key={slot.id} bg="teal.50" p={2} borderRadius="md" textAlign="center">
                        <Text mb={0} fontSize="sm" fontWeight="semibold" color="teal.700">
                            {slot.label}
                        </Text>
                        <Text mb={0} fontSize="xs" color="teal.600">
                            {slot.period}
                        </Text>
                    </Box>
                ))}
            </Grid>

            {/* Medications List */}
            <Box flex={1} overflowY="auto" p={2}>
                <VStack spacing={2} align="stretch">
                    {filteredMedications.map((item, index) => (
                        <Box
                            key={`${item.medication.id}-${index}`}
                            bg="white"
                            borderRadius="md"
                            overflow="hidden"
                            borderWidth={1}
                            borderColor="gray.200"
                        >
                            <Box textAlign={'center'} px={3} py={2} bg="gray.50" borderBottomWidth={1}>
                                <Text mb={0} fontSize="sm" fontWeight="semibold" noOfLines={1}>
                                    {item.medication.medicineName} {item.medication.dosage}
                                </Text>
                            </Box>
                            <Grid templateColumns="repeat(6, 1fr)" gap={2} p={2}>
                                {TIME_SLOTS.map((slot) => {
                                    const latestRecord = getLatestAdministrationRecord(item.medication, slot.id);
                                    const hasData = !!latestRecord;

                                    return (
                                        <Box
                                            key={slot.id}
                                            p={2}
                                            borderRadius="md"
                                            borderWidth={1}
                                            borderColor={hasData ? `${getStatusColor(latestRecord.administrationStatus)}.300` : "gray.200"}
                                            bg={!item.isActive ? "gray.100" : hasData ? `${getStatusColor(latestRecord.administrationStatus)}.50` : "white"}
                                            cursor={item.isActive ? "pointer" : "not-allowed"}
                                            onClick={() => handleSlotClick(item.medication, item.historyId, slot.id, item.isActive)}
                                            _hover={item.isActive ? {
                                                bg: hasData ? `${getStatusColor(latestRecord.administrationStatus)}.100` : "gray.50",
                                                transform: "scale(1.02)"
                                            } : {}}
                                            minH="60px"
                                            display="flex"
                                            flexDirection="column"
                                            alignItems="center"
                                            justifyContent="center"
                                            transition="all 0.2s"
                                        >
                                            {hasData ? (
                                                <VStack spacing={0.5}>
                                                    <Badge
                                                        colorScheme={getStatusColor(latestRecord.administrationStatus)}
                                                        fontSize="xs"
                                                    >
                                                        {latestRecord.administrationStatus}
                                                    </Badge>
                                                    <Text fontSize="xs" color="gray.600" lineHeight="1" mt={1}>
                                                        {(() => {
                                                            const time = formatDate(latestRecord.timestamp, "time");
                                                            const [hours, minutes] = time.split(':');
                                                            const hour = parseInt(hours);
                                                            const period = hour >= 12 ? 'PM' : 'AM';
                                                            const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
                                                            return `${displayHour}:${minutes} ${period}`;
                                                        })()}
                                                    </Text>
                                                </VStack>
                                            ) : (
                                                <Text fontSize="2xl" color={!item.isActive ? "gray.400" : "gray.300"}>
                                                    -
                                                </Text>
                                            )}
                                        </Box>
                                    );
                                })}
                            </Grid>
                        </Box>
                    ))}
                </VStack>
            </Box>
            {/* Administration Modal */}
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="md">
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader fontSize="lg" pb={2}>Record Administration</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody pb={4}>
                        <VStack spacing={4}>
                            <Box w="100%" p={3} bg="gray.50" borderRadius="md">
                                <Text mb={0} fontSize="md" fontWeight="semibold">
                                    {selectedMedication?.medication.medicineName}
                                </Text>
                                <HStack mt={2} spacing={3}>
                                    <HStack spacing={1}>
                                        <Calendar size={14} />
                                        <Text mb={0} fontSize="sm" color="gray.600">
                                            {formatDate(selectedMedication?.date || "")}
                                        </Text>
                                    </HStack>
                                    <HStack spacing={1}>
                                        <Clock size={14} />
                                        <Text mb={0} fontSize="sm" color="gray.600">
                                            {TIME_SLOTS.find(s => s.id === selectedMedication?.timeSlot)?.label}{" "}
                                            {TIME_SLOTS.find(s => s.id === selectedMedication?.timeSlot)?.period}
                                        </Text>
                                    </HStack>
                                </HStack>
                            </Box>

                            <FormControl isRequired>
                                <FormLabel fontSize="sm" mb={1}>Status</FormLabel>
                                <Select
                                    size="md"
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    placeholder="Select status"
                                >
                                    <option value="Taken">Taken</option>
                                    <option value="Refused">Refused</option>
                                    <option value="Unable to take">Unable to take</option>
                                </Select>
                            </FormControl>

                            <FormControl isRequired>
                                <FormLabel fontSize="sm" mb={1}>Time</FormLabel>
                                <Input
                                    size="md"
                                    type="time"
                                    value={formData.time}
                                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                                />
                            </FormControl>

                            <FormControl>
                                <FormLabel fontSize="sm" mb={1}>Remarks</FormLabel>
                                <Textarea
                                    size="md"
                                    value={formData.remark}
                                    onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                                    placeholder="Add notes..."
                                    rows={3}
                                />
                            </FormControl>

                            {allVersions.length > 0 && (
                                <Box w="100%">
                                    <HStack
                                        justify="space-between"
                                        cursor="pointer"
                                        onClick={() => setShowHistory(!showHistory)}
                                        p={2}
                                        bg="gray.50"
                                        borderRadius="md"
                                        _hover={{ bg: "gray.100" }}
                                    >
                                        <HStack spacing={2}>
                                            <History size={14} />
                                            <Text mb={0} fontSize="sm" fontWeight="semibold">
                                                History ({allVersions.length} {allVersions.length === 1 ? 'version' : 'versions'})
                                            </Text>
                                        </HStack>
                                        <Text mb={0} fontSize="sm">{showHistory ? "▼" : "▶"}</Text>
                                    </HStack>

                                    {showHistory && (
                                        <VStack align="stretch" spacing={2} mt={2} maxH="200px" overflowY="auto">
                                            {allVersions.map((record, idx) => (
                                                <Box
                                                    key={record.id}
                                                    p={3}
                                                    bg={idx === 0 ? "blue.50" : "white"}
                                                    borderWidth={1}
                                                    borderColor={idx === 0 ? "blue.200" : "gray.200"}
                                                    borderRadius="md"
                                                >
                                                    <HStack justify="space-between" mb={2}>
                                                        <Badge
                                                            colorScheme={getStatusColor(record.administrationStatus)}
                                                            fontSize="xs"
                                                        >
                                                            {record.administrationStatus}
                                                        </Badge>
                                                        <Text mb={0} fontSize="xs" color="gray.500">
                                                            v{record.version} {idx === 0 && "(Current)"}
                                                        </Text>
                                                    </HStack>
                                                    <HStack spacing={3}>
                                                        <HStack spacing={1}>
                                                            <Clock size={12} />
                                                            <Text mb={0} fontSize="xs" color="gray.600">
                                                                {formatDate(record.timestamp, "time")}
                                                            </Text>
                                                        </HStack>
                                                        <HStack spacing={1}>
                                                            <User size={12} />
                                                            <Text mb={0} fontSize="xs" color="gray.600">
                                                                {record.administeredByName}
                                                            </Text>
                                                        </HStack>
                                                    </HStack>
                                                    {record.remark && (
                                                        <Text mb={0} fontSize="xs" color="gray.500" mt={2} fontStyle="italic">
                                                            "{record.remark}"
                                                        </Text>
                                                    )}
                                                </Box>
                                            ))}
                                        </VStack>
                                    )}
                                </Box>
                            )}
                        </VStack>
                    </ModalBody>
                    <ModalFooter pt={2}>
                        <HStack spacing={2} w="100%" justify="flex-end">
                            <Text mb={0} fontSize="sm" color="gray.500">
                                {allVersions.length > 0 ? `Saving as v${allVersions[0].version + 1}` : 'New entry'}
                            </Text>
                            <Box flex={1} />
                            <IconButton
                                aria-label="Cancel"
                                icon={<Text mb={0} fontSize="lg">✕</Text>}
                                size="sm"
                                variant="ghost"
                                onClick={() => setIsModalOpen(false)}
                            />
                            <IconButton
                                aria-label="Save"
                                icon={<Text mb={0} fontSize="lg">✓</Text>}
                                size="sm"
                                colorScheme="teal"
                                onClick={handleSubmitAdministration}
                            />
                        </HStack>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    );
};