import { fetcher } from "@/services/fetcher";
import {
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
    Textarea,
    FormControl,
    FormLabel,
} from "@chakra-ui/react";
import React, { useEffect, useState } from "react";
import { FaCheckCircle, FaFlask, FaEdit } from "react-icons/fa";
import { useUserStore } from "@/stores/user-store";

interface Investigation {
    investigationName: string;
    frequency: string;
    duration: string;
    durationUnit: string;
    startDate: string;
    endDate: string;
    historyId?: string;
    investigationIndex?: number;
    reportStatus?: "Collected" | "Pending" | "Cancelled" | null;
    collectedBy?: string;
    collectedAt?: string;
    resultValue?: string;
    referenceRange?: string;
    collectionNotes?: string;
    isEditing?: boolean;
}

interface AddLabReportFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

export const AddLabReportForm: React.FC<AddLabReportFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
    const [selectedDate, setSelectedDate] = useState<string>(
        new Date().toISOString().split("T")[0]
    );
    const [investigations, setInvestigations] = useState<Investigation[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const toast = useToast();
    const user = useUserStore?.use?.user();

    useEffect(() => {
        const fetchInvestigations = async () => {
            if (!patientId || !admissionId || !selectedDate) return;

            setLoading(true);
            try {
                const response = await fetcher(
                    { path: "/user/get-ipd-investigations" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            date: selectedDate,
                        },
                    }
                );

                if (response?.success && response.data) {
                    const invs = response.data.map((inv: any) => ({
                        ...inv,
                        isEditing: !inv.reportStatus,
                    }));
                    setInvestigations(invs);
                } else {
                    setInvestigations([]);
                }
            } catch (error) {
                console.error("Error fetching investigations:", error);
                toast({
                    title: "Error",
                    description: "Failed to fetch investigations",
                    status: "error",
                    duration: 3000,
                });
                setInvestigations([]);
            } finally {
                setLoading(false);
            }
        };

        fetchInvestigations();
    }, [patientId, admissionId, selectedDate, toast]);

    const isInvestigationActive = (investigation: Investigation): boolean => {
        const today = new Date(selectedDate);
        const startDate = new Date(investigation.startDate);
        const endDate = new Date(investigation.endDate);

        return today >= startDate && today <= endDate;
    };

    const updateInvestigationStatus = (
        index: number,
        status: "Collected" | "Pending" | "Cancelled"
    ) => {
        setInvestigations((prev) =>
            prev.map((inv, i) =>
                i === index ? { ...inv, reportStatus: status, isEditing: true } : inv
            )
        );
    };

    const updateInvestigationField = (
        index: number,
        field: keyof Investigation,
        value: string
    ) => {
        setInvestigations((prev) =>
            prev.map((inv, i) =>
                i === index ? { ...inv, [field]: value } : inv
            )
        );
    };

    const enableEditing = (index: number) => {
        setInvestigations((prev) =>
            prev.map((inv, i) =>
                i === index ? { ...inv, isEditing: true } : inv
            )
        );
    };

    const saveIndividualInvestigation = async (investigation: Investigation, index: number) => {
        if (!investigation.reportStatus) {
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
                { path: "/user/add-ipd-lab-report" },
                {
                    json: {
                        patientId,
                        admissionId,
                        labReport: {
                            investigationName: investigation.investigationName,
                            frequency: investigation.frequency,
                            collectionDate: selectedDate,
                            reportStatus: investigation.reportStatus,
                            resultValue: investigation.resultValue || "",
                            referenceRange: investigation.referenceRange || "",
                            collectionNotes: investigation.collectionNotes || "",
                            historyId: investigation.historyId,
                            investigationIndex: investigation.investigationIndex,
                        },
                    },
                }
            );

            if (response.success) {
                toast({
                    title: "Saved",
                    description: `${investigation.investigationName} report saved`,
                    status: "success",
                    duration: 2000,
                });

                const userName = user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : "Current User";

                setInvestigations((prev) =>
                    prev.map((inv, i) =>
                        i === index ? {
                            ...inv,
                            isEditing: false,
                            collectedBy: userName,
                            collectedAt: new Date().toISOString(),
                        } : inv
                    )
                );


                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to save");
            }
        } catch (error: any) {
            console.error("Error saving lab report:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to save lab report",
                status: "error",
                duration: 3000,
            });
        } finally {
            setSaving(false);
        }
    };

    const saveAllInvestigations = async () => {
        const investigationsToSave = investigations.filter(
            (inv) => inv.reportStatus && inv.isEditing && isInvestigationActive(inv)
        );

        if (investigationsToSave.length === 0) {
            toast({
                title: "No Reports Selected",
                description: "Please select status for at least one investigation",
                status: "warning",
                duration: 2000,
            });
            return;
        }

        setSaving(true);
        try {
            const labReports = investigationsToSave.map((inv) => ({
                investigationName: inv.investigationName,
                frequency: inv.frequency,
                collectionDate: selectedDate,
                reportStatus: inv.reportStatus,
                resultValue: inv.resultValue || "",
                referenceRange: inv.referenceRange || "",
                collectionNotes: inv.collectionNotes || "",
                historyId: inv.historyId,
                investigationIndex: inv.investigationIndex,
            }));

            const response = await fetcher(
                { path: "/user/add-ipd-lab-report-batch" },
                {
                    json: {
                        patientId,
                        admissionId,
                        labReports,
                    },
                }
            );

            if (response.success) {
                toast({
                    title: "Success",
                    description: `${investigationsToSave.length} report(s) saved`,
                    status: "success",
                    duration: 3000,
                });
                if (onSave) onSave();
                if (onCancel) onCancel();
            } else {
                throw new Error(response.message || "Failed to save");
            }
        } catch (error: any) {
            console.error("Error saving all lab reports:", error);
            toast({
                title: "Error",
                description: error.message || "Failed to save lab reports",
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
                    max={new Date().toISOString().split("T")[0]}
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
                        const today = new Date().toISOString().split("T")[0];
                        const newDate = date.toISOString().split("T")[0];
                        if (newDate <= today) {
                            setSelectedDate(newDate);
                        }
                    }}
                    isDisabled={selectedDate === new Date().toISOString().split("T")[0]}
                >
                    →
                </Button>
            </HStack>

            <Divider />


            {loading ? (
                <Text textAlign="center" color="gray.500" py={8}>
                    Loading investigations...
                </Text>
            ) : investigations.length === 0 ? (
                <Text textAlign="center" color="gray.500" py={8}>
                    No investigations prescribed for this date
                </Text>
            ) : (
                <VStack spacing={3} align="stretch" maxH="calc(100vh - 300px)" overflowY="auto">
                    {investigations.map((investigation, index) => {
                        const isActive = isInvestigationActive(investigation);

                        return (
                            <Card
                                key={index}
                                bg={!isActive ? "gray.50" : "white"}
                                borderWidth={1}
                                borderColor={!isActive ? "gray.300" : "gray.200"}
                            >
                                <CardBody>
                                    <VStack align="stretch" spacing={3}>

                                        <HStack justify="space-between">
                                            <VStack align="start" spacing={0}>
                                                <HStack>
                                                    <FaFlask color="#319795" />
                                                    <Text fontWeight="bold" fontSize="lg">
                                                        {investigation.investigationName}
                                                    </Text>
                                                </HStack>
                                                <Text fontSize="sm" color="gray.600">
                                                    Frequency: {investigation.frequency}
                                                </Text>
                                            </VStack>
                                            {!isActive && (
                                                <Badge colorScheme="red">
                                                    Not in suggested period
                                                </Badge>
                                            )}
                                            {isActive && !investigation.reportStatus && (
                                                <Badge colorScheme="yellow">
                                                    Pending
                                                </Badge>
                                            )}
                                            {isActive && investigation.reportStatus && !investigation.isEditing && (
                                                <Badge
                                                    colorScheme={
                                                        investigation.reportStatus === "Collected" ? "green" :
                                                            investigation.reportStatus === "Pending" ? "yellow" : "red"
                                                    }
                                                >
                                                    {investigation.reportStatus}
                                                </Badge>
                                            )}
                                        </HStack>


                                        <HStack fontSize="xs" color="gray.500">
                                            <Text>
                                                Period: {new Date(investigation.startDate).toLocaleDateString()} to{" "}
                                                {new Date(investigation.endDate).toLocaleDateString()}
                                            </Text>
                                            {(investigation.duration || investigation.durationUnit) && (
                                                <Text>
                                                    ({investigation.duration}{investigation.durationUnit ? ` ${investigation.durationUnit}` : ''})
                                                </Text>
                                            )}
                                        </HStack>


                                        {isActive && investigation.reportStatus && !investigation.isEditing && (
                                            <>
                                                <Divider />
                                                <VStack align="stretch" bg="gray.50" p={3} borderRadius="md" spacing={2}>
                                                    <HStack justify="space-between">
                                                        <Text fontSize="xs" fontWeight="bold" color="gray.700">
                                                            Collected by: {investigation.collectedBy}
                                                        </Text>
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
                                                    <Text fontSize="xs" color="gray.600">
                                                        {investigation.collectedAt
                                                            ? new Date(investigation.collectedAt).toLocaleString()
                                                            : "Just now"}
                                                    </Text>
                                                    {investigation.resultValue && (
                                                        <HStack>
                                                            <Text fontSize="xs" fontWeight="bold">Result:</Text>
                                                            <Text fontSize="xs">{investigation.resultValue}</Text>
                                                            {investigation.referenceRange && (
                                                                <Text fontSize="xs" color="gray.500">
                                                                    (Ref: {investigation.referenceRange})
                                                                </Text>
                                                            )}
                                                        </HStack>
                                                    )}
                                                    {investigation.collectionNotes && (
                                                        <Text fontSize="xs" color="gray.600" fontStyle="italic">
                                                            Notes: {investigation.collectionNotes}
                                                        </Text>
                                                    )}
                                                </VStack>
                                            </>
                                        )}


                                        {isActive && (!investigation.reportStatus || investigation.isEditing) && (
                                            <>
                                                <Divider />


                                                <HStack spacing={2}>
                                                    <Text fontSize="sm" fontWeight="medium">Status:</Text>
                                                    <Button
                                                        size="sm"
                                                        leftIcon={<FaCheckCircle />}
                                                        colorScheme={
                                                            investigation.reportStatus === "Collected"
                                                                ? "green"
                                                                : "gray"
                                                        }
                                                        variant={
                                                            investigation.reportStatus === "Collected"
                                                                ? "solid"
                                                                : "outline"
                                                        }
                                                        onClick={() => updateInvestigationStatus(index, "Collected")}
                                                    >
                                                        Collected
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        colorScheme={
                                                            investigation.reportStatus === "Pending"
                                                                ? "yellow"
                                                                : "gray"
                                                        }
                                                        variant={
                                                            investigation.reportStatus === "Pending"
                                                                ? "solid"
                                                                : "outline"
                                                        }
                                                        onClick={() => updateInvestigationStatus(index, "Pending")}
                                                    >
                                                        Pending
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        colorScheme={
                                                            investigation.reportStatus === "Cancelled"
                                                                ? "red"
                                                                : "gray"
                                                        }
                                                        variant={
                                                            investigation.reportStatus === "Cancelled"
                                                                ? "solid"
                                                                : "outline"
                                                        }
                                                        onClick={() => updateInvestigationStatus(index, "Cancelled")}
                                                    >
                                                        Cancelled
                                                    </Button>
                                                </HStack>


                                                {investigation.reportStatus === "Collected" && (
                                                    <VStack spacing={2} align="stretch">
                                                        <HStack spacing={2}>
                                                            <FormControl>
                                                                <FormLabel fontSize="sm" mb={1}>Result Value</FormLabel>
                                                                <Input
                                                                    size="sm"
                                                                    placeholder="Enter result value"
                                                                    value={investigation.resultValue || ""}
                                                                    onChange={(e) => updateInvestigationField(index, "resultValue", e.target.value)}
                                                                />
                                                            </FormControl>
                                                            <FormControl>
                                                                <FormLabel fontSize="sm" mb={1}>Reference Range</FormLabel>
                                                                <Input
                                                                    size="sm"
                                                                    placeholder="e.g., 4.5-11.0"
                                                                    value={investigation.referenceRange || ""}
                                                                    onChange={(e) => updateInvestigationField(index, "referenceRange", e.target.value)}
                                                                />
                                                            </FormControl>
                                                        </HStack>
                                                        <FormControl>
                                                            <FormLabel fontSize="sm" mb={1}>Collection Notes</FormLabel>
                                                            <Textarea
                                                                size="sm"
                                                                placeholder="Add any notes or comments"
                                                                value={investigation.collectionNotes || ""}
                                                                onChange={(e) => updateInvestigationField(index, "collectionNotes", e.target.value)}
                                                                rows={2}
                                                            />
                                                        </FormControl>
                                                    </VStack>
                                                )}


                                                <HStack justify="flex-end">
                                                    <Button
                                                        size="sm"
                                                        colorScheme="teal"
                                                        onClick={() => saveIndividualInvestigation(investigation, index)}
                                                        isLoading={saving}
                                                        isDisabled={!investigation.reportStatus}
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
                <Button
                    colorScheme="teal"
                    onClick={saveAllInvestigations}
                    isLoading={saving}
                    isDisabled={
                        investigations.filter((inv) => inv.reportStatus && inv.isEditing && isInvestigationActive(inv))
                            .length === 0
                    }
                >
                    Save All
                </Button>
            </HStack>
        </VStack>
    );
};
