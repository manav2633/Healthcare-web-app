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
import RoomForm from "./RoomForm";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

export default function RoomMaster() {
  const addRoomDisc = useDisclosure();
  const [editRoom, setEditRoom] = useState<any>(null);

  const tableState = useOmniTable({
    apiPath: "/ipd/rooms/list",
  });
  console.log("room master data,", tableState.data);

  const columns = [
    cols.accessor("roomnumber", {
      header: "Room Number",
      size: 120,
    }),
    cols.accessor("wardname", {
      header: "Ward",
      size: 150,
    }),
    cols.accessor("wardtype", {
      header: "Ward Type",
      size: 120,
      cell: (props) => (
        <span className="capitalize">{props.getValue()?.toLowerCase()}</span>
      ),
    }),
    cols.accessor("roomtype", {
      header: "Room Type",
      size: 120,
      cell: (props) => (
        <span className="capitalize">{props.getValue()?.toLowerCase()}</span>
      ),
    }),
    cols.accessor("totalbeds", {
      header: "Total Beds",
      size: 100,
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
      const res = await fetcher({ path: "/ipd/rooms/view" }, { json: { id } });
      if (res) {
        setEditRoom(res);
        addRoomDisc.onOpen();
      }
    } catch (err) {
      toast.error("Failed to load room details");
    }
  };
  const onSave = () => {
    tableState.refetchCurrentPage();
    addRoomDisc.onClose();
    setEditRoom(null);
  };

  return (
    <div className="w-100 h-100">
      <OmniTable title="Rooms" columns={columns} state={tableState} canSearch>
        <Button
          colorScheme="teal"
          variant="outline"
          onClick={() => {
            setEditRoom(null);
            addRoomDisc.onOpen();
          }}
        >
          Add Room
        </Button>
      </OmniTable>

      <Modal
        isOpen={addRoomDisc.isOpen}
        onClose={() => {
          addRoomDisc.onClose();
          setEditRoom(null);
        }}
        size="xl"
        isCentered
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{editRoom ? "Edit Room" : "Add New Room"}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <RoomForm
              data={editRoom}
              onClose={addRoomDisc.onClose}
              onSave={onSave}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}
