import { fetcher } from "@/services/fetcher";
import { Box, Button, HStack, VStack } from "@chakra-ui/react";
import React, { useState, useRef } from "react";
import { toast } from "react-toastify";
import { MedicationForm, MedicationFormData } from "@/components/common/MedicationForm"; // Adjust path

interface AddMedicationFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

export const AddMedicationForm: React.FC<AddMedicationFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const formRef = useRef<{ submit: () => void }>(null);

    const handleMedicationSubmit = async (
        data: MedicationFormData,
        selectedVariant: any,
        newMedicine: any
    ) => {
        if (!data.medicineName) {
            toast.error("Please select a medicine");
            return;
        }

        setIsSubmitting(true);

        try {
            const payload = {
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
                    // Optional: include more details if your backend needs them
                    medication_varient_id: selectedVariant?.medicine_variant_id || null,
                    form: selectedVariant?.form_name || "",
                    strength: selectedVariant?.strength_name || "",
                },
            };

            const response = await fetcher(
                { path: "/user/add-ipd-medication" },
                { json: payload }
            );

            if (response.success) {
                toast.success("Medication added successfully");
                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to add medication");
            }
        } catch (error: any) {
            console.error("Error adding medication:", error);
            toast.error(error.message || "Failed to add medication");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmitClick = () => {
        // Trigger the internal submit of MedicationForm
        formRef.current?.submit();
    };

    const handleCancel = () => {
        if (onCancel) onCancel();
    };

    return (
        <VStack spacing={6} align="stretch">
            {/* The common form handles everything: medicine search, dosage, duration, dates, remark */}
            <Box>
                <MedicationForm
                    formRef={formRef}
                    onSubmit={handleMedicationSubmit}
                    showAddMore={false}           // We don't want "Add More" here
                    onCreateMedicineClick={() => {
                        toast.info("Create new medicine feature can be implemented here if needed");
                    }}
                    editingData={null}            // Always in add mode
                />
            </Box>

            {/* Action buttons at the bottom */}
            <HStack justify="flex-end" spacing={4} pt={6} borderTop="1px solid" borderColor="gray.200">
                <Button 
                    variant="outline" 
                    onClick={handleCancel}
                    isDisabled={isSubmitting}
                >
                    Cancel
                </Button>
                <Button
                    colorScheme="teal"
                    onClick={handleSubmitClick}
                    isLoading={isSubmitting}
                >
                    Add Medication
                </Button>
            </HStack>
        </VStack>
    );
};