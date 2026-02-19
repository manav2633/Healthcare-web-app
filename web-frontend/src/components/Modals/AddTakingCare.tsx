import { fetcher } from "@/services/fetcher";
import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
    Button,
    VStack,
    Text,
    useToast,
    HStack,
    Checkbox,
    Box,
    Divider,
} from "@chakra-ui/react";
import { AsyncSelect } from "chakra-react-select";
import { useEffect, useState, useMemo } from "react";
import { useUserStore } from "@/stores/user-store";

interface AddTakingCareProps {
    isOpen: boolean;
    onClose: () => void;
    onSave?: () => void;
}

interface Ward {
    value: number;
    label: string;
}

interface AdmissionItem {
    admissionId: number;
    patientId: number;
    patientName: string;
    patientLastName: string;
    wardName: string;
    roomNumber: string;
    bedNumber: string;
    doctorId: number;
    takingCare?: string; // raw JSON string
}

export const AddTakingCare: React.FC<AddTakingCareProps> = ({
    isOpen,
    onClose,
    onSave,
}) => {
    const [selectedWard, setSelectedWard] = useState<Ward | null>(null);
    const [admissions, setAdmissions] = useState<AdmissionItem[]>([]);
    const [selectedAdmissions, setSelectedAdmissions] = useState<Set<number>>(new Set());
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const toast = useToast();
    const user = useUserStore?.use?.user();

    const currentUserId = user?.id;

    // Calculate which admissions should be auto-selected + disabled
    const lockedAdmissions = useMemo(() => {
        const map = new Map<number, { isLocked: boolean; label: string | null }>();

        admissions.forEach((adm) => {
            if (!currentUserId) {
                map.set(adm.admissionId, { isLocked: false, label: null });
                return;
            }

            const isPrimary = adm.doctorId === currentUserId;
            let isCaretaker = false;

            if (!isPrimary && adm.takingCare) {
                try {
                    const parsed = JSON.parse(adm.takingCare);
                    const caregivers = parsed?.caregivers || [];
                    isCaretaker = caregivers.some((c: any) => c.userId === currentUserId);
                } catch {
                    // silent fail
                }
            }

            if (isPrimary) {
                map.set(adm.admissionId, { isLocked: true, label: "Yours" });
            } else if (isCaretaker) {
                map.set(adm.admissionId, { isLocked: true, label: "yours (caretaker)" });
            } else {
                map.set(adm.admissionId, { isLocked: false, label: null });
            }
        });

        return map;
    }, [admissions, currentUserId]);

    // Auto-select all locked (primary + caretaker) patients
    useEffect(() => {
        if (admissions.length === 0 || !currentUserId) return;

        setSelectedAdmissions((prev) => {
            const next = new Set(prev);
            lockedAdmissions.forEach(({ isLocked }, admissionId) => {
                if (isLocked) {
                    next.add(admissionId);
                }
            });
            return next;
        });
    }, [admissions, lockedAdmissions]);

    useEffect(() => {
        if (selectedWard) {
            fetchAdmissions();
        } else {
            setAdmissions([]);
            setSelectedAdmissions(new Set());
        }
    }, [selectedWard]);

    const findWards = async (inputText: string) => {
        try {
            const response = await fetcher(
                { path: "/admission/wards" },
                { json: { keywords: inputText } }
            );
            if (response?.data) {
                return response.data.map((ward: any) => ({
                    value: ward.id,
                    label: `${ward.name} (${ward.wardType}) - ${ward.department}`,
                }));
            }
            return [];
        } catch {
            return [];
        }
    };

    const fetchAdmissions = async () => {
        if (!selectedWard) return;

        setLoading(true);
        try {
            const response = await fetcher(
                { path: "/admission/list" },
                {
                    json: {
                        wardId: selectedWard.value,
                        status: "ADMITTED",
                        excludeUserId: currentUserId,
                    },
                }
            );

            if (response?.data) {
                setAdmissions(response.data);
            }
        } catch (error) {
            console.error("Error fetching admissions:", error);
            toast({
                title: "Error",
                description: "Failed to fetch admissions",
                status: "error",
                duration: 3000,
            });
        } finally {
            setLoading(false);
        }
    };

    const isLocked = (admissionId: number) => {
        return lockedAdmissions.get(admissionId)?.isLocked ?? false;
    };

    const getLabel = (admissionId: number) => {
        return lockedAdmissions.get(admissionId)?.label ?? null;
    };

    const toggleAdmission = (admissionId: number) => {
        if (isLocked(admissionId)) return;

        setSelectedAdmissions((prev) => {
            const next = new Set(prev);
            if (next.has(admissionId)) {
                next.delete(admissionId);
            } else {
                next.add(admissionId);
            }
            return next;
        });
    };

    const handleSave = async () => {
        if (selectedAdmissions.size === 0) {
            toast({
                title: "No Selection",
                description: "Please select at least one patient",
                status: "warning",
                duration: 2000,
            });
            return;
        }

        setSaving(true);
        try {
            const promises = Array.from(selectedAdmissions).map((admissionId) =>
                fetcher(
                    { path: "/admission/add-taking-care" },
                    {
                        json: {
                            admissionId,
                            userId: currentUserId,
                            userType: user?.roles || "UNKNOWN",
                            userName: `${user?.firstName || ""} ${user?.lastName || ""}`.trim(),
                        },
                    }
                )
            );

            await Promise.all(promises);

            toast({
                title: "Success",
                description: "Patients added to taking care",
                status: "success",
                duration: 3000,
            });

            if (onSave) onSave();
            onClose();
        } catch (error) {
            console.error("Error saving taking care:", error);
            toast({
                title: "Error",
                description: "Failed to add taking care",
                status: "error",
                duration: 3000,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleClose = () => {
        setSelectedWard(null);
        setAdmissions([]);
        setSelectedAdmissions(new Set());
        onClose();
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            size="4xl"
            scrollBehavior="inside"
        >
            <ModalOverlay />
            <ModalContent>
                <ModalHeader fontSize="md" py={3}>Add Patients</ModalHeader>
                <ModalCloseButton />
                <ModalBody>
                    <VStack spacing={4} align="stretch">
                        <Box>
                            <Text fontSize="sm" fontWeight="medium" mb={1}>
                                Ward
                            </Text>
                            <AsyncSelect
                                placeholder="Search ward..."
                                isClearable
                                loadOptions={findWards}
                                onChange={setSelectedWard}
                                value={selectedWard}
                                size="sm"
                                menuPortalTarget={document.body}
                                styles={{
                                    menuPortal: (base) => ({ ...base, zIndex: 9999 })
                                }}
                                defaultOptions
                            />
                        </Box>

                        <Divider my={2} />

                        {loading ? (
                            <Text fontSize="sm" textAlign="center" color="gray.500" py={6}>
                                Loading...
                            </Text>
                        ) : admissions.length === 0 && selectedWard ? (
                            <Text fontSize="sm" textAlign="center" color="gray.500" py={6}>
                                No admitted patients
                            </Text>
                        ) : (
                            <VStack spacing={1} align="stretch" maxH="400px" overflowY="auto">
                                {admissions.map((admission) => {
                                    const admissionId = admission.admissionId;
                                    const locked = isLocked(admissionId);
                                    const label = getLabel(admissionId);
                                    const isSelected = selectedAdmissions.has(admissionId);

                                    return (
                                        <HStack
                                            key={admissionId}
                                            p={2.5}
                                            borderWidth="1px"
                                            borderRadius="md"
                                            borderColor="gray.200"
                                            bg={isSelected || locked ? "gray.100" : "white"}
                                            cursor={locked ? "default" : "pointer"}
                                            onClick={() => !locked && toggleAdmission(admissionId)}
                                            spacing={3}
                                            align="flex-start"
                                        >
                                            <Checkbox
                                                size="sm" mb={0}
                                                mt="3"
                                                isChecked={isSelected || locked}
                                                isDisabled={locked}
                                                onChange={() => !locked && toggleAdmission(admissionId)}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                            <Box flex={1}>
                                                <Text fontSize="sm" mb={0} fontWeight="medium">
                                                    {admission.patientName} {admission.patientLastName}
                                                </Text>
                                                <Text fontSize="xs" mb={0} color="gray.600" mt={0.5}>
                                                    Room {admission.roomNumber} • Bed {admission.bedNumber}
                                                </Text>
                                            </Box>

                                            {label && (
                                                <Text fontSize="xs" color="gray.500" mt={1}>
                                                    {label}
                                                </Text>
                                            )}
                                        </HStack>
                                    );
                                })}
                            </VStack>
                        )}
                    </VStack>
                </ModalBody>

                <ModalFooter px={5} py={3}>
                    <Button
                        size="sm"
                        variant="ghost"
                        mr={2}
                        onClick={handleClose}
                    >
                        Cancel
                    </Button>
                    <Button
                        size="sm"
                        colorScheme="gray"
                        onClick={handleSave}
                        isLoading={saving}
                        isDisabled={selectedAdmissions.size === 0}
                    >
                        Add
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};