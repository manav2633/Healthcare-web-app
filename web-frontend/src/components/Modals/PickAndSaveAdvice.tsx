import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Button,
  VStack,
  HStack,
  Box,
  Text,
  useToast,
  Badge,
  Checkbox,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { fetcher } from "@/services/fetcher";

const cols = createColumnHelper<any>();

interface PickAndSaveAdviceProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export default function PickAndSaveAdvice({
  isOpen,
  onClose,
  onSave,
}: PickAndSaveAdviceProps) {
  const [selectedAdviceIds, setSelectedAdviceIds] = useState<Set<number>>(
    new Set()
  );
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();

  const tableState = useOmniTable({
    apiPath: "/templates/prebuilt-advice-report",
  });

  const handleToggleAdvice = (id: number) => {
    const newSelected = new Set(selectedAdviceIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAdviceIds(newSelected);
  };

  const handleSelectAll = () => {
    const allIds = new Set(
      tableState.data.map((row: any) => row.id)
    );
    setSelectedAdviceIds(allIds);
  };

  const handleDeselectAll = () => {
    setSelectedAdviceIds(new Set());
  };

  const columns = [
    cols.display({
      id: "select",
      header: () => (
        <Checkbox
          size="lg"
          colorScheme="teal"
          borderColor="gray.400"
          isChecked={
            selectedAdviceIds.size > 0 &&
            selectedAdviceIds.size === tableState.data.length
          }
          isIndeterminate={
            selectedAdviceIds.size > 0 &&
            selectedAdviceIds.size < tableState.data.length
          }
          onChange={(e) => {
            if (e.target.checked) {
              handleSelectAll();
            } else {
              handleDeselectAll();
            }
          }}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          size="lg"
          colorScheme="teal"
          borderColor="gray.400"
          isChecked={selectedAdviceIds.has(row.original.id)}
          onChange={() => handleToggleAdvice(row.original.id)}
        />
      ),
      size: 60,
    }),
    cols.accessor("templateName", {
      header: "Template Name",
      size: 250,
      cell: (props) => (
        <Text fontSize="sm" fontWeight="600" color="gray.700">
          {props.getValue()}
        </Text>
      ),
    }),
    cols.accessor("description", {
      header: "Description",
      size: 300,
      cell: (props) => (
        <Text fontSize="sm" noOfLines={2} color="gray.600">
          {props.getValue() || "-"}
        </Text>
      ),
    }),
    cols.accessor("itemCount", {
      header: "Advice Count",
      size: 100,
      cell: (props) => (
        <Badge colorScheme="teal" fontSize="xs">
          {props.getValue()} items
        </Badge>
      ),
    }),
  
  ];

  const onSubmit = async () => {
    if (selectedAdviceIds.size === 0) {
      toast({
        title: "Error",
        description: "Please select at least one prebuilt template",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetcher(
        { path: "/templates/save-selected-advice" },
        {
          json: {
            selectedTemplateIds: Array.from(selectedAdviceIds),
          },
        }
      );

      if (response.success) {
        toast({
          title: "Success",
          description: response.message || `${response.count} template(s) created successfully`,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
        setSelectedAdviceIds(new Set());
        onSave();
        onClose();
      } else {
        throw new Error(response.message || "Failed to create templates");
      }
    } catch (error: any) {
      console.error("Error saving templates:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create templates",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setSelectedAdviceIds(new Set());
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleCancel} size="6xl" isCentered>
      <ModalOverlay />
      <ModalContent maxH="90vh">
        <ModalHeader
          fontSize="xl"
          fontWeight="700"
          color="teal.700"
          borderBottom="1px"
          borderColor="gray.200"
        >
          Pick & Save Advice Template
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody  overflowY="auto">
             <div className="w-full h-full bg-gray-50 rounded-lg shadow-sm p-4">
           

           <OmniTable
                title="Prebuilt Advice Templates"
                columns={columns}
                state={tableState}
                canSearch
              />
                </div>
        </ModalBody>

        <ModalFooter borderTop="1px" borderColor="gray.200">
          <HStack spacing={3}>
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button
              colorScheme="teal"
              onClick={onSubmit}
              isLoading={isSaving}
              isDisabled={selectedAdviceIds.size === 0}
            >
              Save Template ({selectedAdviceIds.size})
            </Button>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
