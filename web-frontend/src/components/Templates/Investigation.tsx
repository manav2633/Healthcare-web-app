// src/app/(routes)/investigation/page.tsx (or wherever your route is)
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
  Drawer,
  DrawerOverlay,
  DrawerContent,
  useToast,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { MdDelete, MdEdit, MdVisibility } from "react-icons/md";
import { toast } from "react-toastify";
import { InvestigationDrawerContent } from "../Modals/AddInvestigationTemplate";

const cols = createColumnHelper<any>();

const Investigation = () => {
  const drawerDisc = useDisclosure();
  const toastHook = useToast();
  const [drawerMode, setDrawerMode] = useState<"create" | "edit" | "view">("create");
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  const tableState = useOmniTable({
    apiPath: "/templates/templates-report",
  });

  useEffect(() => {
    tableState.setApiParams({ type: "INVESTIGATION" });
  }, []);

  const columns = [
    cols.accessor("name", {
      header: "Template Name",
      size: 180,
    }),
    cols.accessor("investigations", {
      header: "Investigations",
      size: 300,
      cell: ({ row }) => {
        const investigations = row.original.investigations || [];
        if (investigations.length === 0) {
          return <Tag size="sm" colorScheme="gray">No investigations</Tag>;
        }
        return (
          <Wrap spacing={1}>
            {investigations.map((inv: any, index: number) => (
              <WrapItem key={index}>
                <Tag size="sm" colorScheme="teal" variant="subtle">
                  {inv.investigationName}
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

  const handleDrawerClose = () => {
    drawerDisc.onClose();
    setSelectedTemplateId(null);
  };

  const handleSaved = () => {
    tableState.refetchCurrentPage();
  };

  return (
    <>
      <div className="w-full h-full bg-gray-50 rounded-lg shadow-sm p-4">
        <OmniTable
          title="Investigation Templates"
          columns={columns}
          state={tableState}
          canSearch
        >
          <Button colorScheme="teal" variant="outline" onClick={handleAdd}>
            Add
          </Button>
        </OmniTable>
      </div>

      <Drawer
        isOpen={drawerDisc.isOpen}
        placement="right"
        onClose={handleDrawerClose}
        size="lg"
      >
        <DrawerOverlay />
        <DrawerContent maxW="600px">
          <InvestigationDrawerContent
            mode={drawerMode}
            templateId={selectedTemplateId}
            onClose={handleDrawerClose}
            onSaved={handleSaved}
          />
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default Investigation;