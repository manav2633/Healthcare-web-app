"use client";

import React, { useState, useCallback } from 'react';
import {
  useDisclosure,
  useToast,
  Box,
  Drawer,
  DrawerOverlay,
  DrawerContent,
  DrawerBody,
} from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import ViewMedicineTemplate from '../Modals/ViewMedicineTemplate';
import MedicineTemplatesTable from './_components/MedicineTemplatesTable';
import MedicationDrawerContent from './_components/MedicationDrawerContent';

export interface MedicationData {
  medicineName: string;
  form?: string;
  strength?: string;
  dosage: string;
  duration: string;
  medication_varient_id: number;
  medication_varient_key: string;
  composition_display?: string;
  form_id: number;
  strength_id: number;
  medicine_id: number;
  when?: string;
  remark?: string;
}

const Medicine = () => {
  const toast = useToast();
  const viewMedicineDisc = useDisclosure();
  const drawerDisc = useDisclosure();

  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [medications, setMedications] = useState<MedicationData[]>([]);

  const tableState = useOmniTable({
    apiPath: "/templates/templates-report",
  });

  React.useEffect(() => {
    tableState.setApiParams({ type: "MEDICATION" });
  }, []);

  const handleView = (id: number) => {
    setSelectedTemplateId(id);
    viewMedicineDisc.onOpen();
  };

  const handleEdit = async (id: number) => {
    setSelectedTemplateId(id);
    setIsEditing(true);

    const res = await fetcher(
      { path: "/templates/get-template-by-id" },
      { json: { id } }
    );

    if (res?.success && res?.data) {
      setTemplateName(res.data.name || "");
      setMedications(res.data.medications || []);
      drawerDisc.onOpen();
    } else {
      toast({
        title: "Error",
        description: "Failed to load template",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleAdd = () => {
    setIsEditing(false);
    setSelectedTemplateId(null);
    setTemplateName("");
    setMedications([]);
    drawerDisc.onOpen();
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("Are you sure you want to delete this template?")) {
      const res = await fetcher({ path: "/templates/delete" }, { json: { id } });
      if (res === "Template deleted") {
        tableState.refetchCurrentPage();
        toast({
          title: "Success",
          description: "Template deleted successfully",
          status: "success",
          duration: 2000,
          isClosable: true,
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to delete template",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    }
  };

  const handleCloseDrawer = useCallback(() => {
    drawerDisc.onClose();
    setTemplateName("");
    setMedications([]);
    setIsEditing(false);
    setSelectedTemplateId(null);
  }, [drawerDisc]);

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      toast({
        title: "Error",
        description: "Please enter a template name",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (medications.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one medication",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      const payload: any = {
        name: templateName,
        medications: medications,
        type: "MEDICATION"
      };

      if (isEditing && selectedTemplateId) {
        payload.id = selectedTemplateId;
      }

      const res = await fetcher(
        { path: isEditing ? "/templates/update" : "/templates/create" },
        { json: payload }
      );

      if (res?.success) {
        toast({
          title: "Success",
          description: `Template ${isEditing ? "updated" : "created"} successfully`,
          status: "success",
          duration: 2000,
          isClosable: true,
        });
        tableState.refetchCurrentPage();
        handleCloseDrawer();
      } else {
        toast({
          title: "Error",
          description: `Failed to ${isEditing ? "update" : "create"} template`,
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (error) {
      console.error("Error saving template:", error);
      toast({
        title: "Error",
        description: "An error occurred while saving the template",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  return (
    <Box className="w-full h-full bg-gray-50 rounded-lg shadow-sm p-4">
      <MedicineTemplatesTable
        tableState={tableState}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onAdd={handleAdd}
      />

      {selectedTemplateId && (
        <ViewMedicineTemplate
          isOpen={viewMedicineDisc.isOpen}
          onClose={viewMedicineDisc.onClose}
          templateId={selectedTemplateId}
          onEdit={() => {
            viewMedicineDisc.onClose();
            handleEdit(selectedTemplateId);
          }}
        />
      )}

      <Drawer
        isOpen={drawerDisc.isOpen}
        placement="right"
        onClose={handleCloseDrawer}
        size="lg"
      >
        <DrawerOverlay bg="transparent" backdropFilter="none" />
        <DrawerContent maxW="600px">
          <DrawerBody p={0}>
            <MedicationDrawerContent
              isEditing={isEditing}
              templateName={templateName}
              setTemplateName={setTemplateName}
              medications={medications}
              setMedications={setMedications}
              onClose={handleCloseDrawer}
              onSave={handleSaveTemplate}
            />
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </Box>
  );
};

export default Medicine;