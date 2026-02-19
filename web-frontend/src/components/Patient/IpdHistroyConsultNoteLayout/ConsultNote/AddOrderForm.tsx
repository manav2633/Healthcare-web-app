import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    Button,
    VStack,
    FormControl,
    FormLabel,
    Text,
    Divider,
    HStack,
    Box,
    Textarea,
} from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import AsyncSelect from "react-select/async";
import { GroupBase } from "react-select";
import { InvestigationForm } from "../Histroy/Orders/InvestigationForm";
import { MedicationForm, MedicationFormData } from "@/components/common/MedicationForm";
import { toast } from "react-toastify";

interface AddOrderFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

interface OrderOption {
    value: string | number;
    label: string;
    type: "investigation" | "medication" | "consultation" | "diet_nutrition" | "nursing_care" | "transfer" | "discharge";
    data?: any;
}

interface GroupedOption {
    label: string;
    options: OrderOption[];
}

export const AddOrderForm: React.FC<AddOrderFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
    const [selectedOrder, setSelectedOrder] = useState<OrderOption | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // ── States for non-medication orders (kept unchanged) ─────────────────────
    const [frequency, setFrequency] = useState("");
    const [duration, setDuration] = useState("");
    const [durationUnit, setDurationUnit] = useState("days");

    const [consultReason, setConsultReason] = useState("");
    const [consultUrgency, setConsultUrgency] = useState("Routine");
    const [selectedProvider, setSelectedProvider] = useState<any>(null);
    const [consultNotes, setConsultNotes] = useState("");

    const [dietType, setDietType] = useState("Solid");
    const [dietModifiers, setDietModifiers] = useState("");
    const [dietDuration, setDietDuration] = useState("");
    const [nutritionistNotes, setNutritionistNotes] = useState("");

    const [nursingReason, setNursingReason] = useState("");
    const [nursingFrequency, setNursingFrequency] = useState("q4h");
    const [nursingPriority, setNursingPriority] = useState("Medium");
    const [nursingDuration, setNursingDuration] = useState("Until stabilized");
    const [nursingNotes, setNursingNotes] = useState("");

    const [transferFrom, setTransferFrom] = useState("Ward");
    const [transferTo, setTransferTo] = useState("ICU");
    const [transferReason, setTransferReason] = useState("");
    const [transferMode, setTransferMode] = useState("Wheelchair");
    const [transferDuration, setTransferDuration] = useState("Until stable");

    const [dischargeDisposition, setDischargeDisposition] = useState("Home");
    const [followUp, setFollowUp] = useState("");
    const [dischargeTransport, setDischargeTransport] = useState("Self");
    const [dischargeReason, setDischargeReason] = useState("");

    // Ref to trigger submit from common MedicationForm
    const medicationFormRef = useRef<{ submit: () => void }>(null);

    const consultationOrders = [
        "Consult To Cardiology",
        "Consult To Neurology",
        "Consult To Pulmonology",
        "Consult To Gastroenterology",
        "Consult To Nephrology",
        "Consult To Infectious Disease",
        "Consult To Endocrinology",
        "Consult To Hematology",
        "Consult To Oncology",
        "Consult To General Surgery",
        "Consult To Orthopedics",
        "Consult To Interventional Radiology",
        "Consult To Anesthesia/Pain Service",
        "Consult To Palliative Care",
        "Consult To Case Management",
        "Consult To Social Work",
        "Consult To Nutrition/Dietitian",
        "Consult To Wound/Ostomy Care",
        "Consult To Physical Therapy",
        "Consult To Occupational Therapy",
        "Consult To Speech-Language Pathology/Swallow",
        "Consult To Respiratory Therapy",
        "Consult To Pharmacy Med Rec/Teaching",
        "Consult To Chaplain/Spiritual Care",
        "Consult To Dental/OMFS",
    ];

    const carePlanOrders = [
        { value: "diet_nutrition", label: "Diet/Nutrition & Swallowing" },
        { value: "nursing_care", label: "Nursing Care/Monitoring" },
        { value: "transfer", label: "Transfer to intra-hospital" },
        { value: "discharge", label: "Discharge to" },
    ];

    const findDoctors = async (inputText: string) => {
        try {
            const res = await fetcher(
                { path: `/user/doctors` },
                { json: { keywords: inputText } }
            );
            if (res?.success && res.data?.length > 0) {
                return res.data.map((doctor: any) => ({
                    value: doctor.id,
                    label: `Dr. ${doctor.first_name} ${doctor.last_name}`,
                }));
            }
            return [];
        } catch (error) {
            console.error("Error fetching doctors:", error);
            return [];
        }
    };

    // ── Updated medicine search (using modern variant search) ───────────────
    const loadGroupedOrders = async (inputValue: string): Promise<GroupedOption[]> => {
        try {
            const searchTerm = inputValue?.trim() || "";

            const invPromise = fetcher(
                { path: "/user/investigations" },
                { json: { keywords: searchTerm } }
            );

            const medPromise = fetcher(
                { path: "/medicines/search-medicine-with-variant" },
                { json: { search: searchTerm, limit: 20, tenantId: null } }
            );

            const [invResponse, medResponse] = await Promise.all([invPromise, medPromise]);

            const groupedOptions: GroupedOption[] = [];

            // Consultations (client-side filter)
            const filteredConsults = consultationOrders.filter(c =>
                c.toLowerCase().includes(searchTerm.toLowerCase())
            );
            if (filteredConsults.length > 0) {
                groupedOptions.push({
                    label: "Consultations",
                    options: filteredConsults.map((consult: string) => ({
                        value: consult,
                        label: consult,
                        type: "consultation" as const,
                    })),
                });
            }

            // Investigations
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

            // Medications (modern variant-based search)
            if (medResponse?.success && Array.isArray(medResponse.results) && medResponse.results.length > 0) {
                groupedOptions.push({
                    label: "Medications",
                    options: medResponse.results.map((variant: any) => ({
                        value: variant.variant_id,
                        label: variant.variant_search_key,
                        type: "medication" as const,
                        data: {
                            medicine_id: variant.medicine_id,
                            form_id: variant.form_id,
                            strength_id: variant.strength_id,
                            composition_display: variant.group_composition_name || "",
                            variantData: variant,
                        },
                    })),
                });
            }

            // Care Plans
            const filteredCarePlans = carePlanOrders.filter(cp =>
                cp.label.toLowerCase().includes(searchTerm.toLowerCase())
            );
            if (filteredCarePlans.length > 0) {
                groupedOptions.push({
                    label: "Care Plan Orders",
                    options: filteredCarePlans.map((cp: any) => ({
                        value: cp.value,
                        label: cp.label,
                        type: cp.value as "diet_nutrition" | "nursing_care" | "transfer" | "discharge",
                    })),
                });
            }

            return groupedOptions;
        } catch (error) {
            console.error("Error loading orders:", error);
            return [];
        }
    };

    const resetForm = () => {
        setSelectedOrder(null);
        setFrequency("");
        setDuration("");
        setDurationUnit("days");
        setConsultReason("");
        setConsultUrgency("Routine");
        setSelectedProvider(null);
        setConsultNotes("");
        setDietType("Solid");
        setDietModifiers("");
        setDietDuration("");
        setNutritionistNotes("");
        setNursingReason("");
        setNursingFrequency("q4h");
        setNursingPriority("Medium");
        setNursingDuration("Until stabilized");
        setNursingNotes("");
        setTransferFrom("Ward");
        setTransferTo("ICU");
        setTransferReason("");
        setTransferMode("Wheelchair");
        setTransferDuration("Until stable");
        setDischargeDisposition("Home");
        setFollowUp("");
        setDischargeTransport("Self");
        setDischargeReason("");
    };

    const handleSave = async () => {
        if (!selectedOrder) {
            toast.warning("Please select an order");
            return;
        }

        setIsSubmitting(true);

        try {
            if (selectedOrder.type === "investigation") {
                const response = await fetcher(
                    { path: "/user/add-ipd-investigation" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            investigation: {
                                investigationName: selectedOrder.label,
                                frequency,
                                duration,
                                durationUnit,
                                startDate: new Date().toISOString().split("T")[0],
                                endDate: "",
                            },
                        },
                    }
                );

                if (response.success) {
                    toast.success("Investigation added successfully");
                    resetForm();
                    if (onSave) onSave();
                } else {
                    throw new Error(response.message || "Failed to add investigation");
                }
            } 
            else if (selectedOrder.type === "medication") {
                // Trigger submit from common MedicationForm
                medicationFormRef.current?.submit();
            } 
            else if (selectedOrder.type === "consultation") {
                if (!selectedProvider) {
                    toast.warning("Please select a consulting provider");
                    return;
                }

                const response = await fetcher(
                    { path: "/user/add-ipd-consultation" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            consultationType: selectedOrder.label,
                            reason: consultReason.trim(),
                            urgency: consultUrgency,
                            consultingProvider: selectedProvider.label,
                            consultingProviderId: selectedProvider.value,
                            notes: consultNotes.trim(),
                            startDate: new Date().toISOString().split("T")[0],
                        },
                    }
                );

                if (response.success) {
                    toast.success("Consultation order added successfully");
                    resetForm();
                    if (onSave) onSave();
                } else {
                    throw new Error(response.message || "Failed to add consultation");
                }
            } 
            // Other types remain unchanged
            else if (selectedOrder.type === "diet_nutrition") {
                const response = await fetcher(
                    { path: "/user/add-ipd-care-plan" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            orderType: "diet_nutrition",
                            orderData: {
                                dietType,
                                dietModifiers,
                                duration: dietDuration,
                                nutritionistNotes: nutritionistNotes.trim(),
                                startDate: new Date().toISOString().split("T")[0],
                            },
                        },
                    }
                );

                if (response.success) {
                    toast.success("Diet/Nutrition order added successfully");
                    resetForm();
                    if (onSave) onSave();
                } else {
                    throw new Error(response.message || "Failed to add diet/nutrition order");
                }
            } 
            else if (selectedOrder.type === "nursing_care") {
                const response = await fetcher(
                    { path: "/user/add-ipd-care-plan" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            orderType: "nursing_care",
                            orderData: {
                                reason: nursingReason.trim(),
                                frequency: nursingFrequency,
                                priority: nursingPriority,
                                duration: nursingDuration,
                                notes: nursingNotes.trim(),
                                startDate: new Date().toISOString().split("T")[0],
                            },
                        },
                    }
                );

                if (response.success) {
                    toast.success("Nursing care order added successfully");
                    resetForm();
                    if (onSave) onSave();
                } else {
                    throw new Error(response.message || "Failed to add nursing care order");
                }
            } 
            else if (selectedOrder.type === "transfer") {
                const response = await fetcher(
                    { path: "/user/add-ipd-care-plan" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            orderType: "transfer",
                            orderData: {
                                fromUnit: transferFrom,
                                toUnit: transferTo,
                                reason: transferReason.trim(),
                                transportMode: transferMode,
                                duration: transferDuration,
                                startDate: new Date().toISOString().split("T")[0],
                            },
                        },
                    }
                );

                if (response.success) {
                    toast.success("Transfer order added successfully");
                    resetForm();
                    if (onSave) onSave();
                } else {
                    throw new Error(response.message || "Failed to add transfer order");
                }
            } 
            else if (selectedOrder.type === "discharge") {
                const response = await fetcher(
                    { path: "/user/add-ipd-care-plan" },
                    {
                        json: {
                            patientId,
                            admissionId,
                            orderType: "discharge",
                            orderData: {
                                disposition: dischargeDisposition,
                                followUp: followUp.trim(),
                                transport: dischargeTransport,
                                dischargeReason: dischargeReason.trim(),
                                startDate: new Date().toISOString().split("T")[0],
                            },
                        },
                    }
                );

                if (response.success) {
                    toast.success("Discharge order added successfully");
                    resetForm();
                    if (onSave) onSave();
                } else {
                    throw new Error(response.message || "Failed to add discharge order");
                }
            }
        } catch (error: any) {
            console.error("Error adding order:", error);
            toast.error(error.message || `Failed to add ${selectedOrder.type}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancel = () => {
        resetForm();
        if (onCancel) onCancel();
    };

    // ── Medication submit handler ───────────────────────────────────────────
    const handleMedicationSubmit = async (
        data: MedicationFormData,
        selectedVariant: any,
        newMedicine: any
    ) => {
        try {
            const response = await fetcher(
                { path: "/user/add-ipd-medication" },
                {
                    json: {
                        patientId,
                        admissionId,
                        medication: {
                            medicineName: data.medicineName,
                            dosage: data.dosage,
                            duration: data.duration || "",
                            whenToTake: data.when || "",
                            remark: data.remark || "",
                            startDate: data.startDate || new Date().toISOString().split("T")[0],
                            endDate: data.endDate || "",
                            medication_varient_id: selectedVariant?.medicine_variant_id || null,
                            form: selectedVariant?.form_name || "",
                            strength: selectedVariant?.strength_name || "",
                        },
                    },
                }
            );

            if (response.success) {
                toast.success("Medication added successfully");
                resetForm();
                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to add medication");
            }
        } catch (error: any) {
            console.error("Error adding medication:", error);
            toast.error(error.message || "Failed to add medication");
        }
    };

    return (
        <Box h="100%" display="flex" flexDirection="column">
            <Box flex={1} overflowY="auto">
                <VStack spacing={4} align="stretch" px={4}>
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
                                menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                menu: (base) => ({ ...base, zIndex: 9999 }),
                                groupHeading: (base) => ({
                                    ...base,
                                    fontSize: "14px",
                                    fontWeight: "bold",
                                    color: "#2D3748",
                                    textTransform: "uppercase",
                                    padding: "8px 12px",
                                    backgroundColor: "#EDF2F7",
                                    marginTop: "4px",
                                    marginBottom: "4px",
                                }),
                                option: (base, state) => ({
                                    ...base,
                                    paddingLeft: "24px",
                                    fontSize: "14px",
                                    backgroundColor: state.isSelected
                                        ? "#319795"
                                        : state.isFocused
                                            ? "#E6FFFA"
                                            : "white",
                                    color: state.isSelected ? "white" : "#2D3748",
                                    cursor: "pointer",
                                    "&:active": { backgroundColor: "#319795" },
                                }),
                                control: (base) => ({
                                    ...base,
                                    minHeight: "40px",
                                    borderColor: "#E2E8F0",
                                    "&:hover": { borderColor: "#CBD5E0" },
                                }),
                            }}
                            maxMenuHeight={300}
                        />
                    </FormControl>

                    {selectedOrder && (
                        <>
                            {selectedOrder.type === "investigation" && (
                                <InvestigationForm
                                    frequency={frequency}
                                    setFrequency={setFrequency}
                                    duration={duration}
                                    setDuration={setDuration}
                                    durationUnit={durationUnit}
                                    setDurationUnit={setDurationUnit}
                                    startDate={new Date().toISOString().split("T")[0]}
                                    endDate=""
                                />
                            )}

                            {selectedOrder.type === "medication" && (
                                <MedicationForm
                                    formRef={medicationFormRef}
                                    onSubmit={handleMedicationSubmit}
                                    showAddMore={false}
                                    onCreateMedicineClick={() => {
                                        toast.info("Create new medicine feature can be implemented here");
                                    }}
                                    editingData={null}
                                    // ── Automatically pre-select variant & hide search box ──
                                    medication_varient_id={
                                        selectedOrder.data?.variantData?.medicine_variant_id ||
                                        selectedOrder.data?.variantData?.variant_id
                                    }
                                    is_show_medicine_search_box={false}
                                />
                            )}

                            {selectedOrder.type === "consultation" && (
                                <VStack spacing={3} align="stretch">
                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Reason for Consultation</FormLabel>
                                        <Textarea
                                            value={consultReason}
                                            onChange={(e) => setConsultReason(e.target.value)}
                                            placeholder="Enter reason for consultation..."
                                            size="sm"
                                            rows={3}
                                        />
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Urgency</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={consultUrgency === "Routine" ? "solid" : "outline"}
                                                colorScheme={consultUrgency === "Routine" ? "teal" : "gray"}
                                                onClick={() => setConsultUrgency("Routine")}
                                                flex={1}
                                            >
                                                Routine
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={consultUrgency === "Urgent" ? "solid" : "outline"}
                                                colorScheme={consultUrgency === "Urgent" ? "red" : "gray"}
                                                onClick={() => setConsultUrgency("Urgent")}
                                                flex={1}
                                            >
                                                Urgent
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Consulting Provider</FormLabel>
                                        <AsyncSelect
                                            cacheOptions
                                            defaultOptions
                                            loadOptions={findDoctors}
                                            value={selectedProvider}
                                            onChange={(option) => setSelectedProvider(option)}
                                            placeholder="Search for consulting provider..."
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
                                            }}
                                        />
                                    </FormControl>

                                    <FormControl>
                                        <FormLabel fontSize="sm" fontWeight="bold">Additional Notes</FormLabel>
                                        <Textarea
                                            value={consultNotes}
                                            onChange={(e) => setConsultNotes(e.target.value)}
                                            placeholder="Enter any additional notes..."
                                            size="sm"
                                            rows={3}
                                        />
                                    </FormControl>
                                </VStack>
                            )}

                            {selectedOrder.type === "diet_nutrition" && (
                                <VStack spacing={3} align="stretch">
                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Diet Type*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={dietType === "Liquid" ? "solid" : "outline"}
                                                colorScheme={dietType === "Liquid" ? "teal" : "gray"}
                                                onClick={() => setDietType("Liquid")}
                                                flex={1}
                                            >
                                                Liquid
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={dietType === "Solid" ? "solid" : "outline"}
                                                colorScheme={dietType === "Solid" ? "teal" : "gray"}
                                                onClick={() => setDietType("Solid")}
                                                flex={1}
                                            >
                                                Solid
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl>
                                        <FormLabel fontSize="sm" fontWeight="bold">Diet Modifiers</FormLabel>
                                        <VStack spacing={2}>
                                            <HStack spacing={2} width="100%">
                                                <Button
                                                    size="sm"
                                                    variant={dietModifiers === "Full liquids" ? "solid" : "outline"}
                                                    colorScheme={dietModifiers === "Full liquids" ? "teal" : "gray"}
                                                    onClick={() => setDietModifiers("Full liquids")}
                                                    flex={1}
                                                >
                                                    Full liquids
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant={dietModifiers === "Clear liquids" ? "solid" : "outline"}
                                                    colorScheme={dietModifiers === "Clear liquids" ? "teal" : "gray"}
                                                    onClick={() => setDietModifiers("Clear liquids")}
                                                    flex={1}
                                                >
                                                    Clear liquids
                                                </Button>
                                            </HStack>
                                            <Button
                                                size="sm"
                                                width="100%"
                                                variant={dietModifiers === "Soft" ? "solid" : "outline"}
                                                colorScheme={dietModifiers === "Soft" ? "teal" : "gray"}
                                                onClick={() => setDietModifiers("Soft")}
                                            >
                                                Soft
                                            </Button>
                                        </VStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Duration*</FormLabel>
                                        <input type="text" placeholder="e.g., 3 days" value={dietDuration} onChange={(e) => setDietDuration(e.target.value)} style={{ padding: "8px", borderRadius: "4px", border: "1px solid #E2E8F0" }} />
                                    </FormControl>

                                    <FormControl>
                                        <FormLabel fontSize="sm" fontWeight="bold">Nutritionist Notes</FormLabel>
                                        <Textarea value={nutritionistNotes} onChange={(e) => setNutritionistNotes(e.target.value)} placeholder="Enter nutritionist notes..." size="sm" rows={3} />
                                    </FormControl>
                                </VStack>
                            )}

                            {selectedOrder.type === "nursing_care" && (
                                <VStack spacing={3} align="stretch">
                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Reason*</FormLabel>
                                        <Textarea value={nursingReason} onChange={(e) => setNursingReason(e.target.value)} placeholder="Enter reason for nursing care..." size="sm" rows={2} />
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Frequency*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={nursingFrequency === "q4h" ? "solid" : "outline"}
                                                colorScheme={nursingFrequency === "q4h" ? "cyan" : "gray"}
                                                onClick={() => setNursingFrequency("q4h")}
                                                flex={1}
                                            >
                                                Q4H
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={nursingFrequency === "q8h" ? "solid" : "outline"}
                                                colorScheme={nursingFrequency === "q8h" ? "cyan" : "gray"}
                                                onClick={() => setNursingFrequency("q8h")}
                                                flex={1}
                                            >
                                                Q8H
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={nursingFrequency === "Continuous" ? "solid" : "outline"}
                                                colorScheme={nursingFrequency === "Continuous" ? "cyan" : "gray"}
                                                onClick={() => setNursingFrequency("Continuous")}
                                                flex={1}
                                            >
                                                Continuous
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Priority*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={nursingPriority === "High" ? "solid" : "outline"}
                                                colorScheme={nursingPriority === "High" ? "red" : "gray"}
                                                onClick={() => setNursingPriority("High")}
                                                flex={1}
                                            >
                                                High
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={nursingPriority === "Medium" ? "solid" : "outline"}
                                                colorScheme={nursingPriority === "Medium" ? "yellow" : "gray"}
                                                onClick={() => setNursingPriority("Medium")}
                                                flex={1}
                                            >
                                                Medium
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={nursingPriority === "Low" ? "solid" : "outline"}
                                                colorScheme={nursingPriority === "Low" ? "green" : "gray"}
                                                onClick={() => setNursingPriority("Low")}
                                                flex={1}
                                            >
                                                Low
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Duration*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={nursingDuration === "Until stabilized" ? "solid" : "outline"}
                                                colorScheme={nursingDuration === "Until stabilized" ? "teal" : "gray"}
                                                onClick={() => setNursingDuration("Until stabilized")}
                                                flex={1}
                                            >
                                                Until stabilized
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={nursingDuration === "Until discharge" ? "solid" : "outline"}
                                                colorScheme={nursingDuration === "Until discharge" ? "teal" : "gray"}
                                                onClick={() => setNursingDuration("Until discharge")}
                                                flex={1}
                                            >
                                                Until discharge
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl>
                                        <FormLabel fontSize="sm" fontWeight="bold">Additional Notes</FormLabel>
                                        <Textarea value={nursingNotes} onChange={(e) => setNursingNotes(e.target.value)} placeholder="Enter additional nursing notes..." size="sm" rows={2} />
                                    </FormControl>
                                </VStack>
                            )}

                            {selectedOrder.type === "transfer" && (
                                <VStack spacing={3} align="stretch">
                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Transfer From*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={transferFrom === "Ward" ? "solid" : "outline"}
                                                colorScheme={transferFrom === "Ward" ? "teal" : "gray"}
                                                onClick={() => setTransferFrom("Ward")}
                                                flex={1}
                                            >
                                                Ward
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={transferFrom === "Emergency Room" ? "solid" : "outline"}
                                                colorScheme={transferFrom === "Emergency Room" ? "teal" : "gray"}
                                                onClick={() => setTransferFrom("Emergency Room")}
                                                flex={1}
                                            >
                                                Emergency Room
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Transfer To*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={transferTo === "ICU" ? "solid" : "outline"}
                                                colorScheme={transferTo === "ICU" ? "teal" : "gray"}
                                                onClick={() => setTransferTo("ICU")}
                                                flex={1}
                                            >
                                                ICU
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={transferTo === "Stepdown" ? "solid" : "outline"}
                                                colorScheme={transferTo === "Stepdown" ? "teal" : "gray"}
                                                onClick={() => setTransferTo("Stepdown")}
                                                flex={1}
                                            >
                                                Stepdown
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Reason for Transfer*</FormLabel>
                                        <Textarea value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="Enter reason for transfer..." size="sm" rows={2} />
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Transport Mode*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={transferMode === "Ambulance" ? "solid" : "outline"}
                                                colorScheme={transferMode === "Ambulance" ? "yellow" : "gray"}
                                                onClick={() => setTransferMode("Ambulance")}
                                                flex={1}
                                            >
                                                Ambulance
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={transferMode === "Wheelchair" ? "solid" : "outline"}
                                                colorScheme={transferMode === "Wheelchair" ? "yellow" : "gray"}
                                                onClick={() => setTransferMode("Wheelchair")}
                                                flex={1}
                                            >
                                                Wheelchair
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Duration*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={transferDuration === "Until stable" ? "solid" : "outline"}
                                                colorScheme={transferDuration === "Until stable" ? "teal" : "gray"}
                                                onClick={() => setTransferDuration("Until stable")}
                                                flex={1}
                                            >
                                                Until stable
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={transferDuration === "For further monitoring" ? "solid" : "outline"}
                                                colorScheme={transferDuration === "For further monitoring" ? "teal" : "gray"}
                                                onClick={() => setTransferDuration("For further monitoring")}
                                                flex={1}
                                            >
                                                For further monitoring
                                            </Button>
                                        </HStack>
                                    </FormControl>
                                </VStack>
                            )}

                            {selectedOrder.type === "discharge" && (
                                <VStack spacing={3} align="stretch">
                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Disposition*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={dischargeDisposition === "Home" ? "solid" : "outline"}
                                                colorScheme={dischargeDisposition === "Home" ? "green" : "gray"}
                                                onClick={() => setDischargeDisposition("Home")}
                                                flex={1}
                                            >
                                                Home
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={dischargeDisposition === "Rehab" ? "solid" : "outline"}
                                                colorScheme={dischargeDisposition === "Rehab" ? "green" : "gray"}
                                                onClick={() => setDischargeDisposition("Rehab")}
                                                flex={1}
                                            >
                                                Rehab
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={dischargeDisposition === "SNF" ? "solid" : "outline"}
                                                colorScheme={dischargeDisposition === "SNF" ? "green" : "gray"}
                                                onClick={() => setDischargeDisposition("SNF")}
                                                flex={1}
                                            >
                                                SNF
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Follow-up Plan*</FormLabel>
                                        <input type="text" placeholder="e.g., Outpatient clinic within 1 week" value={followUp} onChange={(e) => setFollowUp(e.target.value)} style={{ padding: "8px", borderRadius: "4px", border: "1px solid #E2E8F0" }} />
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Transport*</FormLabel>
                                        <HStack spacing={2}>
                                            <Button
                                                size="sm"
                                                variant={dischargeTransport === "Self" ? "solid" : "outline"}
                                                colorScheme={dischargeTransport === "Self" ? "orange" : "gray"}
                                                onClick={() => setDischargeTransport("Self")}
                                                flex={1}
                                            >
                                                Self
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant={dischargeTransport === "Ambulance" ? "solid" : "outline"}
                                                colorScheme={dischargeTransport === "Ambulance" ? "orange" : "gray"}
                                                onClick={() => setDischargeTransport("Ambulance")}
                                                flex={1}
                                            >
                                                Ambulance
                                            </Button>
                                        </HStack>
                                    </FormControl>

                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" fontWeight="bold">Discharge Reason*</FormLabel>
                                        <Textarea value={dischargeReason} onChange={(e) => setDischargeReason(e.target.value)} placeholder="Enter discharge reason..." size="sm" rows={2} />
                                    </FormControl>
                                </VStack>
                            )}
                        </>
                    )}
                </VStack>
            </Box>

            <HStack
                spacing={3}
                p={4}
                borderTopWidth={1}
                borderColor="gray.200"
                bg="white"
                position="sticky"
                bottom={0}
                zIndex={10}
                boxShadow="0 -2px 10px rgba(0, 0, 0, 0.05)"
            >
                <Button variant="ghost" onClick={handleCancel} flex={1}>
                    Cancel
                </Button>
                <Button
                    colorScheme="teal"
                    onClick={handleSave}
                    isLoading={isSubmitting}
                    loadingText="Saving..."
                    isDisabled={!selectedOrder}
                    flex={1}
                >
                    Save Order
                </Button>
            </HStack>
        </Box>
    );
};