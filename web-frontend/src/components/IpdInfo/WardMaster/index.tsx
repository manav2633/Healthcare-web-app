import React, { useState } from "react";
import {
  Button,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  useDisclosure,
} from "@chakra-ui/react";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import WardForm from "./WardForm";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

export default function WardMaster() {
  const addWardDisc = useDisclosure();
  const [editWard, setEditWard] = useState<any>(null);

  const tableState = useOmniTable({
    apiPath: "/ipd/wards/list",
  });
  console.log(tableState.data);

  const columns = [
    cols.accessor("name", {
      header: "Ward Name",
      size: 150,
    }),
    cols.accessor("wardtype", {
      header: "Type",
      size: 120,
      cell: (props) => (
        <span className="capitalize">{props.getValue()?.toLowerCase()}</span>
      ),
    }),
    cols.accessor("floor", {
      header: "Floor",
      size: 120,
    }),
    cols.accessor("department", {
      header: "Department",
      size: 150,
    }),
    cols.accessor("isactive", {
      header: "Status",
      size: 100,
      cell: (props) => (
        <span
          className={`px-2 py-1 rounded-full text-xs ${props.getValue()
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
            }`}
        >
          {props.getValue() ? "Active" : "Inactive"}
        </span>
      ),
    }),
    cols.display({
      header: "Action",
      size: 100,
      cell: ({ row }) => (
        <HStack spacing={2}>
          <Button onClick={() => handleEdit(row.original.id)}>Edit</Button>
        </HStack>
      ),
    }),
  ];
  const handleEdit = async (id: number) => {
    try {
      const res = await fetcher({ path: "/ipd/wards/view" }, { json: { id } });
      if (res?.success !== false) {
        setEditWard(res); // or res.data if wrapped
        addWardDisc.onOpen();
      }
    } catch (err) {
      toast.error("Failed to load ward details");
    }
  };
  const onSave = () => {
    tableState.refetchCurrentPage();
    addWardDisc.onClose();
    setEditWard(null);
  };

  return (
    <div className="w-100 h-100">
      <OmniTable title="Wards" columns={columns} state={tableState} canSearch>
        <Button
          colorScheme="teal"
          variant="outline"
          onClick={() => {
            setEditWard(null);
            addWardDisc.onOpen();
          }}
        >
          Add Ward
        </Button>
      </OmniTable>

      <Modal
        isOpen={addWardDisc.isOpen}
        onClose={() => {
          addWardDisc.onClose();
          setEditWard(null);
        }}
        size="xl"
        isCentered
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{editWard ? "Edit Ward" : "Add New Ward"}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <WardForm
              data={editWard}
              onClose={addWardDisc.onClose}
              onSave={onSave}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}
