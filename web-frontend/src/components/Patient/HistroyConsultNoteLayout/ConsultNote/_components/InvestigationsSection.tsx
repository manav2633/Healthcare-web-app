import React, { useState } from "react";
import {
  Box,
  Card,
  CardBody,
  Flex,
  Text,
  Button,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Wrap,
  WrapItem,
  Tag,
  TagCloseButton,
  useToast,
} from "@chakra-ui/react";
import AsyncCreatableSelect from "react-select/async-creatable";

interface Template {
  id: number;
  name: string;
}

interface Investigation {
  investigationName: string;
  templateId?: number;
}

interface InvestigationsSectionProps {
  investigations: Investigation[];
  templates: Template[];
  newInvestigation: any;
  onTemplateSelect: (templateId: number) => void;
  onTemplateDeselect: (templateId: number) => void;
  isTemplateApplied: (templateId: number) => boolean;
  onInvestigationChange: (investigation: any) => void;
  onRemoveInvestigation: (index: number) => void;
  loadInvestigations: (inputText: string) => Promise<any[]>;
  isWideLayout?: boolean;
  // This prop will be the function in ConsultationNote that calls /templates/create
  onCreateInvestigation: (name: string) => Promise<any>;
}

export const InvestigationsSection: React.FC<InvestigationsSectionProps> = ({
  investigations,
  templates,
  newInvestigation,
  onTemplateSelect,
  onTemplateDeselect,
  isTemplateApplied,
  onInvestigationChange,
  onRemoveInvestigation,
  loadInvestigations,
  onCreateInvestigation,
  isWideLayout = false,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const toast = useToast();

  const handleCreate = async (inputValue: string) => {
    // Prevent duplicates before calling API
    const exists = investigations.some(
      (inv) => inv.investigationName.toLowerCase() === inputValue.toLowerCase()
    );
    if (exists) {
      toast({ title: "Investigation already added", status: "info", duration: 2000 });
      return;
    }

    setIsCreating(true);
    try {
      const createdData = await onCreateInvestigation(inputValue);
      if (createdData) {
        // Automatically select the newly created item
        onInvestigationChange({
          value: createdData.id,
          label: createdData.name,
          investigationName: createdData.name,
        });
      }
    } catch (error) {
      console.error("Async Create Error:", error);
      toast({ title: "Failed to create investigation", status: "error" });
    } finally {
      setIsCreating(false);
    }
  };

  const selectStyles = {
    control: (base: any) => ({
      ...base,
      minHeight: "32px",
      fontSize: "14px",
    }),
    menu: (base: any) => ({
      ...base,
      zIndex: 9999,
    }),
  };

  const renderContent = () => (
    <>
      <Flex justify="space-between" align="center" mb={3}>
        <Text fontWeight="bold" color={isWideLayout ? "gray.700" : "blue.600"} fontSize="sm">
          Investigations
        </Text>
        <Menu>
          <MenuButton as={Button} size="xs" colorScheme="blue" variant="outline">
            Add Template
          </MenuButton>
          <MenuList maxH="200px" overflowY="auto">
            {templates.map((template) => {
              const isApplied = isTemplateApplied(template.id);
              return (
                <MenuItem
                  key={template.id}
                  onClick={() => isApplied ? onTemplateDeselect(template.id) : onTemplateSelect(template.id)}
                  bg={isApplied ? "blue.50" : undefined}
                  fontWeight={isApplied ? "bold" : "normal"}
                  icon={isApplied ? (
                    <Box as="span" display="inline-flex" alignItems="center" justifyContent="center" w="14px" h="14px" borderRadius="sm" bg="blue.500" color="white">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                    </Box>
                  ) : undefined}
                >
                  {template.name}
                </MenuItem>
              );
            })}
          </MenuList>
        </Menu>
      </Flex>

      <Box overflowY="auto" maxH="150px" mb={3}>
        <Wrap spacing={2}>
          {investigations.map((investigation, index) => (
            <WrapItem key={index}>
              <Tag size="sm" colorScheme={investigation.templateId ? "purple" : "blue"} variant="subtle">
                {investigation.investigationName}
                <TagCloseButton onClick={() => onRemoveInvestigation(index)} />
              </Tag>
            </WrapItem>
          ))}
        </Wrap>
      </Box>

      <Box>
        <AsyncCreatableSelect
          placeholder="Search or type to create..."
          isLoading={isCreating}
          loadOptions={loadInvestigations}
          onChange={onInvestigationChange}
          onCreateOption={handleCreate}
          value={newInvestigation}
          isClearable
          cacheOptions
          defaultOptions
          styles={selectStyles}
          // Customize the "Create..." label
          formatCreateLabel={(inputValue) => (
            <Box color="teal.500" fontWeight="semibold">
               Add new investigation: "{inputValue}"
            </Box>
          )}
        />
      </Box>
    </>
  );

  return (
    <Box padding={isWideLayout ? 0 : '8px'} borderWidth={isWideLayout ? 0 : 1} borderRadius="md" bg={isWideLayout ? "transparent" : "gray.50"}>
      {isWideLayout ? (
        <Card boxShadow="sm">
          <CardBody>{renderContent()}</CardBody>
        </Card>
      ) : renderContent()}
    </Box>
  );
};