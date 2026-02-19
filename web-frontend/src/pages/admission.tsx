import AddAdmission from "@/components/Modals/AddAdmission";
import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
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
  Avatar,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { AddIpdVitals } from "@/components/Modals/AddIpdVitals";
import { AddIpdEmar } from "@/components/Modals/AddIpdEmar";
import { AddIpdLabReport } from "@/components/Modals/AddIpdLabReport";
import { AddTakingCare } from "@/components/Modals/AddTakingCare";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import { FiDownload, FiEdit2, FiFileText } from "react-icons/fi";
import DateRangeFilter, { DateRangeValue } from "@/components/common/DateRangeFilter";

const cols = createColumnHelper<any>();
const MAX_TABS = 5;
type AdmissionStatus = "ADMITTED" | "DRAFT" | "DISCHARGED" | "ALL";

const AdmissionPage = () => {
  const user = useUserStore?.use?.user();
  const [status, setStatus] = useState<AdmissionStatus>(
    user?.roles === ROLE.RECEPTIONIST ? "ALL" : "ADMITTED"
  );
  const [showOnlyMyCare, setShowOnlyMyCare] = useState<boolean>(false);
  const [editAdmission, setEditAdmission] = useState<any>(null);
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null);
  const router = useRouter();
  const { tabs, activeTabIndex, addTab, setActiveTabIndex } = useConsultationStore();

  const [processingAdmissionId, setProcessingAdmissionId] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<string | null>(null);

  // Date range filter (like VisitsPage)
  const [dateRange, setDateRange] = useState<DateRangeValue>({ startDate: null, endDate: null });

  const addPatientDisc = useDisclosure();
  const vitalsDisc = useDisclosure();
  const emarDisc = useDisclosure();
  const labReportDisc = useDisclosure();
  const takingCareDisc = useDisclosure();

  // Initialize with default sort on admissionDate DESC
  const tableState = useOmniTable({
    apiPath: "/admission/report",
    initialSort: { column: "admissionDate", direction: 1 },
  });

  useEffect(() => {
    tableState.setApiParams((prev) => ({
      ...prev,
      status: status === "ALL" ? null : status,
      userId: showOnlyMyCare ? user?.id : null,
      admissionFrom: dateRange.startDate
        ? dateRange.startDate.toISOString().split("T")[0]
        : null,
      admissionTo: dateRange.endDate
        ? dateRange.endDate.toISOString().split("T")[0]
        : null,
    }));
  }, [status, showOnlyMyCare, user?.id, dateRange]);

  const columns = [
    cols.accessor("patientName", {
      header: "Patient Details | ID",
      size: 340,
      minSize: 320,
      enableResizing: true,
      enableSorting: true,
      cell: ({ row }: any) => {
        const data = row.original;
        const fullName = `${data.patientName} ${data.patientLastName || ""}`.trim();
        const dob = new Date(data.patientDob);
        const age = new Date().getFullYear() - dob.getFullYear();
        return (
          <div className="flex items-center gap-3">
            <Avatar
              size="md"
              name={fullName}
              bg="teal.500"
              color="white"
              fontWeight="bold"
              fontSize="sm"
            />
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-gray-800">
                {row.original.patientName} {row.original.patientLastName} |{" "}
                {row.original.patientId}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="font-bold capitalize">Contact:</span>
                <span className="font-semibold">{row.original.patientMobile}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="font-semibold text-xs">{age} yrs</span>
                <span>•</span>
                <span className="capitalize">{row.original.patientGender?.toLowerCase()}</span>
              </div>
            </div>
          </div>
        );
      },
    }),
    cols.display({
      id: "admissionDate",
      header: "Admission",
      size: 240,
      enableSorting: true,
      cell: ({ row }: any) => (
        <div className="flex flex-col gap-1">
          <span className="px-1 py-1 text-sm font-medium text-blue-800 bg-blue-100 rounded-md">
            {row.original.admissionType}
          </span>
          <div className="flex flex-col">
            <span className="font-semibold line-clamp-2 text-xs">
              Reason: <span className="font-semibold"> {row.original.admissionReason}</span>
            </span>
          </div>
          <div className="flex text-xs">
            ↑ Admit:{" "}
            <span className="font-bold">
              {row.original.admissionDate
                ? new Date(row.original.admissionDate).toLocaleDateString()
                : "-"}
            </span>
          </div>
        </div>
      ),
    }),
    cols.display({
      id: "dischargeDate",
      header: "Discharge Date",
      size: 140,
      enableSorting: true,
      cell: ({ row }: any) => (
        <div className="text-xs font-medium">
          {row.original.dischargeDate
            ? new Date(row.original.dischargeDate).toLocaleDateString()
            : "-"}
        </div>
      ),
    }),
    cols.display({
      id: "wardName",
      header: "Location",
      size: 280,
      enableSorting: true,
      cell: ({ row }: any) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-bold text-gray-800">
            {row.original.wardName} ({row.original.wardType})
          </span>
          <span className="text-sm text-gray-600 font-medium">
            Room {row.original.roomNumber} • Bed {row.original.bedNumber}
          </span>
          <span className="text-sm text-gray-500">
            {row.original.wardDepartment} • Floor {row.original.wardFloor}
          </span>
        </div>
      ),
    }),
    cols.display({
      id: "doctorName",
      header: "Consultant",
      size: 180,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="font-semibold text-gray-800">
          Dr. {row.original.doctorName} {row.original.doctorLastName || ""}
        </span>
      ),
    }),
    cols.display({
      header: "LOS",
      size: 90,
      enableSorting: false,
      cell: ({ row }: any) => (
        <span className="inline-block px-3 py-1.5 text-md font-bold text-purple-800 bg-purple-100 rounded-lg">
          {row.original.lengthOfStay} days
        </span>
      ),
    }),
    cols.accessor("admissionStatus", {
      header: "Status",
      size: 120,
      enableSorting: false,
      cell: (props) => {
        const status = props.getValue();
        const config: Record<string, { color: string; bg: string; label: string }> = {
          ADMITTED: { color: "green-800", bg: "green-100", label: "Admitted" },
          DISCHARGED: { color: "blue-800", bg: "blue-100", label: "Discharged" },
          DRAFT: { color: "orange-800", bg: "orange-100", label: "Draft" },
        };
        const { color = "gray-800", bg = "gray-100", label = status } = config[status] || {};
        return (
          <span
            className={`inline-block px-3 py-1 text-sm font-bold text-${color} bg-${bg} rounded-md`}
          >
            {label}
          </span>
        );
      },
    }),
    cols.display({
      header: "Action",
      size: 220,
      enableSorting: false,
      cell: ({ row }) => {
        const admissionStatus = row.original.admissionStatus;
        const isDraft = admissionStatus === "DRAFT";
        const isAdmitted = admissionStatus === "ADMITTED";
        const isDischarged = admissionStatus === "DISCHARGED";
        const admissionId = String(row.original.admissionId);

        const isAlreadyOpen = tabs.some(
          (tab) => String(tab.patient?.id) === admissionId
        );
        const isProcessing = processingAdmissionId === admissionId;

        const handleWriteConsultNote = () => {
          if (isAlreadyOpen || isProcessing) return;
          if (tabs.length >= MAX_TABS) {
            toast.warn(`Maximum ${MAX_TABS} consultation tabs allowed. Please close some first.`);
            return;
          }
          setProcessingAdmissionId(admissionId);
          const existingTabIndex = tabs.findIndex(
            (tab) => String(tab.patient?.id) === admissionId
          );
          if (existingTabIndex !== -1) {
            setActiveTabIndex(existingTabIndex);
            router.push("/patient-consultation");
          } else {
            addTab({
              name: row.original.patientName,
              id: row.original.admissionId,
              patientId: row.original.patientId,
              consultationType: "ipd",
              admissionId: row.original.admissionId,
            });
            router.push("/patient-consultation");
          }
          setTimeout(() => setProcessingAdmissionId(null), 2500);
        };

        const handleDownloadDischargePdf = async (admissionId: string) => {
          setIsGeneratingPDF(admissionId);
          try {
            const response = await fetcher(
              { path: "/user/get-discharge-summary-data", shouldShowLoader: true },
              {
                json: {
                  patientId: row.original.patientId,
                  admissionId: admissionId,
                },
              }
            );

            let base64Pdf: string | undefined;
            if (response?.pdfBase64) base64Pdf = response.pdfBase64;
            else if (response?.data?.pdfBase64) base64Pdf = response.data.pdfBase64;
            else if (response?.data?.base64Pdf) base64Pdf = response.data.base64Pdf;

            if (!base64Pdf || typeof base64Pdf !== "string" || base64Pdf.length < 500) {
              throw new Error("Invalid or missing PDF data from server");
            }

            const cleanBase64 = base64Pdf
              .trim()
              .replace(/\s+/g, "")
              .replace(/-/g, "+")
              .replace(/_/g, "/");
            let paddedBase64 = cleanBase64;
            while (paddedBase64.length % 4 !== 0) {
              paddedBase64 += "=";
            }
            if (!/^[A-Za-z0-9+/=]+$/.test(paddedBase64)) {
              throw new Error("Base64 contains invalid characters");
            }

            const byteCharacters = atob(paddedBase64);
            const byteNumbers = new Uint8Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const blob = new Blob([byteNumbers], { type: "application/pdf" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            const fileName =
              response?.fileName ||
              response?.data?.fileName ||
              `discharge_summary_${admissionId}_${new Date().toISOString().split("T")[0]}.pdf`;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            toast.success("Discharge summary downloaded successfully!");
          } catch (error: any) {
            console.error("Discharge PDF download failed:", error);
            toast.error(
              error.message?.includes("invalid")
                ? "Failed to generate discharge PDF: Invalid format"
                : "Failed to download discharge summary. Please try again."
            );
          } finally {
            setIsGeneratingPDF(null);
          }
        };

        return (
          <div className="flex items-center gap-2">
            {isDraft && (
              <Button
                size="sm"
                colorScheme="orange"
                variant="outline"
                leftIcon={<FiEdit2 />}
                fontWeight="medium"
                onClick={() => {
                  setEditAdmission(row.original);
                  addPatientDisc.onOpen();
                }}
              >
                Edit Admission
              </Button>
            )}
            {isAdmitted && (user?.roles === ROLE.DOCTOR || user?.roles === ROLE.NURSE) && (
              <Button
                size="sm"
                colorScheme="blue"
                variant={isAlreadyOpen ? "ghost" : "outline"}
                isDisabled={isAlreadyOpen || isProcessing}
                isLoading={isProcessing}
                loadingText="Opening..."
                opacity={isAlreadyOpen || isProcessing ? 0.6 : 1}
                title={isAlreadyOpen ? "Already open in consultation tabs" : undefined}
                leftIcon={<FiFileText />}
                fontWeight="medium"
                onClick={handleWriteConsultNote}
              >
                {isAlreadyOpen ? "Already Open" : "Consult Note"}
              </Button>
            )}
            {isDischarged && (
              <Button
                size="sm"
                colorScheme="purple"
                variant="solid"
                leftIcon={<FiDownload />}
                fontWeight="medium"
                isLoading={isGeneratingPDF === String(row.original.admissionId)}
                loadingText="Generating..."
                onClick={() => handleDownloadDischargePdf(String(row.original.admissionId))}
              >
                Download PDF
              </Button>
            )}
          </div>
        );
      },
    }),
  ];

  const onSave = () => {
    tableState.refetchCurrentPage();
    addPatientDisc.onClose();
    setEditAdmission(null);
  };

  const handleVitalsSaved = () => {
    tableState.refetchCurrentPage();
    vitalsDisc.onClose();
    setSelectedAdmission(null);
  };

  const handleEmarSaved = () => {
    tableState.refetchCurrentPage();
    emarDisc.onClose();
    setSelectedAdmission(null);
  };

  const handleLabReportSaved = () => {
    tableState.refetchCurrentPage();
    labReportDisc.onClose();
    setSelectedAdmission(null);
  };

  const isDoctor = user?.roles === ROLE.DOCTOR;
  const isNurse = user?.roles === ROLE.NURSE;
  const isReceptionist = user?.roles === ROLE.RECEPTIONIST;
  const isMedicalStaff = isDoctor || isNurse;

  return (
    <div className="w-full h-full bg-gray-50">
      <OmniTable title="Admissions" columns={columns} state={tableState} canSearch>
        <HStack spacing={4} align="start" flexWrap="wrap">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          {user?.roles === ROLE.RECEPTIONIST && (
            <Button
              colorScheme="teal"
              variant="outline"
              onClick={() => {
                setEditAdmission(null);
                addPatientDisc.onOpen();
              }}
            >
              Book Admission
            </Button>
          )}
          {isMedicalStaff && (
            <Button
              colorScheme="purple"
              variant="outline"
              onClick={() => {
                takingCareDisc.onOpen();
              }}
            >
              Start Round
            </Button>
          )}
          <HStack bg="gray.100" p={1} borderRadius="md" spacing={1} flexWrap="wrap">
            {isMedicalStaff && (
              <Button
                size="sm"
                variant={status === "ADMITTED" ? "solid" : "ghost"}
                colorScheme={status === "ADMITTED" ? "green" : "gray"}
                onClick={() => {
                  setStatus("ADMITTED");
                }}
              >
                Admitted
              </Button>
            )}
            <Button
              size="sm"
              variant={status === "DISCHARGED" ? "solid" : "ghost"}
              colorScheme={status === "DISCHARGED" ? "blue" : "gray"}
              onClick={() => {
                setStatus("DISCHARGED");
              }}
            >
              Discharged
            </Button>
            {isReceptionist && (
              <>
                <Button
                  size="sm"
                  variant={status === "ALL" ? "solid" : "ghost"}
                  colorScheme={status === "ALL" ? "teal" : "gray"}
                  onClick={() => {
                    setStatus("ALL");
                    setShowOnlyMyCare(false);
                  }}
                >
                  ALL
                </Button>
                <Button
                  size="sm"
                  variant={status === "DRAFT" ? "solid" : "ghost"}
                  colorScheme={status === "DRAFT" ? "orange" : "gray"}
                  onClick={() => {
                    setStatus("DRAFT");
                    setShowOnlyMyCare(false);
                  }}
                >
                  DRAFT
                </Button>
              </>
            )}
          </HStack>
        </HStack>
      </OmniTable>

      <Modal isOpen={addPatientDisc.isOpen} onClose={addPatientDisc.onClose} size="6xl" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            {editAdmission ? "Edit Admission" : "New Patient Admission"}
          </ModalHeader>
          <ModalCloseButton
            onClick={() => {
              addPatientDisc.onClose();
              setEditAdmission(null);
            }}
          />
          <ModalBody pb={6}>
            <AddAdmission
              data={editAdmission}
              onClose={() => {
                addPatientDisc.onClose();
                setEditAdmission(null);
              }}
              onSave={onSave}
            />
          </ModalBody>
        </ModalContent>
      </Modal>

      {selectedAdmission && (
        <AddIpdVitals
          isOpen={vitalsDisc.isOpen}
          onClose={() => {
            vitalsDisc.onClose();
            setSelectedAdmission(null);
          }}
          patientId={selectedAdmission.patientId}
          admissionId={selectedAdmission.admissionId}
          onSave={handleVitalsSaved}
          autoFillLatest={true}
        />
      )}
      {selectedAdmission && (
        <AddIpdEmar
          isOpen={emarDisc.isOpen}
          onClose={() => {
            emarDisc.onClose();
            setSelectedAdmission(null);
          }}
          patientId={selectedAdmission.patientId}
          admissionId={selectedAdmission.admissionId}
          onSave={handleEmarSaved}
        />
      )}
      {selectedAdmission && (
        <AddIpdLabReport
          isOpen={labReportDisc.isOpen}
          onClose={() => {
            labReportDisc.onClose();
            setSelectedAdmission(null);
          }}
          patientId={selectedAdmission.patientId}
          admissionId={selectedAdmission.admissionId}
          onSave={handleLabReportSaved}
        />
      )}
      <AddTakingCare
        isOpen={takingCareDisc.isOpen}
        onClose={takingCareDisc.onClose}
        onSave={() => {
          tableState.refetchCurrentPage();
          takingCareDisc.onClose();
        }}
      />
    </div>
  );
};

export default AdmissionPage;