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
} from "@chakra-ui/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState, useEffect } from "react";
import AsyncSelect from "react-select/async";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";


const investigationTemplateSchema = z.object({
  id: z.number(),
  name: z
    .string()
    .min(1, "Template name is required")
    .min(3, "Template name must be at least 3 characters"),
  investigations: z
    .array(z.union([z.string(), z.number()]).transform((val) => String(val)))
    .min(1, "At least one investigation must be selected"),
  type: z.string().default("INVESTIGATION"),
});

type InvestigationTemplateFormData = z.infer<
  typeof investigationTemplateSchema
>;

interface EditInvestigationTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: InvestigationTemplateFormData) => void;
  templateId: number;
}


const loadInvestigations = async (inputText: string) => {
  try {
    const res = await fetcher(
      { path: `/user/investigations` },
      { json: { keywords: inputText } }
    );
    if (res?.success && res.data?.length > 0) {
      return res.data;
    }
    return [];
  } catch (error) {
    console.error("Error fetching investigations:", error);
    return [];
  }
};

const EditInvestigationTemplate = ({
  isOpen,
  onClose,
  onSave,
  templateId,
}: EditInvestigationTemplateProps) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InvestigationTemplateFormData>({
    resolver: zodResolver(investigationTemplateSchema),
    defaultValues: {
      id: templateId,
      name: "",
      investigations: [],
      type: "INVESTIGATION",
    },
  });

  const [selectedInvestigations, setSelectedInvestigations] = useState<
    Array<{ value: string; label: string }>
  >([]);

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
            investigations: template.investigations.map(
              (inv: any) => inv.investigationName
            ),
          });

          setSelectedInvestigations(
            template.investigations.map((inv: any) => ({
              value: inv.investigationName,
              label: inv.investigationName,
            }))
          );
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

  const onSubmit = async (data: InvestigationTemplateFormData) => {
    try {
      const res: any = await fetcher(
        { path: "/templates/edit" },
        { json: data }
      );

      if (res?.id) {
        toast.success("Updated successfully");
        reset();
        setSelectedInvestigations([]);
        onClose();
        onSave(res);
      } else {
        toast.error("Problem while updating!");
      }
    } catch (error) {
      console.error("Error updating investigation template:", error);
      toast.error("Error updating template");
    }
  };

  const handleClose = () => {
    reset();
    setSelectedInvestigations([]);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Edit Investigation Template</ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          <VStack spacing={4} align="stretch">
            <FormControl isInvalid={!!errors.name}>
              <FormLabel>Template Name</FormLabel>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder="Enter template name"
                    size="md"
                  />
                )}
              />
              <FormErrorMessage>{errors.name?.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.investigations}>
              <FormLabel>Select Investigations</FormLabel>
              <Controller
                name="investigations"
                control={control}
                render={({ field: { onChange, value } }) => (
                  <AsyncSelect
                    isMulti
                    placeholder="Type to search investigations..."
                    loadOptions={loadInvestigations}
                    onChange={(newValue: any) => {
                      const selectedOptions = newValue || [];
                      setSelectedInvestigations(selectedOptions);
                      onChange(
                        selectedOptions.map((v: any) => String(v.label))
                      );
                    }}
                    value={selectedInvestigations}
                    cacheOptions
                    defaultOptions
                  />
                )}
              />
              <FormErrorMessage>
                {errors.investigations?.message}
              </FormErrorMessage>
            </FormControl>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            colorScheme="teal"
            onClick={handleSubmit(onSubmit)}
            isLoading={isSubmitting}
          >
            Update Template
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default EditInvestigationTemplate;
