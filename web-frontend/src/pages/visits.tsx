import AddPatient from "@/components/Modals/AddPatient";
import RescheduleAppointment from "@/components/Modals/RescheduleAppoinment";
import ConsultNoteModal from "@/components/Modals/WriteConsultNote";
import OmniTable from "@/components/OmniTable";
import DateRangeFilter, { DateRangeValue } from "@/components/common/DateRangeFilter";
import { useConsultationStore } from "@/stores/consultation-store";
import { ROLE, useUserStore } from "@/stores/user-store";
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
import { createColumnHelper } from "@tanstack/react-table";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { FiDownload, FiEdit2 } from "react-icons/fi";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
} from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import useOmniTable from "@/components/OmniTable/useOmniTable";

const MAX_TABS = 5;

const cols = createColumnHelper<any>();

const VisitsPage = () => {
  const noShowDisc = useDisclosure();
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const cancelRef = useRef<any>();
  const [status, setStatus] = useState<"SCHEDULED" | "COMPLETED" | "CANCELLED">("SCHEDULED");
  const [patientData, setPatientData] = useState<any>(null);
  const [dateRange, setDateRange] = useState<DateRangeValue>({ startDate: null, endDate: null });
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<string | null>(null);
  const [processingAppointmentId, setProcessingAppointmentId] = useState<string | null>(null);
  const [appointmentCounts, setAppointmentCounts] = useState<any>(null);
  const [createdLabTests, setCreatedLabTests] = useState<Set<string>>(new Set());

  const router = useRouter();
  const user = useUserStore?.use?.user();
  const { tabs, addTab, setActiveTabIndex } = useConsultationStore();

  const addPatientDisc = useDisclosure();
  const rescheduleAppointmentDisc = useDisclosure();
  const consultNoteDisc = useDisclosure();

  const tableState = useOmniTable({
    apiPath: "/user/appoinment-report",
    initialSort: { column: "appointmentDate", direction: 1 },
  });

  useEffect(() => {
    tableState.setApiParams((prev) => ({
      ...prev,
      status,
      appointmentFrom: dateRange.startDate
        ? dateRange.startDate.toISOString().split("T")[0]
        : null,
      appointmentTo: dateRange.endDate
        ? dateRange.endDate.toISOString().split("T")[0]
        : null,
    }));
  }, [status, dateRange]);

  const columns = [
    cols.accessor("patientName", {
      header: "Patient Details | Id",
      size: 260,
      minSize: 240,
      enableResizing: true,
      enableSorting: true,
      cell: ({ row }: any) => {
        const dob = new Date(row.original.patientDob);
        const age = new Date().getFullYear() - dob.getFullYear();
        const getInitials = (name: string) =>
          name.split(" ").map((w) => w.charAt(0).toUpperCase()).join("").substring(0, 2);

        return (
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
              {getInitials(row.original.patientName)}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-gray-800">
                {row.original.patientName} <span>|</span> <span>{age}yrs</span>
              </span>
              <div className="flex items-center gap-1.5 text-sm text-gray-600">
                <span className="capitalize font-bold">
                  {row.original.patientGender?.toLowerCase()}
                </span>
                <span>|</span>
                <span>{row.original.patientId}</span>
              </div>
            </div>
          </div>
        );
      },
    }),
    cols.accessor("patientMobile", {
      header: "Contact",
      size: 260,
      minSize: 240,
      enableResizing: true,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="font-semibold text-gray-800">
          {row.original.patientMobile || "-"}
        </span>
      ),
    }),
    cols.accessor("doctorName", {
      header: "Doctor",
      size: 150,
      enableSorting: true,
      cell: ({ row }: any) => (
        <div className="flex flex-col">
          <span className="font-semibold text-gray-800">
            Dr. {row.original.doctorName}
          </span>
        </div>
      ),
    }),
    cols.accessor("appointmentDate", {
      header: "Appointment Date",
      size: 120,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span>
          <span className="text-md font-bold">
            {row.original.appointmentDate
              ? new Date(row.original.appointmentDate).toLocaleDateString()
              : "-"}
          </span>
          <br />
          {row.original.appointmentTime ? `${row.original.appointmentTime}` : ""}
        </span>
      ),
    }),
    cols.display({
      header: "Action",
      size: 160,
      enableSorting: false,
      cell: ({ row }: any) => {
        const appointmentStatus = row.original.status || status;
        const isScheduled = appointmentStatus === "SCHEDULED";
        const isCompleted = appointmentStatus === "COMPLETED";

        const appointmentId = String(row.original.appointmentId);

        const isAlreadyOpen = tabs.some(
          (tab) => String(tab.patient?.id) === appointmentId
        );

        const isProcessing = processingAppointmentId === appointmentId;

        const handleWriteConsultNote = () => {
          console.log("row.original", row.original)
          const patientId = row.original.patientId;
          const appointmentId = row.original.appointmentId;

          const isAlreadyOpen = tabs.some(
            (tab) => String(tab?.patient?.id) === String(patientId)
          );
          console.log("tabs", tabs)
          if (isAlreadyOpen || isProcessing) return;

          if (tabs.length >= MAX_TABS) {
            toast.warn(`Maximum ${MAX_TABS} consultation tabs allowed. Please close some first.`);
            return;
          }

          setProcessingAppointmentId(String(appointmentId));

          const existingTabIndex = tabs.findIndex(
            (tab) => String(tab?.patient?.id) === String(patientId)
          );
          if (existingTabIndex !== -1) {
            setActiveTabIndex(existingTabIndex);
          } else {
            addTab({
              name: row.original.patientName,
              id: appointmentId,
              patientId: patientId,
              consultationType: "opd",
            });
          }

          router.push("/patient-consultation");

          setTimeout(() => setProcessingAppointmentId(null), 2500);
        };

        const isLabCreated = row.original.isLabTestCreated || createdLabTests.has(String(appointmentId));

        const handleCreateLabTest = async () => {
          try {
            const formData = new FormData();

            formData.append(
              "data",
              JSON.stringify({
                appointmentId: row.original.appointmentId,
                patientId: row.original.patientId,
                admissionId: null,
                remark: "",
                consultationType: "opd"
              })
            );

            const response = await fetcher(
              { path: "/lab/create-lab-test" },
              {
                body: formData,
                isFormData: true,
              }
            );

            if (response?.success) {
              if (response.alreadyExists) {
                toast.info(response.message || "Lab test already created");
                setCreatedLabTests(prev => new Set(prev).add(String(appointmentId)));
              } else {
                toast.success("Lab test created successfully");
                setCreatedLabTests(prev => new Set(prev).add(String(appointmentId)));
                tableState.refetchCurrentPage();
              }
            } else {
              toast.error(response?.message || "Failed to create lab test");
            }
          } catch (error) {
            toast.error("An error occurred while creating lab test");
            console.error(error);
          }
        };
        return (
          <HStack spacing={2}>
            {isScheduled && (
              <>
                <Button
                  size="sm"
                  colorScheme="purple"
                  variant="outline"
                  onClick={() => {
                    setPatientData(row.original);
                    rescheduleAppointmentDisc.onOpen();
                  }}
                >
                  Reschedule
                </Button>

                {user.roles === ROLE.DOCTOR && (
                  <Button
                    size="sm"
                    colorScheme="blue"
                    variant={isAlreadyOpen ? "ghost" : "outline"}
                    isDisabled={isAlreadyOpen || isProcessing}
                    isLoading={isProcessing}
                    loadingText="Opening..."
                    opacity={isAlreadyOpen || isProcessing ? 0.6 : 1}
                    title={isAlreadyOpen ? "Already open in consultation tabs" : undefined}
                    onClick={handleWriteConsultNote}
                  >
                    {isAlreadyOpen ? "Already Open" : "Write Consult Note"}
                  </Button>
                )}
                <Button
                  size="sm"
                  colorScheme="red"
                  variant="outline"
                  onClick={() => {
                    setSelectedAppointment(row.original);
                    noShowDisc.onOpen();
                  }}
                >
                  No Show
                </Button>
              </>
            )}

            {isCompleted && (
              <>
                {user.roles === ROLE.DOCTOR && (
                  <Button
                    size="sm"
                    colorScheme="blue"
                    variant={isAlreadyOpen ? "ghost" : "outline"}
                    leftIcon={<FiEdit2 />}
                    isDisabled={isAlreadyOpen || isProcessing}
                    isLoading={isProcessing}
                    loadingText="Opening..."
                    opacity={isAlreadyOpen || isProcessing ? 0.6 : 1}
                    title={isAlreadyOpen ? "Already open in consultation tabs" : undefined}
                    onClick={handleWriteConsultNote}
                  >
                    {isAlreadyOpen ? "Already Open" : "Edit Note"}
                  </Button>
                )}

                {row.original.hasInvestigations && (
                  <Button
                    size="sm"
                    colorScheme={isLabCreated ? "gray" : "orange"}
                    variant={isLabCreated ? "solid" : "outline"}
                    isDisabled={isLabCreated}
                    onClick={handleCreateLabTest}
                  >
                    {isLabCreated ? "Lab Test Created" : "Create Lab Test"}
                  </Button>
                )}

                <Button
                  size="sm"
                  colorScheme="teal"
                  variant="solid"
                  leftIcon={<FiDownload />}
                  isLoading={isGeneratingPDF === appointmentId}
                  loadingText="Generating..."
                  onClick={() => handleDownloadPDF(appointmentId)}
                >
                  Download PDF
                </Button>
              </>
            )}

            {!isScheduled && !isCompleted && <span className="text-gray-400 text-sm">-</span>}
          </HStack>
        );
      },
    }),
  ];

  const handleMarkAsNoShow = async () => {
    if (!selectedAppointment) return;
    try {
      const response = await fetcher(
        { path: "/user/mark-appointment-no-show" },
        { json: { appointmentId: selectedAppointment.appointmentId } }
      );
      if (response?.success) {
        toast.success("Appointment marked as No Show");
        tableState.refetchCurrentPage();
        noShowDisc.onClose();
        setSelectedAppointment(null);
      } else {
        toast.error(response?.message || "Failed to mark appointment as No Show");
      }
    } catch (error) {
      toast.error("An error occurred while marking appointment as No Show");
      console.error(error);
    }
  };

  const handleDownloadPDF = async (appointmentId: string) => {
    setIsGeneratingPDF(appointmentId);

    try {
      const response = await fetcher(
        { path: "/user/appointment-details" },
        { json: { appointmentId } }
      );

      let base64Pdf: string | undefined;

      if (response?.pdfBase64) base64Pdf = response.pdfBase64;
      else if (response?.data?.pdfBase64) base64Pdf = response.data.pdfBase64;
      else if (response?.data?.base64Pdf) base64Pdf = response.data.base64Pdf;

      if (!base64Pdf || typeof base64Pdf !== 'string' || base64Pdf.length < 500) {
        throw new Error("Invalid or missing PDF base64 data from server");
      }

      const cleanBase64 = base64Pdf
        .trim()
        .replace(/\s+/g, '')
        .replace(/-|_/g, '+')
        .replace(/\./g, '/');

      let paddedBase64 = cleanBase64;
      while (paddedBase64.length % 4 !== 0) {
        paddedBase64 += '=';
      }

      if (!/^[A-Za-z0-9+/=]+$/.test(paddedBase64)) {
        throw new Error("Base64 contains invalid characters even after cleaning");
      }

      const byteCharacters = atob(paddedBase64);
      const byteNumbers = new Uint8Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const blob = new Blob([byteNumbers], { type: 'application/pdf' });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;

      const fileName =
        response?.data?.fileName ||
        response?.fileName ||
        `visit-report-${appointmentId}-${new Date().toISOString().split('T')[0]}.pdf`;

      a.download = fileName;
      document.body.appendChild(a);
      a.click();

      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("PDF downloaded successfully!");
    } catch (error: any) {
      console.error("PDF download failed:", error);
      toast.error(
        error.message?.includes("invalid")
          ? "Failed to download PDF: Invalid format from server"
          : "Failed to download PDF. Please try again."
      );
    } finally {
      setIsGeneratingPDF(null);
    }
  };

  const onSave = () => {
    tableState.refetchCurrentPage();
    addPatientDisc.onClose();
  };

  const onReschedule = () => {
    tableState.refetchCurrentPage();
    rescheduleAppointmentDisc.onClose();
  };

  // Add this useEffect after the existing useEffect for status/dateRange (around line 50)
  useEffect(() => {
    const fetchAppointmentCounts = async () => {
      try {
        const response = await fetcher(
          { path: "/user/appointment-count" },
          {
            json: {
              startDate: dateRange.startDate?.toISOString().split("T")[0] || null,
              endDate: dateRange.endDate?.toISOString().split("T")[0] || null
            }
          }
        );

        setAppointmentCounts(response);
      } catch (error) {
        console.error("Failed to fetch appointment counts:", error);
      }
    };

    fetchAppointmentCounts();
  }, [dateRange]);

  return (
    <div className="w-full h-full">
      <OmniTable
        title="Visits"
        columns={columns}
        state={tableState}
        canSearch
      >
        <HStack spacing={{ base: 2, md: 4 }} align="start" flexWrap="wrap">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          <Button
            colorScheme="teal"
            variant="solid"
            onClick={addPatientDisc.onOpen}
            size={{ base: "sm", md: "md" }}
          >
            Book Appointment
          </Button>
          <HStack
            bg="gray.100"
            p={1}
            borderRadius="md"
            spacing={1}
            flexWrap={{ base: "wrap", sm: "nowrap" }}
          >
            <Button
              size="sm"
              variant={status === "SCHEDULED" ? "solid" : "ghost"}
              colorScheme={status === "SCHEDULED" ? "blue" : "gray"}
              onClick={() => setStatus("SCHEDULED")}
            >
              Scheduled
            </Button>
            <Button
              size="sm"
              variant={status === "COMPLETED" ? "solid" : "ghost"}
              colorScheme={status === "COMPLETED" ? "green" : "gray"}
              onClick={() => setStatus("COMPLETED")}
            >
              Completed
            </Button>
            <Button
              size="sm"
              variant={status === "CANCELLED" ? "solid" : "ghost"}
              colorScheme={status === "CANCELLED" ? "red" : "gray"}
              onClick={() => setStatus("CANCELLED")}
            >
              No Show
            </Button>
          </HStack>
        </HStack>
      </OmniTable>

      <Modal isOpen={addPatientDisc.isOpen} onClose={addPatientDisc.onClose} size="6xl" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Book Appointment</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <AddPatient onClose={addPatientDisc.onClose} onSave={onSave} />
          </ModalBody>
        </ModalContent>
      </Modal>

      {rescheduleAppointmentDisc.isOpen && (
        <RescheduleAppointment
          isOpen={rescheduleAppointmentDisc.isOpen}
          onClose={rescheduleAppointmentDisc.onClose}
          patientData={patientData}
          onReschedule={onReschedule}
        />
      )}

      <ConsultNoteModal
        isOpen={consultNoteDisc.isOpen}
        onClose={consultNoteDisc.onClose}
        initialPatient={{ id: 1, name: "John Doe", age: 45, gender: "Male", contact: "+1234567890" }}
      />

      <AlertDialog
        isOpen={noShowDisc.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={noShowDisc.onClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Mark Appointment as No Show
            </AlertDialogHeader>
            <AlertDialogBody>
              Are you sure you want to mark this appointment as "No Show"?
              <br />
              <br />
              <strong>Patient:</strong> {selectedAppointment?.patientName}
              <br />
              <strong>Date:</strong>{" "}
              {selectedAppointment?.appointmentDate
                ? new Date(selectedAppointment.appointmentDate).toLocaleDateString()
                : "-"}
              {selectedAppointment?.appointmentTime && (
                <>
                  <br />
                  <strong>Time:</strong> {selectedAppointment.appointmentTime}
                </>
              )}
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={noShowDisc.onClose}>
                Cancel
              </Button>
              <Button colorScheme="red" onClick={handleMarkAsNoShow} ml={3}>
                Confirm No Show
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </div>
  );
};

export default VisitsPage;