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
  Select,
  Switch,
  Textarea,
  useDisclosure,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useEffect, useRef, useState } from "react";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

const VaccinationMasterPage = () => {
  const formDisc = useDisclosure();
  const deleteDisc = useDisclosure();
  const cancelRef = useRef<any>();

  const [categories, setCategories] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    categoryId: "",
    vaccineName: "",
    gender: "ALL",
    defaultTotalDoses: "",
    doseGapDays: "",
    scheduleYear: "",
    isMandatory: true,
    isActive: true,
    notes: "",
  });

  const tableState = useOmniTable({
    apiPath: "/vaccination/master/list",
    initialSort: { column: "vaccinename", direction: 0 },
  });

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetcher(
        { path: "/vaccination/category/list" },
        {
          json: {
            search: "",
            custom: { isActive: true },
            pageable: { pageNumber: 0, pageSize: 100 },
          },
        }
      );
      
      // Handle both direct array and paginated response
      if (Array.isArray(response)) {
        setCategories(response);
      } else if (response?.content) {
        setCategories(response.content);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const columns = [
    cols.accessor("vaccinename", {
      header: "Vaccine Name",
      size: 250,
      enableSorting: true,
      cell: ({ row }: any) => (
        <div className="flex flex-col">
          <span className="font-semibold text-gray-800">
            {row.original.vaccinename}
          </span>
          <span className="text-xs text-gray-500">{row.original.categoryname}</span>
        </div>
      ),
    }),
    cols.accessor("gender", {
      header: "Gender",
      size: 100,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
          {row.original.gender}
        </span>
      ),
    }),
    cols.accessor("defaulttotaldoses", {
      header: "Total Doses",
      size: 100,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="font-semibold">{row.original.defaulttotaldoses}</span>
      ),
    }),
    cols.accessor("dosegapdays", {
      header: "Dose Gap (Days)",
      size: 120,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span>{row.original.dosegapdays || "-"}</span>
      ),
    }),
    cols.accessor("ismandatory", {
      header: "Mandatory",
      size: 100,
      enableSorting: false,
      cell: ({ row }: any) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-semibold ${
            row.original.ismandatory
              ? "bg-purple-100 text-purple-800"
              : "bg-gray-100 text-gray-800"
          }`}
        >
          {row.original.ismandatory ? "Yes" : "No"}
        </span>
      ),
    }),
    cols.accessor("isactive", {
      header: "Status",
      size: 100,
      enableSorting: false,
      cell: ({ row }: any) => (
        <span
          className={`px-2 py-1 rounded-full text-xs font-semibold ${
            row.original.isactive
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
      categoryId: "",
      vaccineName: "",
      gender: "ALL",
      defaultTotalDoses: "",
      doseGapDays: "",
      scheduleYear: "",
      isMandatory: true,
      isActive: true,
      notes: "",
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
      categoryId: item.categoryid?.toString() || "",
      vaccineName: item.vaccinename || "",
      gender: item.gender || "ALL",
      defaultTotalDoses: item.defaulttotaldoses?.toString() || "",
      doseGapDays: item.dosegapdays?.toString() || "",
      scheduleYear: item.scheduleyear?.toString() || "",
      isMandatory: item.ismandatory !== false,
      isActive: item.isactive !== false,
      notes: item.notes || "",
    });
    formDisc.onOpen();
  };

  const handleDeleteClick = (item: any) => {
    setSelectedItem(item);
    deleteDisc.onOpen();
  };

  const handleSubmit = async () => {
    if (
      !formData.categoryId ||
      !formData.vaccineName ||
      !formData.defaultTotalDoses
    ) {
      toast.error("Please fill all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        categoryId: parseInt(formData.categoryId),
        vaccineName: formData.vaccineName,
        gender: formData.gender,
        defaultTotalDoses: parseInt(formData.defaultTotalDoses),
        doseGapDays: formData.doseGapDays ? parseInt(formData.doseGapDays) : null,
        scheduleYear: formData.scheduleYear ? parseInt(formData.scheduleYear) : null,
        isMandatory: formData.isMandatory,
        isActive: formData.isActive,
        notes: formData.notes || null,
      };

      if (selectedItem) {
        payload.id = selectedItem.id;
      }

      const endpoint = selectedItem
        ? "/vaccination/master/update"
        : "/vaccination/master/create";

      const response = await fetcher({ path: endpoint }, { json: payload });

      if (response?.success) {
        toast.success(
          `Vaccination ${selectedItem ? "updated" : "created"} successfully`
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
        { path: "/vaccination/master/delete" },
        { json: { id: selectedItem.id } }
      );

      if (response?.success) {
        toast.success("Vaccination deleted successfully");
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
      <OmniTable title="Vaccination Master" columns={columns} state={tableState} canSearch>
        <Button colorScheme="teal" variant="solid" onClick={handleCreate} size="md">
          Add Vaccination
        </Button>
      </OmniTable>

      {/* Create/Update Modal */}
      <Modal isOpen={formDisc.isOpen} onClose={formDisc.onClose} size="xl" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{selectedItem ? "Update" : "Create"} Vaccination</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={4}>
            <Grid templateColumns="repeat(2, 1fr)" gap={3}>
              <GridItem colSpan={2}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Category</FormLabel>
                  <Select
                    size="sm"
                    value={formData.categoryId}
                    onChange={(e) =>
                      setFormData({ ...formData, categoryId: e.target.value })
                    }
                    placeholder="Select category"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.categoryname || cat.categoryName} ({cat.minagemonths || cat.minAgeMonths}-{cat.maxagemonths || cat.maxAgeMonths} months)
                      </option>
                    ))}
                  </Select>
                </FormControl>
              </GridItem>

              <GridItem colSpan={2}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Vaccine Name</FormLabel>
                  <Input
                    size="sm"
                    value={formData.vaccineName}
                    onChange={(e) =>
                      setFormData({ ...formData, vaccineName: e.target.value })
                    }
                    placeholder="e.g., BCG"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Gender</FormLabel>
                  <Select
                    size="sm"
                    value={formData.gender}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value })
                    }
                  >
                    <option value="ALL">All</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </Select>
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Total Doses</FormLabel>
                  <Input
                    size="sm"
                    type="number"
                    value={formData.defaultTotalDoses}
                    onChange={(e) =>
                      setFormData({ ...formData, defaultTotalDoses: e.target.value })
                    }
                    placeholder="1"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl>
                  <FormLabel fontSize="sm">Dose Gap (Days)</FormLabel>
                  <Input
                    size="sm"
                    type="number"
                    value={formData.doseGapDays}
                    onChange={(e) =>
                      setFormData({ ...formData, doseGapDays: e.target.value })
                    }
                    placeholder="Optional"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl>
                  <FormLabel fontSize="sm">Schedule Year</FormLabel>
                  <Input
                    size="sm"
                    type="number"
                    value={formData.scheduleYear}
                    onChange={(e) =>
                      setFormData({ ...formData, scheduleYear: e.target.value })
                    }
                    placeholder="2025"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl display="flex" alignItems="center" mt={6}>
                  <FormLabel fontSize="sm" mb={0} mr={3}>
                    Mandatory
                  </FormLabel>
                  <Switch
                    isChecked={formData.isMandatory}
                    onChange={(e) =>
                      setFormData({ ...formData, isMandatory: e.target.checked })
                    }
                    colorScheme="purple"
                  />
                </FormControl>
              </GridItem>

              <GridItem>
                <FormControl display="flex" alignItems="center" mt={6}>
                  <FormLabel fontSize="sm" mb={0} mr={3}>
                    Active
                  </FormLabel>
                  <Switch
                    isChecked={formData.isActive}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                    colorScheme="teal"
                  />
                </FormControl>
              </GridItem>

              <GridItem colSpan={2}>
                <FormControl>
                  <FormLabel fontSize="sm">Notes</FormLabel>
                  <Textarea
                    size="sm"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    placeholder="Optional notes"
                    rows={2}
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
              Delete Vaccination
            </AlertDialogHeader>
            <AlertDialogBody>
              Are you sure you want to delete this vaccination?
              <br />
              <br />
              <strong>Name:</strong> {selectedItem?.vaccinename}
              <br />
              <strong>Category:</strong> {selectedItem?.categoryname}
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

export default VaccinationMasterPage;