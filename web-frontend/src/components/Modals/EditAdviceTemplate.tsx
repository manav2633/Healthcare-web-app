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
  Textarea,
} from "@chakra-ui/react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AddIcon, DeleteIcon } from "@chakra-ui/icons";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const adviceSchema = z.object({
  adviceText: z.string().min(1, "Advice text is required"),
});

const schema = z.object({
  id: z.number(),
  name: z.string().min(1, "Template name is required"),
  advice: z.array(adviceSchema).min(1, "At least one advice is required"),
  type: z
    .string()
    .default("ADVICE")
    .transform(() => "ADVICE"),
});

type FormData = z.infer<typeof schema>;

interface EditAdviceTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: FormData) => void;
  templateId: number;
}

const EditAdviceTemplate = ({
  isOpen,
  onClose,
  onSave,
  templateId,
}: EditAdviceTemplateProps) => {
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
      advice: [{ adviceText: "" }],
      type: "ADVICE",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "advice",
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
            advice: template.advice.map((adv: any) => ({
              adviceText: adv.adviceText,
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
      console.error("Error updating advice template:", error);
      toast.error("Error updating template");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl">
      <ModalOverlay />
      <ModalContent maxH="90vh">
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalHeader>Edit Advice Template</ModalHeader>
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
                  <FormLabel mb={0}>Advice</FormLabel>
                  <Button
                    type="button"
                    leftIcon={<AddIcon />}
                    size="sm"
                    colorScheme="teal"
                    onClick={() => append({ adviceText: "" })}
                  >
                    Add Advice
                  </Button>
                </HStack>

                <VStack spacing={3} align="stretch">
                  {fields.map((field, index) => (
                    <HStack
                      key={field.id}
                      borderWidth={1}
                      p={3}
                      borderRadius="md"
                      align="flex-start"
                      spacing={3}
                    >
                      <FormControl
                        flex={1}
                        isInvalid={!!errors.advice?.[index]?.adviceText}
                      >
                        <Textarea
                          {...register(`advice.${index}.adviceText`)}
                          placeholder="Enter advice text"
                          rows={2}
                          resize="vertical"
                        />
                        {errors.advice?.[index]?.adviceText && (
                          <Box color="red.500" fontSize="sm" mt={1}>
                            {errors.advice[index]?.adviceText.message}
                          </Box>
                        )}
                      </FormControl>

                      {fields.length > 1 && (
                        <IconButton
                          aria-label="Remove advice"
                          icon={<DeleteIcon />}
                          colorScheme="red"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(index)}
                          mt={1}
                        />
                      )}
                    </HStack>
                  ))}
                </VStack>

                {errors.advice && (
                  <Box color="red.500" fontSize="sm" mt={2}>
                    {errors.advice.message}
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

export default EditAdviceTemplate;
