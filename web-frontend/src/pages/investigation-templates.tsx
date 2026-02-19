// src/pages/InvestigationTemplates.tsx (or wherever this lives)
import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  IconButton,
  HStack,
  Drawer,
  DrawerOverlay,
  DrawerContent,
} from "@chakra-ui/react";
import { MdEdit, MdDelete, MdVisibility, MdAdd } from "react-icons/md";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import { InvestigationDrawerContent } from "@/components/Modals/AddInvestigationTemplate";

const InvestigationTemplates = () => {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [drawerMode, setDrawerMode] = useState<"create" | "edit" | "view" | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Fetch templates on mount
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const res = await fetcher(
        { path: "/templates/templates-report" },
        {
          json: {
            custom: { type: "INVESTIGATION" },
            pageable: { page: 0, size: 100 },
          },
        }
      );
      if (res?.success) {
        setTemplates(res.data.content || []);
      }
    } catch (error) {
      console.error("Error fetching templates:", error);
      toast.error("Failed to load investigation templates");
    }
  };

  const handleOpenDrawer = (mode: "create" | "edit" | "view", id?: number) => {
    setDrawerMode(mode);
    setSelectedTemplateId(id || null);
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setDrawerMode(null);
    setSelectedTemplateId(null);
  };

  const handleSave = () => {
    fetchTemplates(); // Refresh list
    handleCloseDrawer();
  };

  const handleDelete = async (templateId: number) => {
    if (!window.confirm("Are you sure you want to delete this template?")) return;

    try {
      await fetcher({ path: "/templates/delete" }, { json: { id: templateId } });
      toast.success("Template deleted successfully");
      fetchTemplates();
    } catch (error) {
      console.error("Error deleting template:", error);
      toast.error("Failed to delete template");
    }
  };

  return (
    <Box p={4}>
      <Button
        leftIcon={<MdAdd />}
        colorScheme="teal"
        mb={4}
        onClick={() => handleOpenDrawer("create")}
      >
        Add New Template
      </Button>

      <Table variant="simple" bg="white" borderRadius="md" boxShadow="sm">
        <Thead>
          <Tr>
            <Th>Template Name</Th>
            <Th>Actions</Th>
          </Tr>
        </Thead>
        <Tbody>
          {templates.length === 0 ? (
            <Tr>
              <Td colSpan={2} textAlign="center" py={6}>
                No investigation templates found.
              </Td>
            </Tr>
          ) : (
            templates.map((template) => (
              <Tr key={template.id}>
                <Td fontWeight="medium">{template.name}</Td>
                <Td>
                  <HStack spacing={2}>
                    <IconButton
                      aria-label="View"
                      icon={<MdVisibility />}
                      size="sm"
                      variant="outline"
                      onClick={() => handleOpenDrawer("view", template.id)}
                    />
                    <IconButton
                      aria-label="Edit"
                      icon={<MdEdit />}
                      size="sm"
                      colorScheme="blue"
                      onClick={() => handleOpenDrawer("edit", template.id)}
                    />
                    <IconButton
                      aria-label="Delete"
                      icon={<MdDelete />}
                      size="sm"
                      colorScheme="red"
                      onClick={() => handleDelete(template.id)}
                    />
                  </HStack>
                </Td>
              </Tr>
            ))
          )}
        </Tbody>
      </Table>

      {/* Unified Drawer */}
      <Drawer isOpen={isDrawerOpen} placement="right" onClose={handleCloseDrawer} size="md">
        <DrawerOverlay />
        <DrawerContent>
          {drawerMode && (
            <InvestigationDrawerContent
              mode={drawerMode}
              templateId={selectedTemplateId}
              onClose={handleCloseDrawer}
              onSaved={handleSave}
            />
          )}
        </DrawerContent>
      </Drawer>
    </Box>
  );
};

export default InvestigationTemplates;