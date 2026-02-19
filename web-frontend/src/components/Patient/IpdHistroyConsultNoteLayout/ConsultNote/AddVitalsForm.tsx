import { fetcher } from "@/services/fetcher";
import {
    Box,
    Button,
    FormControl,
    FormErrorMessage,
    FormLabel,
    Grid,
    GridItem,
    Input,
    VStack,
    HStack,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "react-toastify";

const vitalsSchema = z.object({
    bloodPressure: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{2,3}\/\d{2,3}$/.test(val), {
            message: "Invalid BP format (e.g., 120/80)",
        }),
    pulseRate: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
            message: "Invalid pulse rate",
        }),
    spo2: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
            message: "Invalid SpO₂ value",
        }),
    temperature: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{2}(\.\d{1,2})?$/.test(val), {
            message: "Invalid temperature",
        }),
    respiratoryRate: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{1,2}$/.test(val), {
            message: "Invalid respiratory rate",
        }),
    bloodSugar: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
            message: "Invalid blood sugar value",
        }),
    weight: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{1,3}(\.\d{1,2})?$/.test(val), {
            message: "Invalid weight",
        }),
    height: z
        .string()
        .optional()
        .refine((val) => !val || /^\d{2,3}(\.\d{1,2})?$/.test(val), {
            message: "Invalid height",
        }),
});

type VitalsFormData = z.infer<typeof vitalsSchema>;

interface AddVitalsFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
    autoFillLatest?: boolean;
}

export const AddVitalsForm: React.FC<AddVitalsFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
    autoFillLatest = false,
}) => {
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        reset,
        setValue,
    } = useForm<VitalsFormData>({
        resolver: zodResolver(vitalsSchema),
    });

    useEffect(() => {
        const fetchLatestVitals = async () => {
            if (autoFillLatest && patientId) {
                try {
                    const response = await fetcher(
                        { path: "/user/patient-info" },
                        {
                            json: { id: patientId },
                        }
                    );

                    if (response?.success && response.data?.latestVitals) {
                        let latestVitals = response.data.latestVitals;

                        if (typeof latestVitals === "string") {
                            try {
                                latestVitals = JSON.parse(latestVitals);
                            } catch (e) {
                                console.error("Error parsing latestVitals:", e);
                                return;
                            }
                        }

                        if (latestVitals.bloodPressure) setValue("bloodPressure", latestVitals.bloodPressure);
                        if (latestVitals.pulseRate) setValue("pulseRate", latestVitals.pulseRate);
                        if (latestVitals.spo2) setValue("spo2", latestVitals.spo2);
                        if (latestVitals.temperature) setValue("temperature", latestVitals.temperature);
                        if (latestVitals.respiratoryRate) setValue("respiratoryRate", latestVitals.respiratoryRate);
                        if (latestVitals.bloodSugar) setValue("bloodSugar", latestVitals.bloodSugar);
                        if (latestVitals.weight) setValue("weight", latestVitals.weight);
                        if (latestVitals.height) setValue("height", latestVitals.height);
                    }
                } catch (error) {
                    console.error("Error fetching latest vitals:", error);
                }
            }
        };

        fetchLatestVitals();
    }, [autoFillLatest, patientId, setValue]);

    const onSubmit = async (data: VitalsFormData) => {
        try {
            const vitals: any = {};
            if (data.bloodPressure) vitals.bloodPressure = data.bloodPressure;
            if (data.pulseRate) vitals.pulseRate = data.pulseRate;
            if (data.spo2) vitals.spo2 = data.spo2;
            if (data.temperature) vitals.temperature = data.temperature;
            if (data.respiratoryRate) vitals.respiratoryRate = data.respiratoryRate;
            if (data.bloodSugar) vitals.bloodSugar = data.bloodSugar;
            if (data.weight) vitals.weight = data.weight;
            if (data.height) vitals.height = data.height;

            if (Object.keys(vitals).length === 0) {
                toast.error("Please enter at least one vital sign");
                return;
            }

            const response = await fetcher(
                { path: "/user/add-ipd-vitals" },
                {
                    json: {
                        patientId,
                        admissionId,
                        vitals,
                    },
                }
            );

            if (response.success) {
                toast.success("Vitals added successfully");
                reset();
                if (onSave) onSave();
            } else {
                throw new Error(response.message || "Failed to add vitals");
            }
        } catch (error: any) {
            console.error("Error adding vitals:", error);
            toast.error(error.message || "Error adding vitals");
        }
    };

    const onFormError = (errors: any) => {
        console.log("Form validation errors:", errors);
        toast.error("Please fix the form errors before submitting");
    };

    const handleCancel = () => {
        reset();
        if (onCancel) onCancel();
    };

    return (
        <Box as="form" onSubmit={handleSubmit(onSubmit, onFormError)} h={"100%"} display="flex" flexDirection="column">
            <Box flex={1} overflowY="auto" pb={4}>
                <Grid templateColumns="repeat(2, 1fr)" gap={4} width="95%" p={4}>
                    <GridItem>
                        <FormControl isInvalid={!!errors.bloodPressure}>
                            <FormLabel fontSize="sm">Blood Pressure</FormLabel>
                            <Input {...register("bloodPressure")} placeholder="120/80" size="md" />
                            <FormErrorMessage>{errors.bloodPressure?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.pulseRate}>
                            <FormLabel fontSize="sm">Pulse Rate (bpm)</FormLabel>
                            <Input {...register("pulseRate")} placeholder="72" size="md" />
                            <FormErrorMessage>{errors.pulseRate?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.spo2}>
                            <FormLabel fontSize="sm">SpO₂ (%)</FormLabel>
                            <Input {...register("spo2")} placeholder="98" size="md" />
                            <FormErrorMessage>{errors.spo2?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.temperature}>
                            <FormLabel fontSize="sm">Temperature (°F)</FormLabel>
                            <Input {...register("temperature")} placeholder="98.6" size="md" />
                            <FormErrorMessage>{errors.temperature?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.respiratoryRate}>
                            <FormLabel fontSize="sm">Respiratory Rate (/min)</FormLabel>
                            <Input {...register("respiratoryRate")} placeholder="16" size="md" />
                            <FormErrorMessage>{errors.respiratoryRate?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.bloodSugar}>
                            <FormLabel fontSize="sm">Blood Sugar (mg/dL)</FormLabel>
                            <Input {...register("bloodSugar")} placeholder="95" size="md" />
                            <FormErrorMessage>{errors.bloodSugar?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.weight}>
                            <FormLabel fontSize="sm">Weight (kg)</FormLabel>
                            <Input {...register("weight")} placeholder="70" size="md" />
                            <FormErrorMessage>{errors.weight?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>

                    <GridItem>
                        <FormControl isInvalid={!!errors.height}>
                            <FormLabel fontSize="sm">Height (cm)</FormLabel>
                            <Input {...register("height")} placeholder="170" size="md" />
                            <FormErrorMessage>{errors.height?.message}</FormErrorMessage>
                        </FormControl>
                    </GridItem>
                </Grid>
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
                    type="submit"
                    isLoading={isSubmitting}
                    loadingText="Saving..."
                    flex={1}
                >
                    Save Vitals
                </Button>
            </HStack>
        </Box>
    );
};
