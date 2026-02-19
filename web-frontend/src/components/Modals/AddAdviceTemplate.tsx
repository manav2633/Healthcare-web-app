// src/components/Modals/AdviceTemplateDrawer.tsx
"use client";

import React, { useEffect, useState } from "react";
import {
  Drawer,
  DrawerOverlay,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerFooter,
  DrawerCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  VStack,
  HStack,
  Box,
  IconButton,
  Textarea,
  Tag,
  Wrap,
  WrapItem,
  Text,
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
  name: z.string().min(1, "Template name is required"),
  advice: z.array(adviceSchema).min(1, "At least one advice is required"),
  type: z.string().default("ADVICE"),
});

type FormData = z.infer<typeof schema>;

interface AdviceTemplateDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  mode: "create" | "edit" | "view";
  templateId?: number | null;
}

const AdviceTemplateDrawer = ({
  isOpen,
  onClose,
  onSaved,
  mode,
  templateId,
}: AdviceTemplateDrawerProps) => {
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [adviceList, setAdviceList] = useState<{ adviceText: string }[]>([{ adviceText: "" }]);

  const isViewMode = mode === "view";

  // For form modes (create/edit)
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      advice: [{ adviceText: "" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "advice",
  });

  // Load data for edit/view
  useEffect(() => {
    if ((mode === "edit" || mode === "view") && templateId && isOpen) {
      fetcher({ path: "/templates/get-template-by-id" }, { json: { id: templateId } })
        .then((res) => {
          if (res?.success && res.data) {
            const data = res.data;
            const adviceItems = (data.advice || []).map((a: any) => ({ adviceText: a.adviceText || "" }));
            setTemplateName(data.name || "");
            setAdviceList(adviceItems);

            if (mode === "edit") {
              reset({
                name: data.name || "",
                advice: adviceItems,
                type: "ADVICE",
              });
            }
            setInitialDataLoaded(true);
          } else {
            toast.error("Failed to load template");
            onClose();
          }
        })
        .catch((err) => {
          console.error("Error loading template:", err);
          toast.error("Failed to load template");
          onClose();
        });
    } else if (mode === "create") {
      reset({ name: "", advice: [{ adviceText: "" }] });
      setTemplateName("");
      setAdviceList([{ adviceText: "" }]);
      setInitialDataLoaded(true);
    }
  }, [mode, templateId, isOpen, reset, onClose]);

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        ...(mode === "edit" && { id: templateId }),
      };

      const path = mode === "edit" ? "/templates/update" : "/templates/create";
      const res: any = await fetcher({ path }, { json: payload });

      if (res?.id || res?.success) {
        toast.success(`${mode === "edit" ? "Updated" : "Saved"} successfully`);
        onClose();
        onSaved();
      } else {
        toast.error("Problem while saving...!");
      }
    } catch (error) {
      console.error("Error saving advice template:", error);
      toast.error("Error saving template");
    }
  };

  const handleClose = () => {
    reset();
    setTemplateName("");
    setAdviceList([{ adviceText: "" }]);
    setInitialDataLoaded(false);
    onClose();
  };

  if (!initialDataLoaded && (mode === "edit" || mode === "view") && isOpen) {
    return (
      <Drawer isOpen={isOpen} placement="right" size="lg" onClose={handleClose}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerHeader>Loading...</DrawerHeader>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Drawer isOpen={isOpen} placement="right" size="lg" onClose={handleClose}>
      <DrawerOverlay bg="blackAlpha.300" />
      <DrawerContent maxW="600px">
        <DrawerHeader borderBottomWidth="1px">
          {mode === "create"
            ? "Add Advice Template"
            : mode === "edit"
            ? "Edit Advice Template"
            : "View Advice Template"}
          <DrawerCloseButton />
        </DrawerHeader>

        <DrawerBody pt={6} overflowY="auto">
          <VStack spacing={4} align="stretch">
            {/* Template Name */}
            <FormControl isInvalid={!!errors.name && mode !== "view"}>
              <FormLabel>Template Name</FormLabel>
              {isViewMode ? (
                <Text fontSize="md" fontWeight="medium">
                  {templateName}
                </Text>
              ) : (
                <Input
                  {...register("name")}
                  placeholder="Enter template name"
                  isDisabled={isSubmitting}
                />
              )}
              {errors.name && !isViewMode && (
                <Box color="red.500" fontSize="sm">
                  {errors.name.message}
                </Box>
              )}
            </FormControl>

            {/* Advice List */}
            <Box>
              <FormLabel mb={2}>
                Advice ({isViewMode ? adviceList.length : fields.length})
              </FormLabel>

              {isViewMode ? (
                <Wrap spacing={2}>
                  {adviceList.map((adv, idx) => (
                    <WrapItem key={idx}>
                      <Tag size="md" colorScheme="orange" variant="subtle">
                        {idx + 1}. {adv.adviceText}
                      </Tag>
                    </WrapItem>
                  ))}
                </Wrap>
              ) : (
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
                          isDisabled={isSubmitting}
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
                          isDisabled={isSubmitting}
                        />
                      )}
                    </HStack>
                  ))}

                  <Button
                    leftIcon={<AddIcon />}
                    size="sm"
                    colorScheme="teal"
                    alignSelf="flex-start"
                    onClick={() => append({ adviceText: "" })}
                    isDisabled={isSubmitting}
                  >
                    Add Advice
                  </Button>

                  {errors.advice && (
                    <Box color="red.500" fontSize="sm" mt={2}>
                      {errors.advice.message}
                    </Box>
                  )}
                </VStack>
              )}
            </Box>
          </VStack>
        </DrawerBody>

        {!isViewMode && (
          <DrawerFooter borderTopWidth="1px">
            <Button variant="ghost" mr={3} onClick={handleClose} isDisabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              colorScheme="teal"
              isLoading={isSubmitting}
              onClick={handleSubmit(onSubmit)}
            >
              {mode === "edit" ? "Update" : "Save"} Template
            </Button>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
};

export default AdviceTemplateDrawer;