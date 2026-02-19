"use client";

import {
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  VStack,
  Box,
  Tag,
  TagLabel,
  TagCloseButton,
  Wrap,
  WrapItem,
  Checkbox,
  Text,
  HStack,
  Divider,
} from "@chakra-ui/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";


const superTemplateSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, "Super Template name is required"),
  description: z.string().optional(),
  templateIds: z.array(z.number()).min(1, "Select at least one template"),
});

type SuperTemplateFormData = z.infer<typeof superTemplateSchema>;

interface TemplateItem {
  id: number;
  name: string;
  type: "INVESTIGATION" | "MEDICATION" | "ADVICE";
}

interface AddSuperTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  editData?: {
    id: number;
    name: string;
    description?: string;
    templateIds?: number[];
  } | null;
}

const AddSuperTemplate = ({
  isOpen,
  onClose,
  onSave,
  editData,
}: AddSuperTemplateProps) => {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(false);
  const isEditMode = !!editData;

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SuperTemplateFormData>({
    resolver: zodResolver(superTemplateSchema),
    defaultValues: { id: undefined, name: "", description: "", templateIds: [] },
  });

  const selectedTemplates = watch("templateIds");

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const res: any = await fetcher({
        path: "/templates/get-user's-templates",
      });
      if (res) setTemplates(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchTemplates();
      if (editData) {
        reset({
          id: editData.id,
          name: editData.name,
          description: editData.description || "",
          templateIds: editData.templateIds || [],
        });
      } else {
        reset({ id: undefined, name: "", description: "", templateIds: [] });
      }
    }
  }, [isOpen, editData]);

  const handleToggle = (id: number) => {
    const current = selectedTemplates || [];
    if (current.includes(id)) {
      setValue(
        "templateIds",
        current.filter((x) => x !== id)
      );
    } else {
      setValue("templateIds", [...current, id]);
    }
  };

  const handleRemove = (id: number) => {
    setValue(
      "templateIds",
      selectedTemplates.filter((x) => x !== id)
    );
  };

  const groupedTemplates = {
    INVESTIGATION: templates.filter((t) => t.type === "INVESTIGATION"),
    MEDICATION: templates.filter((t) => t.type === "MEDICATION"),
    ADVICE: templates.filter((t) => t.type === "ADVICE"),
  };

  const onSubmit = async (data: SuperTemplateFormData) => {
    try {
      const endpoint = isEditMode ? "/super-templates/edit" : "/super-templates/add";
      const res: any = await fetcher(
        { path: endpoint },
        { json: data }
      );
      if (res?.id || res?.name) {
        toast.success(`Super Template ${isEditMode ? 'updated' : 'created'} successfully!`);
        reset();
        onClose();
        onSave(res);
      } else {
        toast.error(`Error ${isEditMode ? 'updating' : 'saving'} Super Template`);
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="5xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{isEditMode ? 'Edit' : 'Add'} Super Template</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack align="stretch" spacing={5}>
            <FormControl isInvalid={!!errors.name}>
              <FormLabel>Super Template Name</FormLabel>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="Enter super template name" />
                )}
              />
              <FormErrorMessage>{errors.name?.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.description}>
              <FormLabel>Description (Optional)</FormLabel>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <Input {...field} placeholder="Enter description" />
                )}
              />
              <FormErrorMessage>{errors.description?.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.templateIds}>
              <FormLabel>Select Templates</FormLabel>

              <HStack align="start" spacing={4} flexWrap="wrap">
                {Object.entries(groupedTemplates).map(([type, items]) => (
                  <Box
                    key={type}
                    borderWidth="1px"
                    borderRadius="lg"
                    p={3}
                    flex="1"
                    minW="300px"
                  >
                    <Text fontWeight="bold" mb={2}>
                      {type} ({items.length})
                    </Text>
                    <Divider mb={2} />
                    {loading ? (
                      <Text fontSize="sm">Loading...</Text>
                    ) : items.length > 0 ? (
                      items.map((t) => (
                        <Checkbox
                          key={t.id}
                          isChecked={selectedTemplates.includes(t.id)}
                          onChange={() => handleToggle(t.id)}
                          mb={2}
                        >
                          {t.name}
                        </Checkbox>
                      ))
                    ) : (
                      <Text fontSize="sm" color="gray.500">
                        No templates found
                      </Text>
                    )}
                  </Box>
                ))}
              </HStack>

              <FormErrorMessage>{errors.templateIds?.message}</FormErrorMessage>

              {selectedTemplates.length > 0 && (
                <Box mt={3}>
                  <Wrap>
                    {selectedTemplates.map((id) => {
                      const t = templates.find((x) => x.id === id);
                      return (
                        <WrapItem key={id}>
                          <Tag size="md" colorScheme="teal">
                            <TagLabel>{t?.name}</TagLabel>
                            <TagCloseButton onClick={() => handleRemove(id)} />
                          </Tag>
                        </WrapItem>
                      );
                    })}
                  </Wrap>
                </Box>
              )}
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            colorScheme="teal"
            onClick={handleSubmit(onSubmit)}
            isLoading={isSubmitting}
            ml={3}
          >
            {isEditMode ? 'Update' : 'Save'} Super Template
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default AddSuperTemplate;
