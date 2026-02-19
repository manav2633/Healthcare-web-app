// src/app/(your-route)/advice/page.tsx
"use client";

import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { fetcher } from "@/services/fetcher";
import {
  Button,
  HStack,
  IconButton,
  Tag,
  Tooltip,
  useDisclosure,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { MdDelete, MdEdit, MdVisibility } from "react-icons/md";
import { toast } from "react-toastify";
import PickAndSaveAdvice from "@/components/Modals/PickAndSaveAdvice"; // Keep this as modal
import AdviceTemplateDrawer from "../Modals/AddAdviceTemplate";

const cols = createColumnHelper<any>();

const Advice = () => {
  const drawerDisc = useDisclosure();
  const pickAndSaveDisc = useDisclosure();
  const [drawerMode, setDrawerMode] = useState<"create" | "edit" | "view">("create");
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  const tableState = useOmniTable({
    apiPath: "/templates/templates-report",
  });

  useEffect(() => {
    tableState.setApiParams({ type: "ADVICE" });
  }, []);

  const columns = [
    cols.accessor("name", {
      header: "Template Name",
      size: 180,
    }),
    cols.accessor("id", {
      header: "Code",
      size: 120,
    }),
    cols.display({
      header: "Advice",
      size: 300,
      cell: ({ row }) => {
        const adviceList = row.original.advice || [];
        if (adviceList.length === 0) {
          return <Tag size="sm" colorScheme="gray">No advice</Tag>;
        }
        return (
          <Wrap spacing={1}>
            {adviceList.map((adv: any, index: number) => (
              <WrapItem key={index}>
                <Tag size="sm" colorScheme="orange" variant="subtle">
                  {index + 1}. {adv.adviceText}
                </Tag>
              </WrapItem>
            ))}
          </Wrap>
        );
      },
    }),
    cols.display({
      header: "Actions",
      size: 120,
      cell: ({ row }) => (
        <HStack spacing={2}>
          <Tooltip label="View Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="green"
              variant="outline"
              icon={<MdVisibility />}
              aria-label="View"
              onClick={() => handleView(row.original.id)}
            />
          </Tooltip>
          <Tooltip label="Edit Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="blue"
              variant="outline"
              icon={<MdEdit />}
              aria-label="Edit"
              onClick={() => handleEdit(row.original.id)}
            />
          </Tooltip>
          <Tooltip label="Delete Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="red"
              variant="outline"
              icon={<MdDelete />}
              aria-label="Delete"
              onClick={() => handleDelete(row.original.id)}
            />
          </Tooltip>
        </HStack>
      ),
    }),
  ];

  const handleView = (id: number) => {
    setSelectedTemplateId(id);
    setDrawerMode("view");
    drawerDisc.onOpen();
  };

  const handleEdit = (id: number) => {
    setSelectedTemplateId(id);
    setDrawerMode("edit");
    drawerDisc.onOpen();
  };

  const handleAdd = () => {
    setSelectedTemplateId(null);
    setDrawerMode("create");
    drawerDisc.onOpen();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this template?")) return;
    try {
      const res = await fetcher({ path: "/templates/delete" }, { json: { id } });
      if (res === "Template deleted") {
        tableState.refetchCurrentPage();
        toast.success("Template deleted successfully");
      }
    } catch (error) {
      console.error("Error deleting template:", error);
      toast.error("Error deleting template");
    }
  };

  const handleSaved = () => {
    tableState.refetchCurrentPage();
  };

  return (
    <div className="w-full h-full bg-gray-50 rounded-lg shadow-sm p-4">
      <OmniTable
        title="Advice Templates"
        columns={columns}
        state={tableState}
        canSearch
      >
        <HStack spacing={2}>
          <Button colorScheme="teal" variant="outline" onClick={handleAdd}>
            Add
          </Button>
          <Button
            colorScheme="teal"
            variant="solid"
            onClick={pickAndSaveDisc.onOpen}
          >
            Pick & Save
          </Button>
        </HStack>
      </OmniTable>

      {/* Unified Drawer for Add/Edit/View */}
      <AdviceTemplateDrawer
        isOpen={drawerDisc.isOpen}
        onClose={drawerDisc.onClose}
        onSaved={handleSaved}
        mode={drawerMode}
        templateId={selectedTemplateId}
      />

      {/* Keep Pick & Save as Modal (different flow) */}
      {pickAndSaveDisc.isOpen && (
        <PickAndSaveAdvice
          isOpen={pickAndSaveDisc.isOpen}
          onClose={pickAndSaveDisc.onClose}
          onSave={handleSaved}
        />
      )}
    </div>
  );
};

export default Advice;