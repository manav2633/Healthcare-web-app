// src/components/Investigation/InvestigationDrawerContent.tsx
import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  DrawerHeader,
  DrawerCloseButton,
  DrawerBody,
  Flex,
  Text,
  Input,
  useToast,
  VStack,
  Tag,
  Wrap,
  WrapItem,
  HStack,
  IconButton,
  TagCloseButton,
} from "@chakra-ui/react";
import { MdDelete } from "react-icons/md";
import AsyncSelect from "react-select/async";
import { fetcher } from "@/services/fetcher";

interface InvestigationOption {
  value: string;
  label: string;
}

interface InvestigationDrawerContentProps {
  mode: "create" | "edit" | "view";
  templateId?: number | null;
  onClose: () => void;
  onSaved: () => void;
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
    console.error("Error loading investigations:", error);
    return [];
  }
};

export const InvestigationDrawerContent: React.FC<InvestigationDrawerContentProps> = ({
  mode,
  templateId,
  onClose,
  onSaved,
}) => {
  const toast = useToast();
  const [templateName, setTemplateName] = useState("");
  const [selectedInvestigations, setSelectedInvestigations] = useState<InvestigationOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  // Fetch existing template on edit/view
  useEffect(() => {
    if ((mode === "edit" || mode === "view") && templateId) {
      setIsFetching(true);
      fetcher({ path: "/templates/get-template-by-id" }, { json: { id: templateId } })
        .then((res) => {
          if (res?.success && res.data) {
            setTemplateName(res.data.name || "");
            const invs = (res.data.investigations || []).map((inv: any) => ({
              value: String(inv.id || inv.investigationId),
              label: inv.name || inv.investigationName,
            }));
            setSelectedInvestigations(invs);
          }
        })
        .catch((err) => {
          toast({
            title: "Error",
            description: "Failed to load template",
            status: "error",
            duration: 3000,
            isClosable: true,
          });
        })
        .finally(() => setIsFetching(false));
    }
  }, [mode, templateId, toast]);

  const handleSave = async () => {
    if (!templateName.trim()) {
      toast({ title: "Error", description: "Template name is required", status: "error" });
      return;
    }
    if (selectedInvestigations.length === 0) {
      toast({ title: "Error", description: "At least one investigation is required", status: "error" });
      return;
    }

    const payload = {
      name: templateName,
      investigations: selectedInvestigations.map((opt) => opt.label), // or send IDs if backend expects them
      type: "INVESTIGATION",
      ...(mode === "edit" && { id: templateId }),
    };

    setIsLoading(true);
    try {
      const path = mode === "edit" ? "/templates/update" : "/templates/create";
      const res = await fetcher({ path }, { json: payload });

      if (res?.success || res?.id) {
        toast({
          title: "Success",
          description: `Template ${mode === "edit" ? "updated" : "created"} successfully`,
          status: "success",
          duration: 2000,
        });
        onSaved();
        onClose();
      } else {
        throw new Error("Save failed");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save template",
        status: "error",
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteInvestigation = (valueToRemove: string) => {
    setSelectedInvestigations(prev => prev.filter(opt => opt.value !== valueToRemove));
  };

  const isViewMode = mode === "view";

  return (
    <Flex direction="column" height="100%">
      <DrawerHeader borderBottomWidth="1px" bg="white">
        <Flex justify="space-between" align="center">
          <Text fontSize="xl" fontWeight="bold">
            {mode === "create" ? "Add Investigation Template" :
              mode === "edit" ? "Edit Investigation Template" :
                "View Investigation Template"}
          </Text>
          <DrawerCloseButton />
        </Flex>
      </DrawerHeader>

      <DrawerBody p={6} overflowY="auto" flex="1" bg="gray.50">
        <VStack spacing={4} align="stretch">
          {/* Template Name */}
          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2}>
              Template Name <span style={{ color: "red" }}>*</span>
            </Text>
            <Input
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Enter template name"
              isDisabled={isViewMode}
            />
          </Box>

          {/* Investigations Selector */}
          {!isViewMode ? (
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={2}>
                Select Investigations <span style={{ color: "red" }}>*</span>
              </Text>
              <AsyncSelect
                isMulti
                placeholder="Type to search investigations..."
                loadOptions={loadInvestigations}
                onChange={(newValue) => setSelectedInvestigations(newValue || [])}
                value={selectedInvestigations}
                cacheOptions
                defaultOptions
                isDisabled={isViewMode}
              />
            </Box>
          ) : null}

          {/* Selected Investigations Preview */}
          {selectedInvestigations.length > 0 && (
            <Box>
              <Text fontSize="sm" fontWeight="semibold" mb={2}>
                Selected Investigations ({selectedInvestigations.length})
              </Text>
              <Wrap spacing={2}>
                {selectedInvestigations.map((opt) => (
                  <WrapItem key={opt.value}>
                    <Tag size="md" colorScheme="teal" variant={isViewMode ? "subtle" : "solid"}>
                      {opt.label}
                      {!isViewMode && (
                        <TagCloseButton
                          onClick={() => handleDeleteInvestigation(opt.value)}
                          ml={1}
                        />
                      )}
                    </Tag>
                  </WrapItem>
                ))}
              </Wrap>
            </Box>
          )}
        </VStack>
      </DrawerBody>

      {/* Footer Actions */}
      {!isViewMode && (
        <Box p={4} borderTopWidth="1px" bg="white">
          <Button
            colorScheme="green"
            width="100%"
            onClick={handleSave}
            isLoading={isLoading || isFetching}
            isDisabled={!templateName.trim() || selectedInvestigations.length === 0}
          >
            {mode === "edit" ? "Update Template" : "Create Template"}
          </Button>
        </Box>
      )}
    </Flex>
  );
};