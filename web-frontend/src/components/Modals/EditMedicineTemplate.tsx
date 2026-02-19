import React, { useEffect } from "react";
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
  VStack,
  HStack,
  Box,
  IconButton,
  Grid,
  GridItem,
} from "@chakra-ui/react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AddIcon, DeleteIcon } from "@chakra-ui/icons";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const medicationSchema = z.object({
  medicineName: z.string().min(1, "Medicine name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  duration: z.string().min(1, "Duration is required"),
  route: z.string().optional(),
  instructions: z.string().optional(),
  when: z.string().optional(),
});

const schema = z.object({
  id: z.number(),
  name: z.string().min(1, "Template name is required"),
  medications: z
    .array(medicationSchema)
    .min(1, "At least one medication is required"),
  type: z
    .string()
    .default("MEDICATION")
    .transform(() => "MEDICATION"),
});

type FormData = z.infer<typeof schema>;

interface EditMedicineTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FormData) => void;
  templateId: number;
}

const EditMedicineTemplate = ({
  isOpen,
  onClose,
  onSave,
  templateId,
}: EditMedicineTemplateProps) => {
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      id: templateId,
      name: "",
      medications: [{ medicineName: "", dosage: "", duration: "" }],
      type: "MEDICATION",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "medications",
  });

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        const res = await fetcher(
          { path: "/templates/view" },
          { json: { id: templateId } }
        );
        if (res) {
          const template = res;
          reset({
            id: template.id,
            name: template.name,
            type: template.type,
            medications: template.medications.map((med: any) => ({
              medicineName: med.medicineName,
              dosage: med.dosage,
              duration: med.duration,
              route: med.route || "",
              instructions: med.instructions || "",
              when: med.when || "",
            })),
          });
        }
      } catch (error) {
        console.error("Error fetching template:", error);
        toast.error("Error loading template");
      }
    };

    if (isOpen && templateId) {
      fetchTemplate();
    }
  }, [isOpen, templateId, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      const res: any = await fetcher(
        { path: "/templates/edit" },
        { json: data }
      );

      if (res?.id) {
        toast.success("Updated successfully");
        onClose();
        onSave(res);
      } else {
        toast.error("Problem while updating!");
      }
    } catch (error) {
      console.error("Error updating medicine template:", error);
      toast.error("Error updating template");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="4xl">
      <ModalOverlay />
      <ModalContent maxH="90vh">
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalHeader>Edit Medicine Template</ModalHeader>
          <ModalCloseButton />
          <ModalBody overflowY="auto" maxH="calc(90vh - 140px)">
            <VStack spacing={4} align="stretch">
              <FormControl isInvalid={!!errors.name}>
                <FormLabel>Template Name</FormLabel>
                <Input
                  {...register("name")}
                  placeholder="Enter template name"
                />
                {errors.name && (
                  <Box color="red.500" fontSize="sm">
                    {errors.name.message}
                  </Box>
                )}
              </FormControl>

              <Box>
                <HStack justify="space-between" mb={3}>
                  <FormLabel mb={0}>Medications</FormLabel>
                  <Button
                    type="button"
                    leftIcon={<AddIcon />}
                    size="sm"
                    colorScheme="teal"
                    onClick={() =>
                      append({
                        medicineName: "",
                        dosage: "",
                        duration: "",
                        route: "",
                        instructions: "",
                        when: "",
                      })
                    }
                  >
                    Add Medication
                  </Button>
                </HStack>

                <VStack spacing={4} align="stretch">
                  {fields.map((field, index) => (
                    <Box
                      key={field.id}
                      borderWidth={1}
                      p={4}
                      borderRadius="md"
                      position="relative"
                    >
                      <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                        <GridItem>
                          <FormControl
                            isInvalid={
                              !!errors.medications?.[index]?.medicineName
                            }
                          >
                            <FormLabel>Medicine Name</FormLabel>
                            <Input
                              {...register(`medications.${index}.medicineName`)}
                              placeholder="Enter medicine name"
                            />
                            {errors.medications?.[index]?.medicineName && (
                              <Box color="red.500" fontSize="sm">
                                {
                                  errors.medications[index]?.medicineName
                                    ?.message
                                }
                              </Box>
                            )}
                          </FormControl>
                        </GridItem>

                        <GridItem>
                          <FormControl
                            isInvalid={!!errors.medications?.[index]?.dosage}
                          >
                            <FormLabel>Dosage</FormLabel>
                            <Input
                              {...register(`medications.${index}.dosage`)}
                              placeholder="Enter dosage"
                            />
                            {errors.medications?.[index]?.dosage && (
                              <Box color="red.500" fontSize="sm">
                                {errors.medications[index]?.dosage?.message}
                              </Box>
                            )}
                          </FormControl>
                        </GridItem>

                        <GridItem>
                          <FormControl
                            isInvalid={!!errors.medications?.[index]?.duration}
                          >
                            <FormLabel>Duration</FormLabel>
                            <Input
                              {...register(`medications.${index}.duration`)}
                              placeholder="Enter duration"
                            />
                            {errors.medications?.[index]?.duration && (
                              <Box color="red.500" fontSize="sm">
                                {errors.medications[index]?.duration?.message}
                              </Box>
                            )}
                          </FormControl>
                        </GridItem>

                        <GridItem>
                          <FormControl>
                            <FormLabel>Route</FormLabel>
                            <Input
                              {...register(`medications.${index}.route`)}
                              placeholder="Enter route (optional)"
                            />
                          </FormControl>
                        </GridItem>

                        <GridItem>
                          <FormControl>
                            <FormLabel>When</FormLabel>
                            <Input
                              {...register(`medications.${index}.when`)}
                              placeholder="Enter when to take (optional)"
                            />
                          </FormControl>
                        </GridItem>

                        <GridItem>
                          <FormControl>
                            <FormLabel>Instructions</FormLabel>
                            <Input
                              {...register(`medications.${index}.instructions`)}
                              placeholder="Enter instructions (optional)"
                            />
                          </FormControl>
                        </GridItem>
                      </Grid>

                      {fields.length > 1 && (
                        <IconButton
                          aria-label="Remove medication"
                          icon={<DeleteIcon />}
                          colorScheme="red"
                          variant="ghost"
                          size="sm"
                          position="absolute"
                          top={2}
                          right={2}
                          onClick={() => remove(index)}
                        />
                      )}
                    </Box>
                  ))}
                </VStack>

                {errors.medications && (
                  <Box color="red.500" fontSize="sm" mt={2}>
                    {errors.medications.message}
                  </Box>
                )}
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button colorScheme="gray" mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" colorScheme="teal" isLoading={isSubmitting}>
              Update Template
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
};

export default EditMedicineTemplate;
