import React from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  Select,
  VStack,
  HStack,
  Box,
  IconButton,
  useToast,
  Text,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AddIcon, DeleteIcon } from "@chakra-ui/icons";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import { AsyncSelect } from "chakra-react-select";

const medicationschema = z.object({
  medicineName: z.string().min(1, "Medicine name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  customDosage: z.string().optional(),
  duration: z.string().min(1, "Duration is required"),
  customDuration: z.string().optional(),
  when: z.string().min(1, "Timing is required"),
  customWhen: z.string().optional(),
});

const schema = z.object({
  name: z.string().min(1, "Template name is required"),
  medications: z
    .array(medicationschema)
    .min(1, "At least one medicine is required"),
});

type FormData = z.infer<typeof schema>;

const AddMedicineTemplate = ({
  isOpen,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FormData) => void;
}) => {
  const loadMedicines = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: `/user/medicines` },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data;
      }
      return [];
    } catch (error) {
      console.error("Error fetching medicines:", error);
      return [];
    }
  };

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      medications: [{ medicineName: "", dosage: "", duration: "", when: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "medications",
  });

  const onSubmit = async (data: FormData) => {
    try {
      type Medication = z.infer<typeof medicationschema>;
      const processedData = data.medications.map((med: Medication) => ({
        ...med,
        dosage: med.dosage === "custom" ? med.customDosage : med.dosage,
        duration: med.duration === "custom" ? med.customDuration : med.duration,
        when: med.when === "custom" ? med.customWhen : med.when,
        customDosage: undefined,
        customDuration: undefined,
        customWhen: undefined,
      }));

      const json = {
        ...data,
        type: "MEDICATION" as const,
        medications: processedData,
      };

      const res: any = await fetcher({ path: "/templates/add" }, { json });

      if (res?.id) {
        toast.success("save successfully");

        onClose();
        onSave(res);
      } else {
        toast.error("Problem while saving...!");
      }
    } catch (error) {
      console.error("Error saving medicine template:", error);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalHeader>Add Medicine Template</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <FormControl isInvalid={!!errors.name}>
                <FormLabel>Template Name</FormLabel>
                <Input
                  {...register("name")}
                  placeholder="Enter template name"
                />
                {errors.name && (
                  <Box color="red.500">{errors.name.message}</Box>
                )}
              </FormControl>

              <Box>
                <HStack justify="space-between" mb={2}>
                  <FormLabel>medications</FormLabel>
                  <Button
                    type="button"
                    leftIcon={<AddIcon />}
                    size="sm"
                    colorScheme="blue"
                    onClick={() =>
                      append({
                        medicineName: "",
                        dosage: "",
                        duration: "",
                        when: "",
                      })
                    }
                  >
                    Add Medicine
                  </Button>
                </HStack>

                {fields.map((field, index) => (
                  <Box
                    key={field.id}
                    borderWidth={1}
                    p={4}
                    borderRadius="md"
                    mb={4}
                  >
                    <VStack spacing={3} align="stretch">
                      <FormControl
                        isInvalid={!!errors.medications?.[index]?.medicineName}
                      >
                        <FormLabel>Medicine Name</FormLabel>
                        <Controller
                          name={`medications.${index}.medicineName`}
                          control={control}
                          render={({ field }) => (
                            <AsyncSelect
                              placeholder="Search medicine..."
                              loadOptions={loadMedicines}
                              onChange={(selectedOption: any) => {
                                field.onChange(selectedOption?.label || "");
                              }}
                              value={
                                field.value
                                  ? { label: field.value, value: field.value }
                                  : null
                              }
                              isClearable
                              cacheOptions
                              defaultOptions
                              styles={{
                                control: (base) => ({
                                  ...base,
                                  minHeight: "40px",
                                  fontSize: "14px",
                                }),
                                menu: (base) => ({
                                  ...base,
                                  zIndex: 9999,
                                }),
                              }}
                            />
                          )}
                        />
                        {errors.medications?.[index]?.medicineName && (
                          <Box color="red.500">
                            {errors.medications[index]?.medicineName.message}
                          </Box>
                        )}
                      </FormControl>

                     
                      <FormControl
                        isInvalid={!!errors.medications?.[index]?.dosage}
                      >
                        <FormLabel fontSize="sm">Medicine Dose</FormLabel>
                        <Controller
                          name={`medications.${index}.dosage`}
                          control={control}
                          render={({ field }) => (
                            <Box>
                              <Wrap spacing={2}>
                                {["1-0-0", "0-1-0", "0-0-1", "1-1-0", "1-0-1", "0-1-1", "1-1-1"].map((dose) => (
                                  <WrapItem key={dose}>
                                    <Button
                                      size="sm"
                                      variant={field.value === dose ? "solid" : "outline"}
                                      colorScheme={field.value === dose ? "teal" : "gray"}
                                      onClick={() => field.onChange(dose)}
                                    >
                                      {dose}
                                    </Button>
                                  </WrapItem>
                                ))}
                                <WrapItem>
                                  <Button
                                    size="sm"
                                    variant={field.value === "custom" ? "solid" : "outline"}
                                    colorScheme={field.value === "custom" ? "teal" : "gray"}
                                    onClick={() => field.onChange("custom")}
                                  >
                                    Custom
                                  </Button>
                                </WrapItem>
                              </Wrap>
                              {field.value === "custom" && (
                                <Input
                                  mt={2}
                                  size="sm"
                                  placeholder="Enter custom dosage"
                                  {...register(
                                    `medications.${index}.customDosage` as const,
                                    { required: "Custom dosage required" }
                                  )}
                                />
                              )}
                            </Box>
                          )}
                        />
                        {errors.medications?.[index]?.dosage && (
                          <Box color="red.500">
                            {errors.medications[index]?.dosage.message}
                          </Box>
                        )}
                      </FormControl>

                      
                      <FormControl
                        isInvalid={!!errors.medications?.[index]?.duration}
                      >
                        <FormLabel fontSize="sm">Duration</FormLabel>
                        <Controller
                          name={`medications.${index}.duration`}
                          control={control}
                          render={({ field }) => (
                            <Box>
                              <Wrap spacing={2}>
                                {["5 Days", "1 Week", "1 Month", "3 Months"].map((dur) => (
                                  <WrapItem key={dur}>
                                    <Button
                                      size="sm"
                                      variant={field.value === dur ? "solid" : "outline"}
                                      colorScheme={field.value === dur ? "teal" : "gray"}
                                      onClick={() => field.onChange(dur)}
                                    >
                                      {dur}
                                    </Button>
                                  </WrapItem>
                                ))}
                                <WrapItem>
                                  <Button
                                    size="sm"
                                    variant={field.value === "custom" ? "solid" : "outline"}
                                    colorScheme={field.value === "custom" ? "teal" : "gray"}
                                    onClick={() => field.onChange("custom")}
                                  >
                                    Custom
                                  </Button>
                                </WrapItem>
                              </Wrap>
                              {field.value === "custom" && (
                                <Input
                                  mt={2}
                                  size="sm"
                                  placeholder="Enter custom duration"
                                  {...register(
                                    `medications.${index}.customDuration` as const,
                                    { required: "Custom duration required" }
                                  )}
                                />
                              )}
                            </Box>
                          )}
                        />
                        {errors.medications?.[index]?.duration && (
                          <Box color="red.500">
                            {errors.medications[index]?.duration.message}
                          </Box>
                        )}
                      </FormControl>

                    
                      <FormControl
                        isInvalid={!!errors.medications?.[index]?.when}
                      >
                        <FormLabel fontSize="sm">When</FormLabel>
                        <Controller
                          name={`medications.${index}.when`}
                          control={control}
                          render={({ field }) => (
                            <Box>
                              <Wrap spacing={2}>
                                {["Before Food", "After Food"].map((when) => (
                                  <WrapItem key={when}>
                                    <Button
                                      size="sm"
                                      variant={field.value === when ? "solid" : "outline"}
                                      colorScheme={field.value === when ? "teal" : "gray"}
                                      onClick={() => field.onChange(when)}
                                    >
                                      {when}
                                    </Button>
                                  </WrapItem>
                                ))}
                                <WrapItem>
                                  <Button
                                    size="sm"
                                    variant={field.value === "Custom" ? "solid" : "outline"}
                                    colorScheme={field.value === "Custom" ? "teal" : "gray"}
                                    onClick={() => field.onChange("Custom")}
                                  >
                                    Custom
                                  </Button>
                                </WrapItem>
                              </Wrap>
                              {field.value === "Custom" && (
                                <Input
                                  mt={2}
                                  size="sm"
                                  placeholder="Enter custom timing"
                                  {...register(
                                    `medications.${index}.customWhen` as const,
                                    { required: "Custom timing required" }
                                  )}
                                />
                              )}
                            </Box>
                          )}
                        />
                        {errors.medications?.[index]?.when && (
                          <Box color="red.500">
                            {errors.medications[index]?.when.message}
                          </Box>
                        )}
                      </FormControl>

                      {fields.length > 1 && (
                        <IconButton
                          aria-label="Remove medicine"
                          icon={<DeleteIcon />}
                          colorScheme="red"
                          variant="ghost"
                          alignSelf="flex-end"
                          onClick={() => remove(index)}
                        />
                      )}
                    </VStack>
                  </Box>
                ))}
                {errors.medications && (
                  <Box color="red.500">{errors.medications.message}</Box>
                )}
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="gray" mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" colorScheme="blue" isLoading={isSubmitting}>
              Save Template
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
};

export default AddMedicineTemplate;
