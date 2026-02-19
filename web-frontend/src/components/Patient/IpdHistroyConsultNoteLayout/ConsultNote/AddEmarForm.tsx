import { fetcher } from "@/services/fetcher";
import {
    Box,
    Button,
    Card,
    CardBody,
    Divider,
    HStack,
    Input,
    Text,
    VStack,
    Badge,
    useToast,
    Spinner,
} from "@chakra-ui/react";
import React, { useEffect, useState } from "react";
import { FaCheckCircle, FaTimesCircle, FaBan, FaEdit } from "react-icons/fa";
import { useUserStore } from "@/stores/user-store";

interface Medication {
    medicineName: string;
    dosage: string;
    duration?: string;
    durationUnit?: string;
    whenToTake: string;
    startDate: string;
    endDate: string;
    remark?: string;
    historyId?: string;
    medicationIndex?: number;
    administrationStatus?: "Taken" | "Refused" | "Unable to take" | null;
    administeredBy?: string;
    administeredAt?: string;
    administrationRemark?: string;
    isEditing?: boolean;
}

interface AddEmarFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

export const AddEmarForm: React.FC<AddEmarFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
    const [selectedDate, setSelectedDate] = useState<string>(
        new Date().toISOString().split("T")[0]
    );
    const [medications, setMedications] = useState<Medication[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const toast = useToast();
    const user = useUserStore?.use?.user();

    useEffect(() => {
        const fetchMedications = async () => {
            if (!patientId || !admissionId || !selectedDate) return;

            setLoading(true);
            try {
                const response = await fetcher(
                    { path: "/user/get-ipd-medications" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            date: selectedDate,
                        },
                    }
                );

                if (response?.success && response.data) {
                    const meds = response.data.map((med: any) => ({
                        ...med,
                        isEditing: !med.administrationStatus,
                    }));
                    setMedications(meds);
                } else {
                    setMedications([]);
                }
            } catch (error) {
                console.error("Error fetching medications:", error);
                toast({
                    title: "Error",
                    description: "Failed to fetch medications",
                    status: "error",
                    duration: 3000,
                });
                setMedications([]);
            } finally {
                setLoading(false);
            }
        };

        fetchMedications();
    }, [patientId, admissionId, selectedDate, toast]);

    const isMedicationActive = (medication: Medication): boolean => {
        const today = new Date(selectedDate);
        const startDate = new Date(medication.startDate);
        const endDate = new Date(medication.endDate);

        return today >= startDate && today <= endDate;
    };

    const isSelectedDateFuture = (): boolean => {
        const selected = new Date(selectedDate);
        const today = new Date();
        selected.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);
        return selected > today;
    };

    const updateMedicationStatus = (
        index: number,
        status: "Taken" | "Refused" | "Unable to take"
    ) => {
        setMedications((prev) =>
            prev.map((med, i) =>
                i === index ? { ...med, administrationStatus: status, isEditing: true } : med
            )
        );
    };

    const enableEditing = (index: number) => {
        setMedications((prev) =>
            prev.map((med, i) =>
                i === index ? { ...med, isEditing: true } : med
            )
        );
    };

    const saveIndividualMedication = async (medication: Medication, index: number) => {
        if (!medication.administrationStatus) {
            toast({
                title: "No Status Selected",
                description: "Please select a status before saving",
                status: "warning",
                duration: 2000,
            });
            return;
        }

        setSaving(true);
        try {
            const response = await fetcher(
                { path: "/user/add-ipd-emar" },
                {
                    json: {
                        patientId,
                        admissionId,
                        emarRecord: {
                            medicineName: medication.medicineName,
                            dosage: medication.dosage,
                            whenToTake: medication.whenToTake,
                            administrationDate: selectedDate,
                            administrationStatus: medication.administrationStatus,
                            remark: medication.remark || "",
                            historyId: medication.historyId,
                            medicationIndex: medication.medicationIndex,
                        },
                    },
                }
            );

            if (response.success) {
                toast({
                    title: "Saved",
                    description: `${medication.medicineName} marked as ${medication.administrationStatus}`,
                    status: "success",
                    duration: 2000,
                });

                const userName = user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : "Current User";

                setMedications((prev) =>
                    prev.map((med, i) =>
                        i === index ? {
                            ...med,
                            isEditing: false,
                            administeredBy: userName,
                            administeredAt: new Date().toISOString(),
                        } : med
                    )
                );


                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to save");
            }
        } catch (error: any) {
            console.error("Error saving medication:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to save medication",
                status: "error",
                duration: 3000,
            });
        } finally {
            setSaving(false);
        }
    };

    const saveAllMedications = async () => {
        const medicationsToSave = medications.filter(
            (med) => med.administrationStatus && med.isEditing && isMedicationActive(med)
        );

        if (medicationsToSave.length === 0) {
            toast({
                title: "No Medications Selected",
                description: "Please select status for at least one medication",
                status: "warning",
                duration: 2000,
            });
            return;
        }

        setSaving(true);
        try {
            const emarRecords = medicationsToSave.map((med) => ({
                medicineName: med.medicineName,
                dosage: med.dosage,
                whenToTake: med.whenToTake,
                administrationDate: selectedDate,
                administrationStatus: med.administrationStatus,
                remark: med.remark || "",
                historyId: med.historyId,
                medicationIndex: med.medicationIndex,
            }));

            const response = await fetcher(
                { path: "/user/add-ipd-emar-batch" },
                {
                    json: {
                        patientId,
                        admissionId,
                        emarRecords,
                    },
                }
            );

            if (response.success) {
                toast({
                    title: "Success",
                    description: `${medicationsToSave.length} medication(s) saved`,
                    status: "success",
                    duration: 3000,
                });
                if (onSave) onSave();
                if (onCancel) onCancel();
            } else {
                throw new Error(response.message || "Failed to save");
            }
        } catch (error: any) {
            console.error("Error saving all medications:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to save medications",
                status: "error",
                duration: 3000,
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <VStack spacing={4} align="stretch">

            <HStack spacing={2} justify="center">
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                        const date = new Date(selectedDate);
                        date.setDate(date.getDate() - 1);
                        setSelectedDate(date.toISOString().split("T")[0]);
                    }}
                >
                    ←
                </Button>
                <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    size="md"
                    w="200px"
                    textAlign="center"
                />
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                        const date = new Date(selectedDate);
                        date.setDate(date.getDate() + 1);
                        setSelectedDate(date.toISOString().split("T")[0]);
                    }}
                >
                    →
                </Button>
            </HStack>

            <Divider />


            {loading ? (
                <Text textAlign="center" color="gray.500" py={8}>
                    Loading medications...
                </Text>
            ) : medications.length === 0 ? (
                <Text textAlign="center" color="gray.500" py={8}>
                    No medications prescribed for this date
                </Text>
            ) : (
                <VStack spacing={3} align="stretch" maxH="calc(100vh - 300px)" overflowY="auto">
                    {medications.map((medication, index) => {
                        const isActive = isMedicationActive(medication);

                        return (
                            <Card
                                key={index}
                                bg={!isActive ? "gray.50" : isSelectedDateFuture() ? "blue.50" : "white"}
                                borderWidth={1}
                                borderColor={!isActive ? "gray.300" : isSelectedDateFuture() ? "blue.300" : "gray.200"}
                            >
                                <CardBody>
                                    <VStack align="stretch" spacing={3}>

                                        <HStack justify="space-between">
                                            <VStack align="start" spacing={0}>
                                                <Text fontWeight="bold" fontSize="lg">
                                                    {medication.medicineName}
                                                </Text>
                                                <Text fontSize="sm" color="gray.600">
                                                    {medication.dosage} • {medication.whenToTake}
                                                </Text>
                                            </VStack>
                                            {!isActive && (
                                                <Badge colorScheme="red">
                                                    Not in suggested period
                                                </Badge>
                                            )}
                                            {isActive && isSelectedDateFuture() && (
                                                <Badge colorScheme="blue">
                                                    Scheduled
                                                </Badge>
                                            )}
                                            {isActive && !isSelectedDateFuture() && !medication.administrationStatus && (
                                                <Badge colorScheme="yellow">
                                                    Pending
                                                </Badge>
                                            )}
                                            {isActive && !isSelectedDateFuture() && medication.administrationStatus && !medication.isEditing && (
                                                <Badge
                                                    colorScheme={
                                                        medication.administrationStatus === "Taken" ? "green" :
                                                            medication.administrationStatus === "Refused" ? "orange" : "red"
                                                    }
                                                >
                                                    {medication.administrationStatus}
                                                </Badge>
                                            )}
                                        </HStack>


                                        <HStack fontSize="xs" color="gray.500">
                                            <Text>
                                                Period: {new Date(medication.startDate).toLocaleDateString()} to{" "}
                                                {new Date(medication.endDate).toLocaleDateString()}
                                            </Text>
                                            {(medication.duration || medication.durationUnit) && (
                                                <Text>
                                                    ({medication.duration}{medication.durationUnit ? ` ${medication.durationUnit}` : ''})
                                                </Text>
                                            )}
                                        </HStack>

                                        {medication.remark && (
                                            <Text fontSize="sm" color="gray.600" fontStyle="italic">
                                                Note: {medication.remark}
                                            </Text>
                                        )}


                                        {isActive && !isSelectedDateFuture() && medication.administrationStatus && !medication.isEditing && (
                                            <>
                                                <Divider />
                                                <HStack justify="space-between" bg="gray.50" p={2} borderRadius="md">
                                                    <VStack align="start" spacing={0}>
                                                        <Text fontSize="xs" fontWeight="bold" color="gray.700">
                                                            Administered by: {medication.administeredBy}
                                                        </Text>
                                                        <Text fontSize="xs" color="gray.600">
                                                            {medication.administeredAt
                                                                ? new Date(medication.administeredAt).toLocaleString()
                                                                : "Just now"}
                                                        </Text>
                                                        {medication.administrationRemark && (
                                                            <Text fontSize="xs" color="gray.600" fontStyle="italic">
                                                                Note: {medication.administrationRemark}
                                                            </Text>
                                                        )}
                                                    </VStack>
                                                    <Button
                                                        size="xs"
                                                        leftIcon={<FaEdit />}
                                                        colorScheme="blue"
                                                        variant="ghost"
                                                        onClick={() => enableEditing(index)}
                                                    >
                                                        Edit
                                                    </Button>
                                                </HStack>
                                            </>
                                        )}


                                        {isActive && !isSelectedDateFuture() && (!medication.administrationStatus || medication.isEditing) && (
                                            <>
                                                <Divider />
                                                <HStack spacing={2} justify="space-between">
                                                    <HStack spacing={2}>
                                                        <Button
                                                            size="sm"
                                                            leftIcon={<FaCheckCircle />}
                                                            colorScheme={
                                                                medication.administrationStatus === "Taken"
                                                                    ? "green"
                                                                    : "gray"
                                                            }
                                                            variant={
                                                                medication.administrationStatus === "Taken"
                                                                    ? "solid"
                                                                    : "outline"
                                                            }
                                                            onClick={() => updateMedicationStatus(index, "Taken")}
                                                        >
                                                            Taken
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            leftIcon={<FaTimesCircle />}
                                                            colorScheme={
                                                                medication.administrationStatus === "Refused"
                                                                    ? "orange"
                                                                    : "gray"
                                                            }
                                                            variant={
                                                                medication.administrationStatus === "Refused"
                                                                    ? "solid"
                                                                    : "outline"
                                                            }
                                                            onClick={() => updateMedicationStatus(index, "Refused")}
                                                        >
                                                            Refused
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            leftIcon={<FaBan />}
                                                            colorScheme={
                                                                medication.administrationStatus === "Unable to take"
                                                                    ? "red"
                                                                    : "gray"
                                                            }
                                                            variant={
                                                                medication.administrationStatus === "Unable to take"
                                                                    ? "solid"
                                                                    : "outline"
                                                            }
                                                            onClick={() =>
                                                                updateMedicationStatus(index, "Unable to take")
                                                            }
                                                        >
                                                            Unable to take
                                                        </Button>
                                                    </HStack>
                                                    <Button
                                                        size="sm"
                                                        colorScheme="teal"
                                                        onClick={() => saveIndividualMedication(medication, index)}
                                                        isLoading={saving}
                                                        isDisabled={!medication.administrationStatus}
                                                    >
                                                        Save
                                                    </Button>
                                                </HStack>
                                            </>
                                        )}
                                    </VStack>
                                </CardBody>
                            </Card>
                        );
                    })}
                </VStack>
            )}


            <Divider />
            <HStack justify="flex-end">
                <Button variant="ghost" onClick={onCancel}>
                    Cancel
                </Button>
                {!isSelectedDateFuture() && (
                    <Button
                        colorScheme="teal"
                        onClick={saveAllMedications}
                        isLoading={saving}
                        isDisabled={
                            medications.filter((m) => m.administrationStatus && m.isEditing && isMedicationActive(m))
                                .length === 0
                        }
                    >
                        Save All
                    </Button>
                )}
            </HStack>
        </VStack>
    );
};
