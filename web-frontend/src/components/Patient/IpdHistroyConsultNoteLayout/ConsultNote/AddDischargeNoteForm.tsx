






//working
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
    Wrap,
    WrapItem,
    Select,
    Switch,
    IconButton,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalCloseButton,
    ModalFooter,
    Badge,
    Flex,
    useDisclosure,
    RadioGroup,
    Radio,
} from "@chakra-ui/react";
import { AddIcon } from "@chakra-ui/icons";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import AsyncSelect from "react-select/async";
import { generateDischargePDF } from "@/utils/dischargePdfGenerator";
import { useConsultationStore } from "@/stores/consultation-store";
import { Edit, MoreVertical, PlusIcon, StopCircle, Trash2, XCircle } from "lucide-react";
import {
    Menu,
    MenuButton,
    MenuList,
    MenuItem,
} from "@chakra-ui/react";
import { useRouter } from "next/router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

// Zod schema for full form validation
const dischargeNoteSchema = z.object({
    // Step 1
    dischargeService: z.string().optional(),
    primaryDiagnosis: z.string().min(1, "Required"),
    indicationForAdmission: z.string().optional(),
    hospitalCourse: z.string().min(1, "Required"),
    consults: z.array(z.string()).optional(),
    investigations: z.string().optional(),
    diagnosticStudies: z.string().optional(),
    procedures: z.array(z.string()).optional(),
    treatmentDuringAdmission: z.string().optional(),

    // Step 2
    physicalExam: z.array(z.string()).optional(),
    disposition: z.string().min(1, "Required"),
    conditionAtDischarge: z.string().min(1, "Required"),
    dischargeType: z.enum(["DAMA", "LAMA", "Planned", "Against Medical Advice", "Expired"], {
        required_error: "Discharge type is required",
    }),
    showVitalsAtDischarge: z.boolean().optional(),
    linesAndTubesRemoved: z.boolean().optional(),
    dischargeDate: z.string().optional(),

    // Step 3
    homeMedications: z.array(z.any()).optional(),
    followUpDoctor: z.any().nullable().optional(),
    followUpDate: z.string().min(1, "Required"),
    followUpType: z.enum(["In person", "Tele"], {
        required_error: "Follow-up type is required",
    }),
    patientInstructions: z.string().optional(),
});

export type DischargeNoteFormData = z.infer<typeof dischargeNoteSchema>;

interface AddDischargeNoteFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
    onOpenMedicationPanel?: () => void;
    medications?: any[];
    medicationRefreshTrigger: any;
    onEditMedication?: (index: number, medication: any) => void;
}

