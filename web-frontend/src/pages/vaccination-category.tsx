import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { fetcher } from "@/services/fetcher";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Button,
  FormControl,
  FormLabel,
  Grid,
  GridItem,
  HStack,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Switch,
  useDisclosure,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useRef, useState } from "react";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

const VaccinationCategoryPage = () => {
  const formDisc = useDisclosure();
  const deleteDisc = useDisclosure();
  const cancelRef = useRef<any>();

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    categorycode: "",
    categoryname: "",
    minagemonths: "",
    maxagemonths: "",
    sortorder: "",
    isactive: true,
  });

  const tableState = useOmniTable({
    apiPath: "/vaccination/category/list",
    initialSort: { column: "sortorder", direction: 0 },
  });

  const columns = [
    cols.accessor("categorycode", {
      header: "Code",
      size: 120,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="font-semibold text-gray-800">
          {row.original.categorycode}
        </span>
      ),
    }),
    cols.accessor("categoryname", {
      header: "Category Name",
      size: 200,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="font-semibold text-gray-800">
          {row.original.categoryname}
        </span>
      ),
    }),
    cols.accessor("minagemonths", {
      header: "Min Age (Months)",
      size: 130,
      enableSorting: true,
      cell: ({ row }: any) => <span>{row.original.minagemonths}</span>,
    }),
    cols.accessor("maxagemonths", {
      header: "Max Age (Months)",
      size: 130,
      enableSorting: true,
      cell: ({ row }: any) => <span>{row.original.maxagemonths}</span>,
    }),
    cols.accessor("sortorder", {
      header: "Sort Order",
      size: 100,
      enableSorting: true,
      cell: ({ row }: any) => <span>{row.original.sortorder}</span>,
    }),
    cols.accessor("isactive", {
      header: "Status",
      size: 100,
      enableSorting: false,
      cell: ({ row }: any) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-semibold ${row.original.isactive
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
            }`}
        >
          {row.original.isactive ? "Active" : "Inactive"}
        </span>
      ),
    }),
    cols.display({
      header: "Action",
      size: 120,
      enableSorting: false,
      cell: ({ row }: any) => (
        <HStack spacing={2}>
          <Button
            size="sm"
            colorScheme="blue"
            variant="outline"
            leftIcon={<FiEdit2 />}
            onClick={() => handleEdit(row.original)}
          >
            Edit
          </Button>
          <Button
            size="sm"
            colorScheme="red"
            variant="outline"
            leftIcon={<FiTrash2 />}
            onClick={() => handleDeleteClick(row.original)}
          >
            Delete
          </Button>
        </HStack>
      ),
    }),
  ];

  const resetForm = () => {
    setFormData({
      categorycode: "",
      categoryname: "",
      minagemonths: "",
      maxagemonths: "",
      sortorder: "",
      isactive: true,
    });
    setSelectedItem(null);
  };

  const handleCreate = () => {
    resetForm();
    formDisc.onOpen();
  };

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    setFormData({
      categorycode: item.categorycode || "",
      categoryname: item.categoryname || "",
      minagemonths: item.minagemonths?.toString() || "",
      maxagemonths: item.maxagemonths?.toString() || "",
      sortorder: item.sortorder?.toString() || "",
      isactive: item.isactive !== false,
    });
    formDisc.onOpen();
  };

  const handleDeleteClick = (item: any) => {
    setSelectedItem(item);
    deleteDisc.onOpen();
  };

  const handleSubmit = async () => {
    if (
      !formData.categorycode ||
      !formData.categoryname ||
      !formData.minagemonths ||
      !formData.maxagemonths ||
      !formData.sortorder
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      // FIXED: Ensure camelCase keys
      const payload: any = {
        categoryCode: formData.categorycode,  // camelCase!
        categoryName: formData.categoryname,  // camelCase!
        minAgeMonths: parseInt(formData.minagemonths),  // camelCase!
        maxAgeMonths: parseInt(formData.maxagemonths),  // camelCase!
        sortOrder: parseInt(formData.sortorder),  // camelCase!
        isActive: formData.isactive,  // camelCase!
      };

      if (selectedItem) {
        payload.id = selectedItem.id;
      }

      const endpoint = selectedItem
        ? "/vaccination/category/update"
        : "/vaccination/category/create";

      const response = await fetcher(
        { path: endpoint },
        {
          json: payload,
          // Add this to prevent automatic key transformation
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      if (response?.success) {
        toast.success(
          `Category ${selectedItem ? "updated" : "created"} successfully`
        );
        tableState.refetchCurrentPage();
        formDisc.onClose();
        resetForm();
      } else {
        toast.error(response?.message || "Operation failed");
      }
    } catch (error: any) {
      console.error(error);
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleDelete = async () => {
    if (!selectedItem) return;

    try {
      const response = await fetcher(
        { path: "/vaccination/category/delete" },
        { json: { id: selectedItem.id } }
      );

      if (response?.success) {
        toast.success("Category deleted successfully");
        tableState.refetchCurrentPage();
        deleteDisc.onClose();
        setSelectedItem(null);
      } else {
        toast.error(response?.message || "Delete failed");
      }
    } catch (error) {
      console.error(error);
      toast.error("An error occurred");
    }
  };

  return (
    <div className="w-100 h-100">
      <OmniTable title="Vaccination Categories" columns={columns} state={tableState} canSearch>
        <Button colorScheme="teal" variant="solid" onClick={handleCreate} size="md">
          Add Category
        </Button>
      </OmniTable>

      {/* Create/Update Modal */}
      <Modal isOpen={formDisc.isOpen} onClose={formDisc.onClose} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{selectedItem ? "Update" : "Create"} Category</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={4}>
            <Grid templateColumns="repeat(2, 1fr)" gap={3}>
              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Category Code</FormLabel>
                  <Input
                    size="sm"
                    value={formData.categorycode}
                    onChange={(e) =>
                      setFormData({ ...formData, categorycode: e.target.value })
                    }
                    placeholder="e.g., BIRTH"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Category Name</FormLabel>
                  <Input
                    size="sm"
                    value={formData.categoryname}
                    onChange={(e) =>
                      setFormData({ ...formData, categoryname: e.target.value })
                    }
                    placeholder="e.g., Birth"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Min Age (Months)</FormLabel>
                  <Input
                    size="sm"
                    type="number"
                    value={formData.minagemonths}
                    onChange={(e) =>
                      setFormData({ ...formData, minagemonths: e.target.value })
                    }
                    placeholder="0"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Max Age (Months)</FormLabel>
                  <Input
                    size="sm"
                    type="number"
                    value={formData.maxagemonths}
                    onChange={(e) =>
                      setFormData({ ...formData, maxagemonths: e.target.value })
                    }
                    placeholder="0"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Sort Order</FormLabel>
                  <Input
                    size="sm"
                    type="number"
                    value={formData.sortorder}
                    onChange={(e) =>
                      setFormData({ ...formData, sortorder: e.target.value })
                    }
                    placeholder="1"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl display="flex" alignItems="center" mt={6}>
                  <FormLabel fontSize="sm" mb={0}>
                    Active
                  </FormLabel>
                  <Switch
                    isChecked={formData.isactive}
                    onChange={(e) =>
                      setFormData({ ...formData, isactive: e.target.checked })
                    }
                    colorScheme="teal"
                  />
                </FormControl>
              </GridItem>
            </Grid>
          </ModalBody>
          <ModalFooter>
            <HStack spacing={2}>
              <Button size="sm" variant="ghost" onClick={formDisc.onClose}>
                Cancel
              </Button>
              <Button
                size="sm"
                colorScheme="teal"
                onClick={handleSubmit}
                isLoading={isSubmitting}
              >
                {selectedItem ? "Update" : "Create"}
              </Button>
            </HStack>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation */}
      <AlertDialog
        isOpen={deleteDisc.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={deleteDisc.onClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Delete Category
            </AlertDialogHeader>
            <AlertDialogBody>
              Are you sure you want to delete this category?
              <br />
              <br />
              <strong>Code:</strong> {selectedItem?.categorycode}
              <br />
              <strong>Name:</strong> {selectedItem?.categoryname}
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={deleteDisc.onClose}>
                Cancel
              </Button>
              <Button colorScheme="red" onClick={handleDelete} ml={3}>
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </div>
  );
};

export default VaccinationCategoryPage;