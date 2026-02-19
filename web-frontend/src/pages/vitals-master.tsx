import { useState } from "react";
import {
  Box,
  Button,
  Flex,
  Switch,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  ModalFooter,
  FormControl,
  FormLabel,
  Input,
  useDisclosure,
  NumberInput,
  NumberInputField,
  Heading,
} from "@chakra-ui/react";
import { Edit, Trash2, Plus } from "lucide-react";
import { toast } from "react-toastify";
import { fetcher } from "@/services/fetcher";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";

const cols = createColumnHelper<any>();

interface VitalMaster {
  id: number;
  name: string;
  displayName: string;
  isDefaultEnabled: boolean;
  displayOrder: number;
  isActive: boolean;
  config?: any;
}

export default function VitalsMasterPage() {
  const [editingVital, setEditingVital] = useState<VitalMaster | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const tableState = useOmniTable({
    apiPath: "/vitals/master/report",
  });

  const [formData, setFormData] = useState({
    name: "",
    displayName: "",
    isDefaultEnabled: false,
    displayOrder: 0,
  });

  const handleOpenAdd = () => {
    setEditingVital(null);
    setFormData({
      name: "",
      displayName: "",
      isDefaultEnabled: false,
      displayOrder: 0,
    });
    onOpen();
  };

  const handleOpenEdit = (vital: VitalMaster) => {
    setEditingVital(vital);
    setFormData({
      name: vital.name,
      displayName: vital.displayName,
      isDefaultEnabled: vital.isDefaultEnabled,
      displayOrder: vital.displayOrder,
    });
    onOpen();
  };

  const handleSave = async () => {
    try {
      const endpoint = editingVital ? "/vitals/master/update" : "/vitals/master/save";
      const payload = editingVital
        ? { id: editingVital.id, ...formData }
        : formData;

      const res = await fetcher({ path: endpoint }, { json: payload });

      if (res?.success) {
        toast.success(res.message || "Vital saved successfully");
        tableState.refetchCurrentPage();
        onClose();
      }
    } catch (err) {
      console.error("Error saving vital:", err);
      toast.error("Failed to save vital");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this vital?")) return;

    try {
      const res = await fetcher(
        { path: "/vitals/master/delete" },
        { json: { id } }
      );

      if (res?.success) {
        toast.success("Vital deleted successfully");
        tableState.refetchCurrentPage();
      }
    } catch (err) {
      console.error("Error deleting vital:", err);
      toast.error("Failed to delete vital");
    }
  };

  const handleToggleDefault = async (vital: VitalMaster) => {
    try {
      const res = await fetcher(
        { path: "/vitals/master/update" },
        {
          json: {
            id: vital.id,
            isDefaultEnabled: !vital.isDefaultEnabled,
          },
        }
      );

      if (res?.success) {
        toast.success("Default setting updated");
        tableState.refetchCurrentPage();
      }
    } catch (err) {
      console.error("Error updating vital:", err);
      toast.error("Failed to update vital");
    }
  };

  const columns = [
    cols.accessor("displayOrder", {
      header: "Order",
      size: 80,
    }),
    cols.accessor("name", {
      header: "Name",
      size: 150,
    }),
    cols.accessor("displayName", {
      header: "Display Name",
      size: 150,
    }),
    cols.accessor("isDefaultEnabled", {
      header: "Default Enabled",
      size: 150,
      cell: (props) => (
        <Switch
          colorScheme="green"
          isChecked={props.getValue()}
          onChange={() => handleToggleDefault(props.row.original)}
        />
      ),
    }),
    cols.display({
      header: "Actions",
      size: 120,
      cell: ({ row }: any) => (
        <Flex gap={2}>
          <IconButton
            aria-label="Edit"
            icon={<Edit size={16} />}
            size="sm"
            colorScheme="blue"
            variant="ghost"
            onClick={() => handleOpenEdit(row.original)}
          />
          <IconButton
            aria-label="Delete"
            icon={<Trash2 size={16} />}
            size="sm"
            colorScheme="red"
            variant="ghost"
            onClick={() => handleDelete(row.original.id)}
          />
        </Flex>
      ),
    }),
  ];

  return (
    <Box className="w-full h-full">
      <OmniTable
        title="Vitals Master Management"
        columns={columns}
        state={tableState}
        canSearch
      >
        <Button
          leftIcon={<Plus size={18} />}
          colorScheme="teal"
          onClick={handleOpenAdd}
        >
          Add Vital
        </Button>
      </OmniTable>

     
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            {editingVital ? "Edit Vital" : "Add New Vital"}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl mb={4}>
              <FormLabel>Name (Key)</FormLabel>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g., bpMeasured"
              />
            </FormControl>

            <FormControl mb={4}>
              <FormLabel>Display Name</FormLabel>
              <Input
                value={formData.displayName}
                onChange={(e) =>
                  setFormData({ ...formData, displayName: e.target.value })
                }
                placeholder="e.g., BP Measured"
              />
            </FormControl>

            <FormControl mb={4}>
              <FormLabel>Display Order</FormLabel>
              <NumberInput
                value={formData.displayOrder}
                onChange={(_, val) =>
                  setFormData({ ...formData, displayOrder: val })
                }
              >
                <NumberInputField />
              </NumberInput>
            </FormControl>

            <FormControl>
              <Flex align="center" justify="space-between">
                <FormLabel mb={0}>Default Enabled</FormLabel>
                <Switch
                  colorScheme="green"
                  isChecked={formData.isDefaultEnabled}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      isDefaultEnabled: e.target.checked,
                    })
                  }
                />
              </Flex>
            </FormControl>
          </ModalBody>

          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>
              Cancel
            </Button>
            <Button colorScheme="teal" onClick={handleSave}>
              Save
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