interface Order {
    id: string;
    type: "investigation" | "medication" | "consultation" | "diet_nutrition" | "nursing_care" | "transfer" | "discharge";
    name: string;
    timestamp: string;
    createdBy: string;
    createdByName: string;
    details: any;
    status?: "active" | "discontinued";
    stoppedDate?: string;
    discontinuedDate?: string;
    discontinuedReason?: string;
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

export const AddDischargeNoteForm: React.FC<AddDischargeNoteFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
    onOpenMedicationPanel,
    onEditMedication,
    medications = [],
    medicationRefreshTrigger,
}) => {
    const activeTabIndex = useConsultationStore.use.activeTabIndex();
    const closeTab = useConsultationStore.getState().closeTab;
    const router = useRouter();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const [selectedConsult, setSelectedConsult] = useState("");
    const [selectedProcedure, setSelectedProcedure] = useState("");
    const [showPhysicalExamModal, setShowPhysicalExamModal] = useState(false);
    const [physicalExamConfig, setPhysicalExamConfig] = useState<PhysicalExamConfig | null>(null);
    const [examFindings, setExamFindings] = useState<Record<string, "normal" | "abnormal">>({});
    const [ipdOrders, setIpdOrders] = useState<Order[]>([]);
    const [isLoadingOrders, setIsLoadingOrders] = useState(false);
    const [selectedMedication, setSelectedMedication] = useState<any>(null);
    const [stopDays, setStopDays] = useState<number>(1);
    const [discontinueReason, setDiscontinueReason] = useState<string>("");
    const [lastProcessedTrigger, setLastProcessedTrigger] = useState(0);
    const [showVitalsData, setShowVitalsData] = useState(false);
    const [vitalsData, setVitalsData] = useState<any>(null);
    const stopModalDisclosure = useDisclosure();
    const discontinueModalDisclosure = useDisclosure();
    const tabs = useConsultationStore.use.tabs();
    const activePatient = tabs[activeTabIndex]?.patient;
    const [currentMedications, setCurrentMedications] = useState<any[]>([]);
    const [fullHandpData, setFullHandpData] = useState<any>(null);
    const {
        control,
        handleSubmit,
        setValue,
        getValues,
        watch,
        formState: { errors, isDirty },
    } = useForm<DischargeNoteFormData>({
        resolver: zodResolver(dischargeNoteSchema),
        mode: "onChange",
        defaultValues: {
            dischargeService: "",
            primaryDiagnosis: "",
            indicationForAdmission: "",
            hospitalCourse: "",
            consults: [],
            investigations: "",
            diagnosticStudies: "",
            procedures: [],
            treatmentDuringAdmission: "",
            physicalExam: [],
            disposition: "",
            conditionAtDischarge: "",
            dischargeType: undefined,
            showVitalsAtDischarge: false,
            linesAndTubesRemoved: false,
            dischargeDate: new Date().toISOString().split("T")[0],
            homeMedications: [],
            followUpDoctor: null,
            followUpDate: "",
            followUpType: undefined,
            patientInstructions: "",
        },
    });

    const formData = watch();

    useEffect(() => {
        fetchPhysicalExamConfig();
        fetchIpdOrders();
        loadHistoryAndPhysical();
    }, []);

    const handleNext = () => {
        if (currentStep === 1) {
            if (!formData?.primaryDiagnosis || !formData?.hospitalCourse) {
                toast.error("Please fill required fields");
                return;
            }
        } else if (currentStep === 2) {
            if (!formData?.disposition || !formData?.conditionAtDischarge || !formData?.dischargeType) {
                toast.error("Please fill required fields");
                return;
            }
        }
        setCurrentStep((prev) => Math.min(prev + 1, 3));
    };

    const handleBack = () => {
        setCurrentStep((prev) => Math.max(prev - 1, 1));
    };

    const onSubmit = async (data: DischargeNoteFormData) => {
        setIsSubmitting(true);
        console.log('ADD DISCHARGE NOTE FNUCTION', data)
        try {
            const dischargeNote = {
                ...data,
                followUpDoctor: data.followUpDoctor
                    ? {
                        id: data.followUpDoctor.value,
                        name: data.followUpDoctor.label,
                    }
                    : null,
                homeMedications: data.homeMedications.map((med) => ({
                    id: med?.id,
                    medicineName: med?.medicineName,
                    dosage: med?.dosage,
                    duration: med?.duration,
                    whenToTake: med?.whenToTake,
                })),
            };

            const response = await fetcher(
                { path: "/user/add-discharge-note" },
                {
                    json: {
                        patientId,
                        admissionId,
                        dischargeNote,
                    },
                }
            );

            if (response?.success) {
                toast.success("Discharge note saved successfully");
                closeTab(activeTabIndex);
                try {
                    await downloadDischargePdf();
                } catch (pdfError) {
                    console.error("Error downloading PDF:", pdfError);
                    toast.warning("Note saved but PDF download failed");
                }
                router.push("/admission");
                handleReset();
                if (onSave) onSave();
            } else {
                throw new Error(response?.message || "Failed to save discharge note");
            }
        } catch (error: any) {
            console.error("Error saving discharge note:", error);
            toast.error(error.message || "Error saving discharge note");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setValue("dischargeService", "");
        setValue("primaryDiagnosis", "");
        setValue("indicationForAdmission", "");
        setValue("hospitalCourse", "");
        setValue("consults", []);
        setValue("investigations", "");
        setValue("diagnosticStudies", "");
        setValue("procedures", []);
        setValue("treatmentDuringAdmission", "");
        setValue("physicalExam", []);
        setValue("disposition", "");
        setValue("conditionAtDischarge", "");
        setValue("dischargeType", undefined);
        setValue("showVitalsAtDischarge", false);
        setValue("linesAndTubesRemoved", false);
        setValue("dischargeDate", new Date().toISOString().split("T")[0]);
        setValue("homeMedications", []);
        setValue("followUpDoctor", null);
        setValue("followUpDate", "");
        setValue("followUpType", undefined);
        setValue("patientInstructions", "");
        setCurrentStep(1);
    };

    const handleCancel = () => {
        handleReset();
        if (onCancel) onCancel();
    };

    const addToArray = (field: keyof DischargeNoteFormData, value: string) => {
        if (value.trim()) {
            const current = getValues(field) as string[];
            setValue(field, [...(current || []), value], { shouldDirty: true });
        }
    };

    const removeFromArray = (field: keyof DischargeNoteFormData, index: number) => {
        const current = getValues(field) as string[];
        setValue(
            field,
            (current || []).filter((_, idx) => idx !== index),
            { shouldDirty: true }
        );
    };

    const handleAddProcedure = () => {
        if (selectedProcedure && !formData?.procedures.includes(selectedProcedure)) {
            addToArray("procedures", selectedProcedure);
            setSelectedProcedure("");
        }
    };

    const fetchPhysicalExamConfig = async () => {
        try {
            const response = await fetcher({ path: "/physical-examination/get" }, { json: { userId: 1 } });
            if (response?.access) {
                setPhysicalExamConfig(response.access);
            }
        } catch (error) {
            console.error("Error fetching physical exam config:", error);
        }
    };

    const fetchIpdOrders = async () => {
        setIsLoadingOrders(true);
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
                const allOrders: Order[] = response.data.map((order: any) => {
                    let orderName = "";
                    if (order?.type === "investigation") {
                        orderName = order?.investigationName;
                    } else if (order?.type === "medication") {
                        orderName = order?.medicineName;
                    } else if (order?.type === "consultation") {
                        orderName = order?.consultationType;
                    }

                    return {
                        id: order?.id || `${order?.type}-${order?.timestamp}`,
                        type: order?.type,
                        name: orderName,
                        timestamp: order?.timestamp,
                        createdBy: order?.createdBy,
                        createdByName: order?.createdByName,
                        details: order,
                        stoppedDate: order?.stoppedDate,
                        discontinuedDate: order?.discontinuedDate,
                        discontinuedReason: order?.discontinuedReason,
                    };
                });
                setIpdOrders(allOrders);
            }
        } catch (error) {
            console.error("Error fetching IPD orders:", error);
        } finally {
            setIsLoadingOrders(false);
        }
    };

    const findDoctors = async (inputText: string) => {
        try {
            const res = await fetcher({ path: `/user/doctors` }, { json: { keywords: inputText } });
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
        const current = getValues("homeMedications");
        const isSelected = current.some((med) => med?.id === medication.id);
        if (isSelected) {
            setValue(
                "homeMedications",
                current.filter((med) => med?.id !== medication.id),
                { shouldDirty: true }
            );
        } else {
            setValue("homeMedications", [...current, medication], { shouldDirty: true });
        }
    };

    const downloadDischargePdf = async () => {
        try {
            const response = await fetcher(
                { path: "/user/get-discharge-summary-data", shouldShowLoader: true },
                { json: { patientId, admissionId } }
            );
            if (!response || !response.data) {
                throw new Error("Failed to fetch discharge summary data");
            }
            const { patient, admission, doctor, latestDischargeNote, historyData } = response.data;

            const calculateAge = (dob: string) => {
                const birthDate = new Date(dob);
                const today = new Date();
                let age = today.getFullYear() - birthDate.getFullYear();
                const monthDiff = today.getMonth() - birthDate.getMonth();
                if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                    age--;
                }
                return age;
            };

            const patientInfo = {
                name: `${patient.firstName || ""} ${patient.lastName || ""}`.trim(),
                age: patient.dateOfBirth ? calculateAge(patient.dateOfBirth) : 0,
                gender: patient.gender || "N/A",
                mobile: patient.mobile || "N/A",
                patientId: patient.patientId,
                admissionDate: admission.admissionDate || new Date().toISOString(),
                dischargeDate: formData?.dischargeDate || new Date().toISOString(),
            };

            const activeExams = getActivePhysicalExams();
            const dischargeNoteData = latestDischargeNote?.dischargeNote || {};
            const dischargePdfData = {
                hospitalCourse: dischargeNoteData.hospitalCourse || {
                    dischargeService: formData?.dischargeService,
                    primaryDiagnosis: formData?.primaryDiagnosis,
                    indicationForAdmission: formData?.indicationForAdmission,
                    hospitalCourse: formData?.hospitalCourse,
                    consults: formData?.consults,
                    investigations: formData?.investigations,
                    diagnosticStudies: formData?.diagnosticStudies,
                    procedures: formData?.procedures,
                    treatmentDuringAdmission: formData?.treatmentDuringAdmission,
                },
                dischargePlan: dischargeNoteData.dischargePlan || {
                    physicalExam: activeExams,
                    disposition: formData?.disposition,
                    conditionAtDischarge: formData?.conditionAtDischarge,
                    dischargeType: formData?.dischargeType,
                    showVitalsAtDischarge: formData?.showVitalsAtDischarge,
                    vitals: formData?.showVitalsAtDischarge
                        ? historyData.vitalsHistory?.[historyData.vitalsHistory.length - 1] || {}
                        : undefined,
                    linesAndTubesRemoved: formData?.linesAndTubesRemoved,
                    dischargeDate: formData?.dischargeDate,
                },
                followUp: dischargeNoteData.followUp || {
                    followUpDate: formData?.followUpDate,
                    followUpType: formData?.followUpType,
                    followUpDoctor: formData?.followUpDoctor || { id: 0, name: "N/A" },
                    homeMedications: formData?.homeMedications,
                    patientInstructions: formData?.patientInstructions,
                },
            };

            const doctorName = doctor ? `${doctor.firstName || ""} ${doctor.lastName || ""}`.trim() : "Unknown";
            generateDischargePDF(patientInfo, dischargePdfData, historyData, doctorName);
            toast.success("Discharge summary PDF generated successfully!");
        } catch (error) {
            console.error("Error generating PDF:", error);
            toast.error("Failed to generate discharge summary PDF");
            throw error;
        }
    };

    const getActivePhysicalExams = () => {
        if (!physicalExamConfig) return [];
        return Object.entries(physicalExamConfig)
            .filter(([_, data]) => data.enabled)
            .map(([key, data]) => ({
                id: key,
                label: data?.label,
                findings: data.findings,
            }));
    };

    const toggleExamFinding = (sectionId: string, finding: string) => {
        setExamFindings((prev) => {
            const findingKey = `${sectionId}-${finding}`;
            const currentStatus = prev[findingKey];
            let newStatus: "normal" | "abnormal" | undefined;
            if (!currentStatus) newStatus = "normal";
            else if (currentStatus === "normal") newStatus = "abnormal";
            else newStatus = undefined;
            const newFindings = { ...prev };
            if (newStatus) newFindings[findingKey] = newStatus;
            else delete newFindings[findingKey];
            return newFindings;
        });
    };

    const setExamFindingStatus = (sectionId: string, finding: string, status: "normal" | "abnormal") => {
        setExamFindings((prev) => ({
            ...prev,
            [`${sectionId}-${finding}`]: status,
        }));
    };

    const handleSavePhysicalExam = () => {
        const selectedFindings: string[] = [];
        Object.entries(examFindings).forEach(([key, status]) => {
            const [section, ...findingParts] = key.split("-");
            const finding = findingParts.join("-");
            selectedFindings.push(`${finding} (${status})`);
        });
        setValue("physicalExam", selectedFindings, { shouldDirty: true });
        setShowPhysicalExamModal(false);
        toast.success("Physical exam findings saved");
    };

    const handleAddConsult = () => {
        if (selectedConsult && !formData?.consults.includes(selectedConsult)) {
            addToArray("consults", selectedConsult);
            setSelectedConsult("");
        }
    };

    const activePhysicalExams = getActivePhysicalExams();

    const handleStopOrder = async () => {
        if (!selectedMedication || !stopDays || stopDays < 1) {
            toast.error("Please enter valid number of days (minimum 1)");
            return;
        }

        if (selectedMedication.type === "CURRENT_MEDICATION") {
            await handleStopCurrentMedication(selectedMedication, stopDays);
        } else {
            // Original IPD stop logic
            try {
                const response = await fetcher(
                    { path: "/user/stop-order" },
                    {
                        json: {
                            orderId: selectedMedication.id,
                            orderType: "medication",
                            stoppedDate: new Date().toISOString(),
                            stoppedDays: stopDays,
                            patientId,
                            admissionId,
                        },
                    }
                );
                if (response?.success) {
                    toast.success(`Order stopped for ${stopDays} day(s)`);
                    stopModalDisclosure.onClose();
                    setStopDays(1);
                    setSelectedMedication(null);
                    await fetchIpdOrders();
                } else {
                    throw new Error(response.message || "Failed to stop order");
                }
            } catch (error: any) {
                console.error("Error stopping order:", error);
                toast.error(error.message || "Failed to stop order");
            }
        }
    };

    const handleDiscontinueOrder = async () => {
        if (!selectedMedication) return;

        if (selectedMedication.type === "CURRENT_MEDICATION") {
            await handleDiscontinueCurrentMedication(selectedMedication, discontinueReason);
        } else {
            // Original IPD discontinue logic
            try {
                const response = await fetcher(
                    { path: "/user/discontinue-order" },
                    {
                        json: {
                            orderId: selectedMedication.id,
                            orderType: "medication",
                            discontinuedDate: new Date().toISOString(),
                            discontinuedReason: discontinueReason,
                            patientId,
                            admissionId,
                        },
                    }
                );
                if (response?.success) {
                    toast.success("Order discontinued successfully");
                    const current = getValues("homeMedications");
                    setValue(
                        "homeMedications",
                        current.filter((med) => med?.id !== selectedMedication.id),
                        { shouldDirty: true }
                    );
                    discontinueModalDisclosure.onClose();
                    setDiscontinueReason("");
                    setSelectedMedication(null);
                    await fetchIpdOrders();
                } else {
                    throw new Error(response.message || "Failed to discontinue order");
                }
            } catch (error: any) {
                console.error("Error discontinuing order:", error);
                toast.error(error.message || "Failed to discontinue order");
            }
        }
    };
    // Handle stop for CURRENT MEDICATION (from H&P)
    const handleStopCurrentMedication = async (medication: any, days: number) => {
        const updatedMed = {
            ...medication,
            stoppedDate: new Date().toISOString(),
            stoppedDays: days.toString(),
        };

        const updatedCurrentMeds = currentMedications.map((m) =>
            m.id === medication.id ? updatedMed : m
        );

        const success = await saveHandPData({
            current_medications: updatedCurrentMeds,
        });

        if (success) {
            setCurrentMedications(updatedCurrentMeds);
            // Also update form selection if needed
            const currentHomeMeds = getValues("homeMedications");
            setValue(
                "homeMedications",
                currentHomeMeds.map((m) => (m.id === medication.id ? updatedMed : m)),
                { shouldDirty: true }
            );
            stopModalDisclosure.onClose();
            setStopDays(1);
            setSelectedMedication(null);
        }
    };

    // Handle discontinue for CURRENT MEDICATION (from H&P)
    const handleDiscontinueCurrentMedication = async (medication: any, reason: string) => {
        const updatedMed = {
            ...medication,
            discontinuedDate: new Date().toISOString(),
            discontinuedReason: reason,
        };

        const updatedCurrentMeds = currentMedications.map((m) =>
            m.id === medication.id ? updatedMed : m
        );

        const success = await saveHandPData({
            current_medications: updatedCurrentMeds,
        });

        if (success) {
            setCurrentMedications(updatedCurrentMeds);
            // Remove from homeMedications if selected
            const currentHomeMeds = getValues("homeMedications");
            setValue(
                "homeMedications",
                currentHomeMeds.filter((m) => m.id !== medication.id),
                { shouldDirty: true }
            );
            discontinueModalDisclosure.onClose();
            setDiscontinueReason("");
            setSelectedMedication(null);
        }
    };
    const loadHistoryAndPhysical = async () => {
        try {
            const response = await fetcher(
                { path: "/user/get-history-physical" },
                { json: { patientId, admissionId } }
            );

            if (response?.success) {
                const handp = response.data?.handp || {};
                setFullHandpData(handp); // assuming you added this state

                // Load clinical summary
                if (handp?.active_problems_collection?.length > 0) {
                    const { clinical_summary, chief_complain } = handp.active_problems_collection[0];
                    if (clinical_summary) {
                        setValue("primaryDiagnosis", clinical_summary, { shouldDirty: true });
                        setValue("indicationForAdmission", chief_complain, { shouldDirty: true });
                    }
                }

                // Process current medications with UNIQUE id
                const currentMeds = handp?.current_medications || [];
                const medicationsWithId = currentMeds.map((med:any, idx:any) => ({
                    ...med,
                    type: "CURRENT_MEDICATION",
                    composition_display: med?.composition_display,
                    // Generate unique frontend-only id
                    id: `current_med_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 9)}`,
                }));

                // Filter only active ones
                const activeCurrentMeds = medicationsWithId.filter((med:any) => {
                    const status = calculateRawMedicationStatus(med);
                    return status === "active";
                });

                setCurrentMedications(activeCurrentMeds);
            }
        } catch (error) {
            console.error("Failed to load H&P:", error);
            toast.error("Failed to load clinical summary");
        }
    };
    const saveHandPData = async (handpPartial: any) => {
        if (!patientId || !admissionId || !fullHandpData) {
            toast.error("Missing data");
            return false;
        }

        try {
            // Deep clone to avoid mutating state
            const updatedHandp = JSON.parse(JSON.stringify({ ...fullHandpData, ...handpPartial }));

            // If updating current_medications, remove temporary `id`
            if (updatedHandp.current_medications) {
                updatedHandp.current_medications = updatedHandp.current_medications.map(({ id, ...rest }) => rest);
            }

            const payload = { patientId, admissionId, handp: updatedHandp };
            const response = await fetcher({ path: "/user/save-history-physical" }, { json: payload });

            if (response?.success) {
                setFullHandpData(updatedHandp); // keep in sync
                toast.success("Medication updated successfully");
                return true;
            } else {
                throw new Error(response.message || "Save failed");
            }
        } catch (error: any) {
            console.error("Save error:", error);
            toast.error(error.message || "Failed to update");
            return false;
        }
    };
    const calculateRawMedicationStatus = (med: any): "active" | "discontinued" => {
        const currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);
        if (med?.discontinuedDate) return "discontinued";
        const startDate = med?.startDate ? new Date(med?.startDate) : null;
        const endDate = med?.endDate ? new Date(med?.endDate) : null;
        if (startDate) startDate.setHours(0, 0, 0, 0);
        if (endDate) endDate.setHours(0, 0, 0, 0);
        if (med?.stoppedDate && med?.stoppedDays) {
            const stoppedDate = new Date(med?.stoppedDate);
            stoppedDate.setHours(0, 0, 0, 0);
            const stoppedDays = parseInt(med?.stoppedDays);
            const resumeDate = new Date(stoppedDate);
            resumeDate.setDate(resumeDate.getDate() + stoppedDays);
            if (currentDate >= stoppedDate && currentDate < resumeDate) return "discontinued";
            if (endDate && currentDate > endDate) return "discontinued";
            if (currentDate >= resumeDate) return "active";
        }
        if (startDate && endDate) {
            if (currentDate >= startDate && currentDate <= endDate) return "active";
            if (currentDate > endDate) return "discontinued";
            return "active";
        }
        return "active";
    };

    const renderStepTabs = () => (
        <HStack spacing={4} mb={6} justify="center">
            <Button
                variant={currentStep === 1 ? "solid" : "outline"}
                colorScheme={currentStep === 1 ? "teal" : "gray"}
                onClick={() => setCurrentStep(1)}
                borderRadius="full"
                size="md"
            >
                Hospital Course
            </Button>
            <Button
                variant={currentStep === 2 ? "solid" : "outline"}
                colorScheme={currentStep === 2 ? "teal" : "gray"}
                onClick={() => setCurrentStep(2)}
                borderRadius="full"
                size="md"
            >
                Discharge Plan
            </Button>
            <Button
                variant={currentStep === 3 ? "solid" : "outline"}
                colorScheme={currentStep === 3 ? "teal" : "gray"}
                onClick={() => setCurrentStep(3)}
                borderRadius="full"
                size="md"
            >
                Follow up
            </Button>
        </HStack>
    );
    const fetchAndSetVitals = async () => {
        if (!activePatient?.patientId) return;

        try {
            const response = await fetcher(
                { path: `/user/patient-info` },
                { json: { id: activePatient.patientId } }
            );

            if (response?.success) {
                let latestVitals = response.data?.latestVitals;

                // Parse if string
                if (typeof latestVitals === 'string') {
                    try {
                        latestVitals = JSON.parse(latestVitals);
                    } catch (e) {
                        console.error('Error parsing latestVitals:', e);
                        latestVitals = null;
                    }
                }

                setVitalsData(latestVitals || null);
            }
        } catch (error) {
            console.error("Error fetching vitals:", error);
            toast.error("Failed to load vitals");
        }
    };
    useEffect(() => {
        if (
            medicationRefreshTrigger === undefined ||
            medicationRefreshTrigger === 0 ||
            medicationRefreshTrigger === lastProcessedTrigger
        ) {
            return;
        }
        if (!medications || medications.length === 0) {
            return;
        }
        const latestMed = medications[medications.length - 1];
        const alreadySaved = ipdOrders.some(
            (m) =>
                m.type === "medication" &&
                m.name === latestMed?.medicineName &&
                m.details.dosage === latestMed?.dosage &&
                m.details.whenToTake === (latestMed?.when || latestMed?.whenToTake)
        );
        if (alreadySaved) {
            setLastProcessedTrigger(medicationRefreshTrigger);
            return;
        }
        const saveAndRefresh = async () => {
            try {
                const response = await fetcher(
                    { path: "/user/add-ipd-medication" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            medication: {
                                medicineName: latestMed?.medicineName,
                                dosage: latestMed?.dosage,
                                duration: latestMed?.duration || "",
                                whenToTake: latestMed?.when || latestMed?.whenToTake || "",
                                remark: latestMed?.remark || "",
                                startDate: new Date().toISOString().split("T")[0],
                                endDate: latestMed?.endDate || "",
                                medication_varient_id: latestMed?.medication_varient_id || null,
                                form: latestMed?.form || "",
                                type: "DISCHARGE",
                                strength: latestMed?.strength || "",
                            },
                        },
                    }
                );
                if (response?.success) {
                    toast.success("Medication added successfully");
                    await fetchIpdOrders();
                    const current = getValues("homeMedications");
                    if (!current.some((m) => m.name === latestMed?.medicineName)) {
                        toggleMedicationSelection(latestMed);
                    }
                } else {
                    throw new Error(response?.message || "Failed to add medication");
                }
            } catch (error: any) {
                console.error("Error saving medication:", error);
                toast.error(error.message || "Failed to save medication");
            } finally {
                setLastProcessedTrigger(medicationRefreshTrigger);
            }
        };
        saveAndRefresh();
    }, [medicationRefreshTrigger, medications, ipdOrders, formData?.homeMedications]);

    const handleUpdateMedication = async (medicationId: string, updatedData: any) => {
        try {
            const response = await fetcher(
                { path: "/user/update-ipd-medication" },
                {
                    json: {
                        patientId,
                        admissionId,
                        medicationId,
                        medication: updatedData,
                    },
                }
            );
            if (response?.success) {
                toast.success("Medication updated successfully");
                await fetchIpdOrders();
            } else {
                toast.error(response?.message || "Update failed");
            }
        } catch (error: any) {
            toast.error("Error updating medication");
            console.error(error);
        }
    };


    const renderStep1 = () => {
        const consultations = ipdOrders.filter((o) => o.type === "consultation");
        const investigations = ipdOrders.filter((o) => o.type === "investigation");
        const medications = ipdOrders.filter((o) => o.type === "medication");

        const formatDateRange = (startDate: string | null, endDate: string | null): string => {
            if (!startDate && !endDate) return "";
            if (startDate && endDate) {
                return `Start Date: ${new Date(startDate).toLocaleDateString()} End Date: ${new Date(endDate).toLocaleDateString()}`;
            }
            if (startDate) return `Start Date ${new Date(startDate).toLocaleDateString()}`;
            if (endDate) return `End Date ${new Date(endDate).toLocaleDateString()}`;
            return "";
        };

        // Reusable row renderer with alternating bg
        const renderOrderRow = (
            key: string,
            bgColor: string,
            name: string,
            date: string,
            details: string
        ) => (
            <Box
                key={key}
                pb={0}
                pt={0}
                px={2}
                borderRadius="sm"
                bg={bgColor}
                borderBottom="1px solid"
                borderColor="gray.100"
                _last={{ borderBottom: "none" }}
            >
                <HStack justify="space-between" spacing={2} flexWrap="wrap">
                    <Text fontSize="xs" fontWeight="medium" noOfLines={1} mb={0}>
                        {name}
                    </Text>
                    <Badge colorScheme="gray" fontSize="xs" px={1} py={0.5}>
                        {date}
                    </Badge>
                </HStack>
                <Text fontSize="xs" color="gray.600" mt={0.5} mb={0} noOfLines={1}>
                    {details}
                </Text>
            </Box>
        );

        return (
            <VStack spacing={4} align="stretch" mt={0} mb={0}>
                <FormControl isRequired isInvalid={!!errors.dischargeService}>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Discharge Service</FormLabel>
                    <Controller
                        name="dischargeService"
                        control={control}
                        render={({ field }) => (
                            <Select {...field} size="sm" placeholder="Select Specialty">
                                <option value="General Medicine">General Medicine</option>
                                <option value="Surgery">Surgery</option>
                                <option value="Pediatrics">Pediatrics</option>
                                <option value="Cardiology">Cardiology</option>
                                <option value="Orthopedics">Orthopedics</option>
                            </Select>
                        )}
                    />
                </FormControl>

                <FormControl isRequired isInvalid={!!errors.primaryDiagnosis}>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Final Diagnosis</FormLabel>
                    <Controller
                        name="primaryDiagnosis"
                        control={control}
                        render={({ field }) => (
                            <Textarea
                                {...field}
                                placeholder="e.g., Community-acquired pneumonia"
                                rows={2}
                                size="sm"
                            />
                        )}
                    />
                    {errors.primaryDiagnosis && (
                        <Text color="red.500" fontSize="xs" mb={0}>{errors.primaryDiagnosis.message}</Text>
                    )}
                </FormControl>

                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Indication for Admission</FormLabel>
                    <Controller
                        name="indicationForAdmission"
                        control={control}
                        render={({ field }) => (
                            <Textarea {...field} placeholder="e.g., SOB, fever" rows={2} size="sm" />
                        )}
                    />
                </FormControl>

                <FormControl isRequired isInvalid={!!errors.hospitalCourse}>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Hospital Course</FormLabel>
                    <Controller
                        name="hospitalCourse"
                        control={control}
                        render={({ field }) => (
                            <Textarea
                                {...field}
                                placeholder="Brief summary of treatment and response"
                                rows={3}
                                size="sm"
                            />
                        )}
                    />
                    {errors.hospitalCourse && (
                        <Text color="red.500" fontSize="xs" mb={0}>{errors.hospitalCourse.message}</Text>
                    )}
                </FormControl>

                {/* Consults */}
                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Consults</FormLabel>
                    <HStack spacing={2} mb={2}>
                        <Select
                            size="sm"
                            placeholder="Add consult"
                            value={selectedConsult}
                            onChange={(e) => setSelectedConsult(e.target.value)}
                        >
                            <option value="Cardiology">Cardiology</option>
                            <option value="Neurology">Neurology</option>
                            <option value="Nephrology">Nephrology</option>
                            <option value="Pulmonology">Pulmonology</option>
                            <option value="Gastroenterology">Gastroenterology</option>
                        </Select>
                        <IconButton
                            aria-label="Add consult"
                            icon={<AddIcon />}
                            colorScheme="teal"
                            size="sm"
                            onClick={handleAddConsult}
                            isDisabled={!selectedConsult}
                        />
                    </HStack>
                    {formData?.consults.length > 0 && (
                        <Wrap spacing={1} mt={1}>
                            {formData?.consults.map((consult, idx) => (
                                <WrapItem key={idx}>
                                    <HStack bg="teal.50" px={2} py={0.5} borderRadius="md" spacing={1}>
                                        <Text fontSize="xs" mb={0}>{consult}</Text>
                                        <IconButton
                                            aria-label="Remove consult"
                                            icon={<Text>×</Text>}
                                            size="xs"
                                            variant="ghost"
                                            onClick={() => removeFromArray("consults", idx)}
                                        />
                                    </HStack>
                                </WrapItem>
                            ))}
                        </Wrap>
                    )}

                    {consultations.length > 0 && (
                        <Box mt={2} p={2} borderWidth={1} borderColor="gray.200" borderRadius="md">
                            <Text fontSize="xs" fontWeight="bold" mb={1} color="purple.700">
                                Consultation  With ({consultations.length})
                            </Text>
                            <VStack spacing={0} align="stretch">
                                {consultations.length > 0 ? (
                                    <Text
                                        fontSize="xs"
                                        bg="gray.100"
                                        p={2}
                                        borderRadius="md"
                                        wordBreak="break-word"
                                    >
                                        {consultations
                                            .map(order => {
                                                // Remove "Consult To" (case-insensitive) from the start, allowing extra spaces
                                                return order?.name.replace(/^consult\s+to\s+/i, '');
                                            })
                                            .join(', ')}
                                    </Text>
                                ) : (
                                    <Text color="gray.500" fontStyle="italic">
                                        None
                                    </Text>
                                )}
                            </VStack>
                        </Box>
                    )}
                </FormControl>

                {/* Investigations */}
                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Investigations</FormLabel>
                    {investigations.length > 0 ? (
                        <Box p={2} borderWidth={1} borderColor="gray.200" borderRadius="md">
                            <Text fontSize="xs" fontWeight="bold" mb={1} color="blue.700">
                                Investigation ({investigations.length})
                            </Text>
                            <VStack spacing={0} align="stretch">
                                {investigations.map((order, idx) => {
                                    const detailText = [
                                        order?.details.frequency && `Freq: ${order?.details.frequency}`,
                                        order?.details.duration && `${order?.details.duration} ${order?.details.durationUnit || ""}`
                                    ].filter(Boolean).join(" • ");
                                    return renderOrderRow(
                                        order?.id,
                                        idx % 2 === 0 ? "white" : "gray.50",
                                        order?.name,
                                        new Date(order?.timestamp).toLocaleDateString(),
                                        ""
                                    );
                                })}
                            </VStack>
                        </Box>
                    ) : (
                        <Box p={2} bg="gray.50" borderRadius="md">
                            <Text fontSize="xs" color="gray.500" mb={0}>No investigations recorded</Text>
                        </Box>
                    )}
                </FormControl>

                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Diagnostic Studies</FormLabel>
                    <Controller
                        name="diagnosticStudies"
                        control={control}
                        render={({ field }) => (
                            <Textarea {...field} placeholder="Additional studies/findings" rows={2} size="sm" />
                        )}
                    />
                </FormControl>

                {/* Medications */}
                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>
                        Treatment During Admission (medications)
                    </FormLabel>
                    {medications.length > 0 ? (
                        <Box p={2} borderWidth={1} borderColor="gray.200" borderRadius="md">
                            <Text fontSize="xs" fontWeight="bold" mb={1} color="green.700">
                                Medication ({medications.length})
                            </Text>
                            <VStack spacing={0} align="stretch">
                                {medications.map((order, idx) => {
                                    const period = formatDateRange(order?.details.startDate, order?.details.endDate);
                                    const datePart = period ? ` (${period})` : '';
                                    return (
                                        <Box
                                            pb={0}
                                            pt={0}
                                            px={2}
                                            borderRadius="sm"
                                            borderBottom="1px solid"
                                            borderColor="gray.100"
                                            _last={{ borderBottom: "none" }}
                                        >
                                            <HStack justify="space-between" spacing={2} flexWrap="wrap">
                                                <Text fontSize="xs" fontWeight="medium" noOfLines={1} mb={0}>
                                                    {order?.name}{' '}
                                                    <Text as="span" fontWeight="normal" fontSize="10px">
                                                        {datePart}
                                                    </Text>
                                                </Text>
                                            </HStack>
                                        </Box>
                                    )
                                })}
                            </VStack>
                        </Box>
                    ) : (
                        <Box p={2} bg="gray.50" borderRadius="md">
                            <Text fontSize="xs" color="gray.500" mb={0}>No medications recorded</Text>
                        </Box>
                    )}
                </FormControl>

                {/* Procedures */}
                <FormControl>
                    <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Procedures</FormLabel>
                    <HStack spacing={2} mb={2}>
                        <Input
                            size="sm"
                            placeholder="Add procedure"
                            value={selectedProcedure}
                            onChange={(e) => setSelectedProcedure(e.target.value)}
                            onKeyPress={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleAddProcedure();
                                }
                            }}
                        />
                        <IconButton
                            aria-label="Add procedure"
                            icon={<AddIcon />}
                            colorScheme="teal"
                            size="sm"
                            onClick={handleAddProcedure}
                            isDisabled={!selectedProcedure.trim()}
                        />
                    </HStack>
                    {formData?.procedures.length > 0 && (
                        <Wrap spacing={1} mt={1}>
                            {formData?.procedures.map((procedure, idx) => (
                                <WrapItem key={idx}>
                                    <HStack bg="teal.50" px={2} py={0.5} borderRadius="md" spacing={1}>
                                        <Text fontSize="xs" mb={0}>{procedure}</Text>
                                        <IconButton
                                            aria-label="Remove procedure"
                                            icon={<Text>×</Text>}
                                            size="xs"
                                            variant="ghost"
                                            onClick={() => removeFromArray("procedures", idx)}
                                        />
                                    </HStack>
                                </WrapItem>
                            ))}
                        </Wrap>
                    )}
                </FormControl>

                <HStack justify="flex-end" pt={3} spacing={3}>
                    <Button variant="ghost" size="sm" onClick={handleCancel}>Cancel</Button>
                    <Button colorScheme="teal" size="sm" onClick={handleNext}>Next</Button>
                </HStack>
            </VStack>
        );
    };

    const renderStep2 = () => (
        <VStack spacing={3} align="stretch">
            {/* Discharge Type - moved to top */}
            <FormControl>
                <FormLabel fontSize="sm" fontWeight="semibold" mb={1}>Discharge Physical Exam</FormLabel>
                <Box p={2} bg="teal.50" borderRadius="md" borderWidth={1} borderColor="teal.200">
                    <HStack justify="space-between" cursor="pointer" onClick={() => setShowPhysicalExamModal(true)}>
                        <Text fontSize="sm" color="teal.700" fontWeight="medium" mb={0}>
                            Physical exam
                        </Text>
                        <Text fontSize="sm" color="teal.700" mb={0}><PlusIcon height={'20px'} /></Text>
                    </HStack>
                </Box>
                {formData?.physicalExam.length > 0 && (
                    <Box mt={1} p={2} bg="gray.50" borderRadius="md">
                        <Text fontSize="xs" color="gray.500" mb={0}>✓ Checked Physical Report</Text>
                        <Wrap mt={1} spacing={1}>
                            {formData?.physicalExam.map((item, idx) => (
                                <WrapItem key={idx}>
                                    <HStack bg="green.100" px={2} py={0.5} borderRadius="full" spacing={1}>
                                        <Text fontSize="xs" mb={0}>✓ {item}</Text>
                                        <Button size="xs" variant="ghost" onClick={() => removeFromArray("physicalExam", idx)}>
                                            ×
                                        </Button>
                                    </HStack>
                                </WrapItem>
                            ))}
                        </Wrap>
                    </Box>
                )}
            </FormControl>
            <FormControl isRequired isInvalid={!!errors.dischargeType}>
                <FormLabel fontSize="sm" fontWeight="semibold" mb={0}>
                    Discharge Type
                </FormLabel>
                <Controller
                    name="dischargeType"
                    control={control}
                    render={({ field: { onChange, value } }) => (
                        <Wrap spacing={1} mt={0.5} mb={0}>
                            {[
                                "DAMA",
                                "LAMA",
                                "Planned",
                                "Against Medical Advice",
                                "Expired"
                            ].map((option) => (
                                <WrapItem key={option} >
                                    <Button
                                        size="sm"
                                        variant={value === option ? "solid" : "outline"}
                                        colorScheme={value === option ? "teal" : "gray"}
                                        onClick={() => onChange(option)}
                                        fontWeight="medium"
                                        borderRadius="md"
                                        px={2}
                                        py={1}
                                        fontSize="xs"
                                    >
                                        {value === option && "✓ "}
                                        {option}
                                    </Button>
                                </WrapItem>
                            ))}
                        </Wrap>
                    )}
                />
                {errors.dischargeType && (
                    <Text color="red.500" mb={0} fontSize="xs" mt={0.5}>
                        {errors.dischargeType.message}
                    </Text>
                )}
            </FormControl>
            {/* Disposition */}
            <Box>
                <Text fontSize="sm" fontWeight="semibold" color="gray.700" mb={1}>Disposition</Text>
                <Wrap spacing={1}>
                    {["Home", "Rehabilitation", "Skilled nursing", "Transfer to higher care"].map((option) => (
                        <WrapItem key={option}>
                            <Button
                                size="sm"
                                variant={formData?.disposition === option ? "solid" : "outline"}
                                colorScheme={formData?.disposition === option ? "teal" : "gray"}
                                onClick={() => setValue("disposition", option, { shouldDirty: true })}
                                fontWeight="medium"
                                borderRadius="md"
                                px={2}
                                py={1}
                            >
                                {formData?.disposition === option && "✓ "}{option}
                            </Button>
                        </WrapItem>
                    ))}
                </Wrap>
                {errors.disposition && (
                    <Text color="red.500" fontSize="xs" mt={1} mb={0}>
                        {errors.disposition.message}
                    </Text>
                )}
            </Box>

            {/* Condition at Discharge */}
            <Box>
                <Text fontSize="sm" fontWeight="semibold" color="gray.700" mb={1}>Condition at Discharge</Text>
                <Wrap spacing={1}>
                    {["Stable", "Improved", "Unchanged", "Critical"].map((option) => (
                        <WrapItem key={option}>
                            <Button
                                size="sm"
                                variant={formData?.conditionAtDischarge === option ? "solid" : "outline"}
                                colorScheme={formData?.conditionAtDischarge === option ? "teal" : "gray"}
                                onClick={() => setValue("conditionAtDischarge", option, { shouldDirty: true })}
                                fontWeight="medium"
                                borderRadius="md"
                                px={2}
                                py={1}
                            >
                                {formData?.conditionAtDischarge === option && "✓ "}{option}
                            </Button>
                        </WrapItem>
                    ))}
                </Wrap>
                {errors.conditionAtDischarge && (
                    <Text color="red.500" fontSize="xs" mt={1} mb={0}>
                        {errors.conditionAtDischarge.message}
                    </Text>
                )}
            </Box>

            {/* Show Vitals at Discharge */}
            <HStack justify="space-between" align="center" spacing={2}>
                <Text fontSize="sm" fontWeight="semibold" mb={0}>Show Vitals at Discharge</Text>
                <Controller
                    name="showVitalsAtDischarge"
                    control={control}
                    render={({ field }) => (
                        <Switch
                            size="sm"
                            colorScheme="teal"
                            isChecked={field.value}
                            onChange={(e) => {
                                const checked = e.target.checked;
                                field.onChange(checked);
                                if (checked) {
                                    fetchAndSetVitals();
                                } else {
                                    setVitalsData(null);
                                }
                            }}
                        />
                    )}
                />
            </HStack>

            {/* Vitals Display - HORIZONTAL LAYOUT */}
            {formData?.showVitalsAtDischarge && vitalsData && (
                <Box p={2} borderRadius="md" borderWidth={1}  >
                    {vitalsData?.timestamp && (
                        <Text mb={0} fontSize="10px" color="gray.500" fontWeight="semibold">
                            Updated:  {new Date(vitalsData?.timestamp).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                            }).replace(",", "")}
                        </Text>
                    )}                    <Wrap spacing={2} fontSize="xs">
                        {vitalsData.temperature != null && (
                            <Text mb={0}>Temp: {vitalsData.temperature}°C</Text>
                        )}
                        {vitalsData.pulse != null && (
                            <Text mb={0}>Pulse: {vitalsData.pulse} bpm</Text>
                        )}
                        {vitalsData.respiratoryRate != null && (
                            <Text mb={0}>RR: {vitalsData.respiratoryRate}/min</Text>
                        )}
                        {vitalsData.spo2 != null && (
                            <Text mb={0}>SpO₂: {vitalsData.spo2}%</Text>
                        )}
                        {vitalsData.bloodPressureSystolic != null && vitalsData.bloodPressureDiastolic != null && (
                            <Text mb={0}>BP: {vitalsData.bloodPressureSystolic}/{vitalsData.bloodPressureDiastolic} mmHg</Text>
                        )}
                        {vitalsData.height != null && (
                            <Text mb={0}>Height: {vitalsData.height} cm</Text>
                        )}
                        {vitalsData.weight != null && (
                            <Text mb={0}>Weight: {vitalsData.weight} kg</Text>
                        )}
                        {!vitalsData.temperature &&
                            !vitalsData.pulse &&
                            !vitalsData.respiratoryRate &&
                            !vitalsData.spo2 &&
                            !vitalsData.bloodPressureSystolic &&
                            !vitalsData.height &&
                            !vitalsData.weight && (
                                <Text mb={0} color="gray.500">No vitals recorded</Text>
                            )}
                    </Wrap>
                </Box>
            )}

            {/* Lines/Tubes Removed */}
            <Box>
                <Controller
                    name="linesAndTubesRemoved"
                    control={control}
                    render={({ field }) => (
                        <Checkbox
                            size="sm"
                            colorScheme="teal"
                            isChecked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                        >
                            <Text fontSize="sm" fontWeight="medium" color="gray.700" mb={0}>
                                Lines/Tubes removed
                            </Text>
                        </Checkbox>
                    )}
                />
            </Box>

            {/* Navigation */}
            <HStack justify="flex-end" pt={2} spacing={2}>
                <Button variant="ghost" size="sm" onClick={handleBack}>
                    Back
                </Button>
                <Button colorScheme="teal" size="sm" onClick={handleNext}>
                    Next
                </Button>
            </HStack>
        </VStack>
    );

    const renderStep3 = () => {
        const allMedications = [
            ...currentMedications,
            ...ipdOrders
                .filter((order) => order?.type === "medication")
                .filter((med) => calculateRawMedicationStatus(med?.details) === "active")
                .map((order) => ({
                    ...order?.details,
                    id: order?.id,
                    medicineName: order?.name,
                    type: "IPD_MEDICATION",
                    timestamp: order?.timestamp,
                }))
        ];
        return (
            <VStack spacing={3} p={2} align="stretch">
                {/* Home Medications - now at the top */}
                <Box>
                    <Flex justify="space-between" align="center" mb={1}>
                        <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={0}>
                            InPatient Medications
                        </Text>
                        <Button
                            size="xs"
                            colorScheme="teal"
                            leftIcon={<AddIcon />}
                            onClick={() => onOpenMedicationPanel?.()}
                        >
                            Add
                        </Button>
                    </Flex>
                    {isLoadingOrders ? (
                        <Text fontSize="sm" color="gray.500" mb={0}>Loading medications...</Text>
                    ) : (
                        <VStack spacing={0} align="stretch" maxH="250px" overflowY="auto" mt={1}>
                            {allMedications.length === 0 ? (
                                <Box p={4} textAlign="center" bg="gray.50" borderRadius="md">
                                    <Text fontSize="sm" color="gray.500" mb={0}>No medications available</Text>
                                </Box>
                            ) : (
                                allMedications.map((medication, index) => {
                                    const isSelected = formData?.homeMedications?.some((med) => med?.id === medication.id);
                                    const isCurrent = medication.type === "CURRENT_MEDICATION";

                                    return (
                                        <Box
                                            key={medication.id}
                                            px={2}
                                            py={1.5}
                                            bg={isSelected ? "teal.50" : index % 2 === 0 ? "white" : "gray.50"}
                                            borderBottom="1px solid"
                                            borderColor="gray.200"
                                            _last={{ borderBottom: "none" }}
                                            _hover={{ bg: isSelected ? "teal.100" : "green.50" }}
                                            cursor="pointer"
                                            onClick={() => toggleMedicationSelection(medication)}
                                        >
                                            <HStack spacing={2} w="100%" align="start">
                                                <VStack align="flex-start" spacing={0.5} flex={1} minW={0}>
                                                    <HStack spacing={1}>
                                                        <Text mb={0} fontSize="sm" fontWeight="semibold" color="green.700">
                                                            {medication.medicineName}
                                                        </Text>
                                                        {isCurrent && (
                                                            <Badge colorScheme="blue" fontSize="10px" px={1}>
                                                                Current(H&P)
                                                            </Badge>
                                                        )}
                                                    </HStack>
                                                    {medication.composition_display && (
                                                        <Text mb={0} fontSize="10px" color="gray.500">
                                                            {medication.composition_display}
                                                        </Text>
                                                    )}
                                                    {!isCurrent && medication.timestamp && (
                                                        <Text mb={0} fontSize="xs" color="gray.500">
                                                            {new Date(medication.timestamp).toLocaleDateString()}
                                                        </Text>
                                                    )}
                                                </VStack>
                                                <VStack align="flex-start" spacing={0.5} flex={1} minW={0}>
                                                    {medication.dosage && (
                                                        <HStack spacing={1}>
                                                            <Text mb={0} fontSize="xs" color="gray.600" fontWeight="medium">
                                                                Dosage:
                                                            </Text>
                                                            <Text mb={0} fontSize="xs">{medication.dosage}</Text>
                                                        </HStack>
                                                    )}
                                                    {medication.whenToTake && (
                                                        <HStack spacing={1}>
                                                            <Text mb={0} fontSize="xs" color="gray.600" fontWeight="medium">
                                                                When:
                                                            </Text>
                                                            <Text mb={0} fontSize="xs">{medication.whenToTake}</Text>
                                                        </HStack>
                                                    )}
                                                    {medication.duration && (
                                                        <HStack spacing={1}>
                                                            <Text mb={0} fontSize="xs" color="gray.600" fontWeight="medium">
                                                                Duration:
                                                            </Text>
                                                            <Text mb={0} fontSize="xs">{medication.duration}</Text>
                                                        </HStack>
                                                    )}
                                                </VStack>
                                                {!isCurrent && (
                                                    <Menu>
                                                        <MenuButton
                                                            as={IconButton}
                                                            icon={<MoreVertical size={14} />}
                                                            size="xs"
                                                            variant="ghost"
                                                            aria-label="Medication actions"
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                        <MenuList fontSize="sm">
                                                            <MenuItem
                                                                icon={<StopCircle size={14} />}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedMedication(medication);
                                                                    setStopDays(1);
                                                                    stopModalDisclosure.onOpen();
                                                                }}
                                                            >
                                                                Stop Order
                                                            </MenuItem>
                                                            <MenuItem
                                                                icon={<XCircle size={14} />}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedMedication(medication);
                                                                    discontinueModalDisclosure.onOpen();
                                                                }}
                                                            >
                                                                Discontinue Order
                                                            </MenuItem>
                                                        </MenuList>
                                                    </Menu>
                                                )}
                                                {isCurrent && (
                                                    <Menu>
                                                        <MenuButton
                                                            as={IconButton}
                                                            icon={<MoreVertical size={14} />}
                                                            size="xs"
                                                            variant="ghost"
                                                            aria-label="Current med actions"
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                        <MenuList fontSize="sm">
                                                            <MenuItem
                                                                icon={<StopCircle size={14} />}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedMedication(medication);
                                                                    setStopDays(1);
                                                                    stopModalDisclosure.onOpen();
                                                                }}
                                                            >
                                                                Stop (H&P)
                                                            </MenuItem>
                                                            <MenuItem
                                                                icon={<XCircle size={14} />}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedMedication(medication);
                                                                    discontinueModalDisclosure.onOpen();
                                                                }}
                                                            >
                                                                Discontinue (H&P)
                                                            </MenuItem>
                                                        </MenuList>
                                                    </Menu>
                                                )}
                                            </HStack>
                                        </Box>
                                    );
                                })
                            )}
                        </VStack>
                    )}
                </Box>

                {/* Rest of the Step 3 content remains the same */}
                {/* Select Doctor */}
                <Box>
                    <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={1}>Select Doctor</Text>
                    <Controller
                        name="followUpDoctor"
                        control={control}
                        render={({ field }) => (
                            <AsyncSelect
                                placeholder="Type doctor name..."
                                isClearable
                                loadOptions={findDoctors}
                                onChange={field.onChange}
                                value={field.value}
                                cacheOptions
                                defaultOptions
                                styles={{
                                    control: (base) => ({ ...base, minHeight: '32px' }),
                                    input: (base) => ({ ...base, fontSize: '0.875rem' }),
                                    singleValue: (base) => ({ ...base, fontSize: '0.875rem' }),
                                }}
                            />
                        )}
                    />
                </Box>

                {/* Follow-up Details */}
                <Box>
                    <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={1}>Follow-up Details</Text>
                    <VStack spacing={2} align="stretch">
                        <FormControl isRequired isInvalid={!!errors.followUpDate}>
                            <FormLabel fontSize="sm" mb={0}>Follow-up Date</FormLabel>
                            <Controller
                                name="followUpDate"
                                control={control}
                                render={({ field }) => <Input type="date" size="sm" {...field} />}
                            />
                            {errors.followUpDate && (
                                <Text color="red.500" fontSize="xs" mb={0}>
                                    {errors.followUpDate.message}
                                </Text>
                            )}
                        </FormControl>

                        <FormControl isRequired isInvalid={!!errors.followUpType}>
                            <FormLabel fontSize="sm" mb={0}>Follow-up Type</FormLabel>
                            <Wrap spacing={1}>
                                {(["In person", "Tele"] as const).map((type) => (
                                    <WrapItem key={type}>
                                        <Controller
                                            name="followUpType"
                                            control={control}
                                            render={({ field }) => (
                                                <Button
                                                    size="sm"
                                                    variant={field.value === type ? "solid" : "outline"}
                                                    colorScheme={field.value === type ? "teal" : "gray"}
                                                    onClick={() => field.onChange(type)}
                                                    px={2}
                                                    py={1}
                                                >
                                                    {type}
                                                </Button>
                                            )}
                                        />
                                    </WrapItem>
                                ))}
                            </Wrap>
                            {errors.followUpType && (
                                <Text color="red.500" fontSize="xs" mb={0}>
                                    {errors.followUpType.message}
                                </Text>
                            )}
                        </FormControl>
                    </VStack>
                </Box>

                {/* Patient Instructions */}
                <Box>
                    <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={1}>Patient Instructions</Text>
                    <Controller
                        name="patientInstructions"
                        control={control}
                        render={({ field }) => (
                            <Textarea
                                {...field}
                                placeholder="Activity, diet, return precautions..."
                                size="sm"
                                rows={3}
                            />
                        )}
                    />
                </Box>

                {/* Navigation Buttons */}
                <HStack justify="flex-end" pt={2} spacing={2}>
                    <Button variant="ghost" size="sm" onClick={handleBack}>
                        Back
                    </Button>
                    <Button variant="ghost" size="sm" onClick={handleCancel}>
                        Cancel
                    </Button>
                    <Button colorScheme="teal" size="sm" onClick={handleSubmit(onSubmit)} isLoading={isSubmitting}>
                        E-Sign & Submit
                    </Button>
                </HStack>
            </VStack>
        );
    };

    return (
        <Box>
            {renderStepTabs()}
            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}

            {/* Physical Examination Modal */}
            <Modal
                isOpen={showPhysicalExamModal}
                onClose={() => setShowPhysicalExamModal(false)}
                size="4xl"
            >
                <ModalOverlay />
                <ModalContent maxH="90vh">
                    <ModalHeader>Physical Examination</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody overflowY="auto" pb={6}>
                        {activePhysicalExams.length > 0 ? (
                            <Box display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={4}>
                                {activePhysicalExams.map((section) => (
                                    <Box
                                        key={section.id}
                                        bg="white"
                                        p={4}
                                        borderRadius="md"
                                        borderWidth={1}
                                        borderColor="gray.200"
                                    >
                                        <Text fontWeight="semibold" fontSize="sm" color="teal.600" mb={3}>
                                            {section.label}
                                        </Text>
                                        <Wrap spacing={2}>
                                            {section.findings.map((finding) => {
                                                const findingKey = `${section.id}-${finding}`;
                                                const status = examFindings[findingKey];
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
                                                                size="sm"
                                                                fontSize="xs"
                                                                colorScheme={colorScheme}
                                                                variant={variant}
                                                                bg={status ? bgColor : "white"}
                                                                onClick={() => toggleExamFinding(section.id, finding)}
                                                                px={3}
                                                                minW="80px"
                                                                position="relative"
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
                                                                        setExamFindingStatus(section.id, finding, "normal");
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
                                                                        setExamFindingStatus(section.id, finding, "abnormal");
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
                        ) : (
                            <Box
                                p={8}
                                textAlign="center"
                                bg="gray.50"
                                borderRadius="md"
                                borderWidth={2}
                                borderStyle="dashed"
                                borderColor="gray.300"
                            >
                                <Text color="gray.500" fontSize="sm">
                                    No examination sections enabled
                                </Text>
                            </Box>
                        )}
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="ghost" mr={3} onClick={() => setShowPhysicalExamModal(false)}>
                            Cancel
                        </Button>
                        <Button colorScheme="teal" onClick={handleSavePhysicalExam}>
                            Save Findings
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* Stop Order Modal */}
            <Modal isOpen={stopModalDisclosure.isOpen} onClose={stopModalDisclosure.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>Stop Order</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <VStack spacing={4} align="stretch">
                            <Text fontSize="sm">
                                Stop order for: <strong>{selectedMedication?.medicineName}</strong>
                            </Text>
                            <FormControl>
                                <FormLabel fontSize="sm">Number of Days to Stop</FormLabel>
                                <Input
                                    type="number"
                                    min="1"
                                    value={stopDays}
                                    onChange={(e) => setStopDays(parseInt(e.target.value) || 1)}
                                    placeholder="Enter number of days"
                                />
                            </FormControl>
                        </VStack>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="ghost" mr={3} onClick={stopModalDisclosure.onClose}>
                            Cancel
                        </Button>
                        <Button colorScheme="orange" onClick={handleStopOrder}>
                            Stop for {stopDays} Day(s)
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* Discontinue Order Modal */}
            <Modal isOpen={discontinueModalDisclosure.isOpen} onClose={discontinueModalDisclosure.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>Discontinue Order</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        <VStack spacing={4} align="stretch">
                            <Text fontSize="sm">
                                Discontinue order for: <strong>{selectedMedication?.medicineName}</strong>
                            </Text>
                            <FormControl>
                                <FormLabel fontSize="sm">Reason (Optional)</FormLabel>
                                <Input
                                    placeholder="Enter reason for discontinuation"
                                    value={discontinueReason}
                                    onChange={(e) => setDiscontinueReason(e.target.value)}
                                />
                            </FormControl>
                            <Text fontSize="xs" color="red.600">
                                This action will permanently discontinue the order?.
                            </Text>
                        </VStack>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="ghost" mr={3} onClick={discontinueModalDisclosure.onClose}>
                            Cancel
                        </Button>
                        <Button colorScheme="red" onClick={handleDiscontinueOrder}>
                            Discontinue
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    );
};