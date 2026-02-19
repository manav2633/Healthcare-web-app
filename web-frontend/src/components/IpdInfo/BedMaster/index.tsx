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
import BedForm from "./BedForm";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

export default function BedMaster() {
  const addBedDisc = useDisclosure();
  const [editBed, setEditBed] = useState<any>(null);

  const tableState = useOmniTable({
    apiPath: "/ipd/beds/list",
  });
  console.log("bed master data,", tableState.data);

  const columns = [
    cols.accessor("bednumber", {
      header: "Bed Number",
      size: 120,
    }),
    cols.accessor("wardname", {
      header: "Ward",
      size: 150,
    }),
    cols.accessor("roomnumber", {
      header: "Room",
      size: 120,
    }),
    cols.accessor("bedtype", {
      header: "Type",
      size: 120,
      cell: (props) => (
        <span className="capitalize">{props.getValue()?.toLowerCase()}</span>
      ),
    }),
    cols.accessor("isoccupied", {
      header: "Occupied",
      size: 100,
      cell: (props) => (
        <span
          className={`px-2 py-1 rounded-full text-xs ${props.getValue()
              ? "bg-yellow-100 text-yellow-800"
              : "bg-green-100 text-green-800"
            }`}
        >
          {props.getValue() ? "Yes" : "No"}
        </span>
      ),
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
      const res = await fetcher({ path: "/ipd/beds/view" }, { json: { id } });
      if (res) {
        setEditBed(res);
        addBedDisc.onOpen();
      }
    } catch (err) {
      toast.error("Failed to load bed details");
    }
  };
  const onSave = () => {
    tableState.refetchCurrentPage();
    addBedDisc.onClose();
    setEditBed(null);
  };

  return (
    <div className="w-100 h-100">
      <OmniTable title="Beds" columns={columns} state={tableState} canSearch>
        <Button
          colorScheme="teal"
          variant="outline"
          onClick={() => {
            setEditBed(null);
            addBedDisc.onOpen();
          }}
        >
          Add Bed
        </Button>
      </OmniTable>

      <Modal
        isOpen={addBedDisc.isOpen}
        onClose={() => {
          addBedDisc.onClose();
          setEditBed(null);
        }}
        size="xl"
        isCentered
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{editBed ? "Edit Bed" : "Add New Bed"}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <BedForm
              data={editBed}
              onClose={addBedDisc.onClose}
              onSave={onSave}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}
