import AddSuperTemplate from "@/components/Modals/AddSuperTemplate";
import ViewSuperTemplate from "@/components/Modals/ViewSuperTemplate";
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
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  Text,
  Wrap,
  WrapItem,
  VStack,
  Box,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useEffect, useRef, useState } from "react";
import { MdDelete, MdEdit, MdVisibility } from "react-icons/md";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

const SuperTemplatesPage = () => {
  const addSuperTemplateDisc = useDisclosure();
  const viewSuperTemplateDisc = useDisclosure();
  const deleteAlertDisc = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);

  const [editData, setEditData] = useState<any>(null);
  const [viewData, setViewData] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const tableState = useOmniTable({
    apiPath: "/super-templates/super-templates-report",
  });

  const columns = [
    cols.accessor("name", {
      header: "Super Template Name",
      size: 200,
    }),

    cols.display({
      header: "Investigations",
      size: 200,
      cell: ({ row }) => {
        const investigations = row.original.investigations || [];

        if (investigations.length === 0) {
          return (
            <Tag size="sm" colorScheme="gray">
              0
            </Tag>
          );
        }

        const totalCount = investigations.reduce((acc: number, inv: any) => {
          return acc + (inv.investigations?.length || 0);
        }, 0);

        return (
          <Tooltip
            label={
              <VStack align="start" spacing={1}>
                {investigations.map((inv: any, idx: number) => (
                  <Box key={idx}>
                    <Text fontWeight="bold">{inv.name}</Text>
                    {inv.investigations?.map((item: any, i: number) => (
                      <Text key={i} ml={2} fontSize="sm">
                        • {item.investigationName}
                      </Text>
                    ))}
                  </Box>
                ))}
              </VStack>
            }
            placement="top"
            hasArrow
          >
            <Tag size="sm" colorScheme="teal" cursor="pointer">
              {totalCount} items
            </Tag>
          </Tooltip>
        );
      },
    }),
    cols.display({
      header: "Medications",
      size: 200,
      cell: ({ row }) => {
        const medications = row.original.medications || [];

        if (medications.length === 0) {
          return (
            <Tag size="sm" colorScheme="gray">
              0
            </Tag>
          );
        }

        const totalCount = medications.reduce((acc: number, med: any) => {
          return acc + (med.medications?.length || 0);
        }, 0);

        return (
          <Tooltip
            label={
              <VStack align="start" spacing={1}>
                {medications.map((med: any, idx: number) => (
                  <Box key={idx}>
                    <Text fontWeight="bold">{med.name}</Text>
                    {med.medications?.map((item: any, i: number) => (
                      <Text key={i} ml={2} fontSize="sm">
                        • {item.medicineName} ({item.dosage})
                      </Text>
                    ))}
                  </Box>
                ))}
              </VStack>
            }
            placement="top"
            hasArrow
          >
            <Tag size="sm" colorScheme="purple" cursor="pointer">
              {totalCount} items
            </Tag>
          </Tooltip>
        );
      },
    }),
    cols.display({
      header: "Advice",
      size: 200,
      cell: ({ row }) => {
        const advice = row.original.advice || [];

        if (advice.length === 0) {
          return (
            <Tag size="sm" colorScheme="gray">
              0
            </Tag>
          );
        }

        const totalCount = advice.reduce((acc: number, adv: any) => {
          return acc + (adv.advice?.length || 0);
        }, 0);

        return (
          <Tooltip
            label={
              <VStack align="start" spacing={1}>
                {advice.map((adv: any, idx: number) => (
                  <Box key={idx}>
                    <Text fontWeight="bold">{adv.name}</Text>
                    {adv.advice?.map((item: any, i: number) => (
                      <Text key={i} ml={2} fontSize="sm">
                        {i + 1}. {item.adviceText}
                      </Text>
                    ))}
                  </Box>
                ))}
              </VStack>
            }
            placement="top"
            hasArrow
          >
            <Tag size="sm" colorScheme="orange" cursor="pointer">
              {totalCount} items
            </Tag>
          </Tooltip>
        );
      },
    }),
    cols.display({
      header: "Actions",
      size: 150,
      cell: (props) => (
        <HStack spacing={2}>
          <Tooltip label="View Super Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="purple"
              variant="outline"
              icon={<MdVisibility size="20px" />}
              aria-label="View super template"
              onClick={() => handleView(props.row.original)}
            />
          </Tooltip>
          <Tooltip label="Edit Super Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="blue"
              variant="outline"
              icon={<MdEdit size="20px" />}
              aria-label="Edit super template"
              onClick={() => handleEdit(props.row.original)}
            />
          </Tooltip>
          <Tooltip label="Delete Super Template" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="red"
              variant="outline"
              icon={<MdDelete size="20px" />}
              aria-label="Delete super template"
              onClick={() => handleDeleteClick(props.row.original)}
            />
          </Tooltip>
        </HStack>
      ),
    }),
  ];

  const handleView = async (row: any) => {
    try {
      const res: any = await fetcher(
        { path: "/super-templates/view" },
        { json: { id: row.id } }
      );
      if (res) {
        setViewData(res);
        viewSuperTemplateDisc.onOpen();
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch super template details");
    }
  };

  const handleEdit = async (row: any) => {
    try {
      const res: any = await fetcher(
        { path: "/super-templates/view" },
        { json: { id: row.id } }
      );
      if (res) {
        setEditData({
          id: res.id,
          name: res.name,
          description: res.description,
          templateIds: res.templateIds || [],
        });
        addSuperTemplateDisc.onOpen();
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch super template details");
    }
  };

  const handleDeleteClick = (row: any) => {
    setDeleteId(row.id);
    deleteAlertDisc.onOpen();
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      setIsDeleting(true);
      const res: any = await fetcher(
        { path: "/super-templates/delete" },
        { json: { id: deleteId } }
      );

      toast.success("Super Template deleted successfully!");
      tableState.refetchCurrentPage();
      deleteAlertDisc.onClose();
      setDeleteId(null);
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete super template");
    } finally {
      setIsDeleting(false);
    }
  };

  const onSave = (data: any) => {
    tableState.refetchCurrentPage();
    addSuperTemplateDisc.onClose();
    setEditData(null);
  };

  const handleAddNew = () => {
    setEditData(null);
    addSuperTemplateDisc.onOpen();
  };

  const handleModalClose = () => {
    setEditData(null);
    addSuperTemplateDisc.onClose();
  };

  return (
    <div className="w-full h-full">
      <OmniTable
        title="Super Templates"
        columns={columns}
        state={tableState}
        canSearch
      >
        <Button
          colorScheme="teal"
          variant="outline"
          onClick={handleAddNew}
        >
          Add
        </Button>
      </OmniTable>

      <AddSuperTemplate
        isOpen={addSuperTemplateDisc.isOpen}
        onClose={handleModalClose}
        onSave={onSave}
        editData={editData}
      />

      <ViewSuperTemplate
        isOpen={viewSuperTemplateDisc.isOpen}
        onClose={viewSuperTemplateDisc.onClose}
        data={viewData}
      />

      <AlertDialog
        isOpen={deleteAlertDisc.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={deleteAlertDisc.onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Delete Super Template
            </AlertDialogHeader>

            <AlertDialogBody>
              <Text>Are you sure you want to delete this super template?</Text>
              <Text mt={2} color="gray.600" fontSize="sm">
                This action cannot be undone.
              </Text>
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={deleteAlertDisc.onClose}>
                Cancel
              </Button>
              <Button
                colorScheme="red"
                onClick={handleDelete}
                ml={3}
                isLoading={isDeleting}
              >
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </div>
  );
};

export default SuperTemplatesPage;