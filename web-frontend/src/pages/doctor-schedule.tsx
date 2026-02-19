import AddDoctorSchedule from "@/components/Modals/AddDoctorSchedule";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import {
  Button,
  HStack,
  IconButton,
  Tag,
  Tooltip,
  useDisclosure,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { MdDelete, MdEdit } from "react-icons/md";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const cols = createColumnHelper<any>();

const DoctorSchedulePage = () => {
  const addDoctorScheduleDisc = useDisclosure();
  const editDoctorScheduleDisc = useDisclosure();
  const [selectedSchedule, setSelectedSchedule] = useState<any>(null);
  
  const tableState = useOmniTable({
    apiPath: "/user/doctor-schedules-report",
  });

  const handleDeleteSchedule = async (schedule: any) => {
    if (!schedule?.doctorId || !schedule?.scheduleId) return;

    try {
      const res = await fetcher(
        { path: "/user/delete-doctor-schedule" },
        {
          json: {
            doctorId: schedule.doctorId,
            scheduleId: schedule.scheduleId,
          },
        }
      );

      if (res?.success) {
        toast.success("Schedule deleted successfully");
        tableState.refetchCurrentPage();
      } else {
        throw new Error(res?.message || "Failed to delete schedule");
      }
    } catch (error: any) {
      console.error("Error deleting schedule:", error);
      toast.error(error.message || "Failed to delete schedule");
    }
  };

  const handleEditSchedule = (schedule: any) => {
    setSelectedSchedule(schedule);
    editDoctorScheduleDisc.onOpen();
  };

  const columns = [
    cols.accessor("doctorName", {
      header: "Doctor Name",
      size: 200,
    }),
    cols.accessor("day", {
      header: "Day",
      size: 120,
    }),
    cols.accessor("startTime", {
      header: "Start Time",
      size: 100,
    }),
    cols.accessor("endTime", {
      header: "End Time",
      size: 100,
    }),
    cols.accessor("slotDuration", {
      header: "Slot Duration",
      size: 100,
      cell: (props) => `${props.getValue()} min`,
    }),
    cols.accessor("active", {
      header: "Status",
      size: 100,
      cell: (props) => (
        <Tag
          size="sm"
          colorScheme={props.getValue() ? "green" : "red"}
          variant="subtle"
        >
          {props.getValue() ? "Active" : "Inactive"}
        </Tag>
      ),
    }),
    cols.display({
      header: "Actions",
      size: 100,
      cell: (props) => (
        <HStack spacing={2}>
          <Tooltip label="Edit Schedule" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="blue"
              variant="outline"
              icon={<MdEdit size="20px" />}
              aria-label="Edit schedule"
              onClick={() => handleEditSchedule(props.row.original)}
            />
          </Tooltip>
          <Tooltip label="Delete Schedule" placement="top" hasArrow>
            <IconButton
              size="sm"
              colorScheme="red"
              variant="outline"
              icon={<MdDelete size="20px" />}
              aria-label="Delete schedule"
              onClick={() => handleDeleteSchedule(props.row.original)}
            />
          </Tooltip>
        </HStack>
      ),
    }),
  ];
  const onSave = () => {
    tableState.refetchCurrentPage();
    addDoctorScheduleDisc.onClose();
    editDoctorScheduleDisc.onClose();
  };

  return (
    <div className="w-100 h-100">
      <OmniTable
        title="Doctor Schedule"
        columns={columns}
        state={tableState}
        canSearch
      >
        <Button
          colorScheme="teal"
          variant="outline"
          onClick={addDoctorScheduleDisc.onOpen}
        >
          Add Schedule
        </Button>
      </OmniTable>

      <AddDoctorSchedule
        isOpen={addDoctorScheduleDisc.isOpen}
        onClose={addDoctorScheduleDisc.onClose}
        onSave={onSave}
      />
      
      <AddDoctorSchedule
        isOpen={editDoctorScheduleDisc.isOpen}
        onClose={editDoctorScheduleDisc.onClose}
        onSave={onSave}
        initialDoctor={selectedSchedule ? {
          value: selectedSchedule.doctorId,
          label: selectedSchedule.doctorName
        } : undefined}
      />
    </div>
  );
};

export default DoctorSchedulePage;
