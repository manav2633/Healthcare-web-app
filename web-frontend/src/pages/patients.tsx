import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import PatientForm from "@/components/PatientForm";
import { useUserStore } from "@/stores/user-store";
import {
  Button,
  IconButton,
  Tooltip,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  useDisclosure,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { PiMicrosoftExcelLogo } from "react-icons/pi";
import { toast } from "react-toastify";
import { fetcher } from "@/services/fetcher";

const columnHelper = createColumnHelper<any>();

const PatientsPage = () => {
  const addPatientDisc = useDisclosure();
  const user = useUserStore?.use?.user();
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);

  const tableState = useOmniTable({
    apiPath: "/user/patient-report",
  });

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return "-";
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const columns = [
    columnHelper.accessor("patient_number", {
      header: "Patient No.",
      size: 120
    }),
    columnHelper.accessor("first_name", {
      header: "Patient FirstName",
      size: 180
    }),
    columnHelper.accessor("last_name", {
      header: "Patient LastName",
      size: 180
    }),
    columnHelper.accessor("mobile", {
      header: "Mobile",
      size: 180
    }),
    columnHelper.accessor("email", {
      header: "Email",
      size: 200
    }),
    columnHelper.accessor("gender", {
      header: "Gender",
      size: 100
    }),
    columnHelper.accessor("date_of_birth", {
      header: "Date of Birth",
      cell: (info) => formatDate(info.getValue()),
    }),
    columnHelper.accessor("blood_group", {
      header: "Blood Group",
      size: 100
    }),
    columnHelper.accessor("address", {
      header: "Address",
      size: 250
    }),
    columnHelper.display({
      id: "actions",
      header: "Actions",
      size: 100,
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="ghost"
          colorScheme="blue"
          onClick={() => {
            setSelectedPatientId(row.original.id);
            addPatientDisc.onOpen();
          }}
        >
          Edit
        </Button>
      ),
    }),
  ];

  const onSave = () => {
    tableState.refetchCurrentPage();
    addPatientDisc.onClose();
    setSelectedPatientId(null);
  };

  const isEditMode = selectedPatientId !== null;

  const handleExport = async () => {
    const toastId = toast.info("Downloading report...", { autoClose: false, isLoading: true });
    try {
      const json = {
        sort: tableState.sort,
        pagination: { page: 0, size: 10000 },
        search: tableState.query.trim() || null,
      };
      // responseType: 'blob' must be in the first config object
      const res = await fetcher({ path: "/user/download-patient-report", responseType: "blob" }, { json });

      const url = window.URL.createObjectURL(new Blob([res]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Patients_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.update(toastId, { render: "Export successful", type: "success", isLoading: false, autoClose: 3000 });
    } catch (e) {
      console.error(e);
      toast.update(toastId, { render: "Export failed", type: "error", isLoading: false, autoClose: 3000 });
    }
  };

  return (
    <div className="w-100 h-100">
      <OmniTable
        title="Patients"
        columns={columns}
        state={tableState}
        canSearch
        extraActions={
          <Tooltip label="Export to Excel" hasArrow bgColor="#fff" color="teal.700">
            <IconButton
              aria-label="Export to Excel"
              icon={<PiMicrosoftExcelLogo size={22} />}
              onClick={handleExport}
              bgColor="transparent"
              color="black"
              _hover={{ bg: "gray.100" }}
            />
          </Tooltip>
        }
      >
        <Button
          colorScheme="teal"
          variant="outline"
          onClick={() => {
            setSelectedPatientId(null);
            addPatientDisc.onOpen();
          }}
        >
          Add Patient
        </Button>
      </OmniTable>

      {addPatientDisc.isOpen && (
        <Modal
          isCentered
          size="6xl"
          isOpen={addPatientDisc.isOpen}
          onClose={() => {
            addPatientDisc.onClose();
            setSelectedPatientId(null);
          }}
        >
          <ModalOverlay />
          <ModalContent>
            <ModalHeader pb="0.6rem">
              <div className="flex items-center gap-1">
                {isEditMode ? "Edit Patient" : "Add Patient"}
              </div>
            </ModalHeader>
            <ModalCloseButton />

            <ModalBody>
              <PatientForm
                patientId={selectedPatientId}
                isEditMode={isEditMode}
                onSuccess={onSave}
                onCancel={() => {
                  addPatientDisc.onClose();
                  setSelectedPatientId(null);
                }}
              />
            </ModalBody>
          </ModalContent>
        </Modal>
      )}
    </div>
  );
};

export default PatientsPage;