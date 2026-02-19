import React, { useState, useEffect } from "react";
import OmniTable from "@/components/OmniTable";
import DateRangeFilter, { DateRangeValue } from "@/components/common/DateRangeFilter";
import {
  Button,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  useDisclosure,
  Select,
  Text,
  Badge,
  Tooltip,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { FiUpload, FiEdit2, FiX } from "react-icons/fi";
import { FileText, Eye, Download, Trash2 } from "lucide-react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import ReactSelect from 'react-select';

const cols = createColumnHelper<any>();

interface Investigation {
  id: number;
  name: string;
  code?: string;
  isAlreadyUploaded?: boolean;
}

const LabListPage = () => {
  const [status, setStatus] = useState<"PENDING" | "SAMPLE_COLLECTED" | "COMPLETED" | "CANCELLED">("PENDING");
  const [consultationType, setConsultationType] = useState<"opd" | "ipd" | "">("opd");
  const [dateRange, setDateRange] = useState<DateRangeValue>({ startDate: null, endDate: null });

  // Update Status Modal State
  const [selectedLabTest, setSelectedLabTest] = useState<any>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const updateStatusDisc = useDisclosure();

  // Upload Document Modal State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedInvestigations, setSelectedInvestigations] = useState<number[]>([]);
  const [selectedInvestigationOptions, setSelectedInvestigationOptions] = useState<any[]>([]);
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);
  const uploadDocumentDisc = useDisclosure();

  // View Document Modal State
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewFileUrl, setViewFileUrl] = useState("");
  const [viewFileName, setViewFileName] = useState("");
  const [viewFileType, setViewFileType] = useState("");

  const [isLoading, setIsLoading] = useState(false);

  const tableState = useOmniTable({
    apiPath: "/lab/get-lab-list",
    initialSort: { column: "createdAt", direction: 1 },
  });

  useEffect(() => {
    tableState.setApiParams((prev) => ({
      ...prev,
      status,
      consultationType: consultationType || null,
      fromDate: dateRange.startDate
        ? dateRange.startDate.toISOString().split("T")[0]
        : null,
      toDate: dateRange.endDate
        ? dateRange.endDate.toISOString().split("T")[0]
        : null,
    }));
  }, [status, consultationType, dateRange]);

  const columns = [
    cols.accessor("patientName", {
      header: "Patient Details",
      size: 260,
      minSize: 240,
      enableResizing: true,
      enableSorting: true,
      cell: ({ row }: any) => {
        const getInitials = (name: string) =>
          name.split(" ").map((w) => w.charAt(0).toUpperCase()).join("").substring(0, 2);

        return (
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
              {getInitials(row.original.patientName || "NA")}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-gray-800">
                {row.original.patientName || "-"}
              </span>
              <div className="flex items-center gap-1.5 text-sm text-gray-600">
                <span>ID: {row.original.patientId}</span>
              </div>
            </div>
          </div>
        );
      },
    }),
    cols.accessor("consultationType", {
      header: "Consultation Type",
      size: 150,
      enableSorting: true,
      cell: ({ row }: any) => (
        <Badge colorScheme={row.original.consultationType === "ipd" ? "purple" : "green"}>
          {row.original.consultationType?.toUpperCase() || "OPD"}
        </Badge>
      ),
    }),
    cols.accessor("status", {
      header: "Status",
      size: 150,
      enableSorting: true,
      cell: ({ row }: any) => {
        const statusColors: any = {
          PENDING: "yellow",
          SAMPLE_COLLECTED: "blue",
          COMPLETED: "green",
          CANCELLED: "red",
        };
        const statusLabels: any = {
          PENDING: "Pending",
          SAMPLE_COLLECTED: "Request Accepted",
          COMPLETED: "Completed",
          CANCELLED: "Cancelled",
        };
        return (
          <Badge colorScheme={statusColors[row.original.status] || "gray"}>
            {statusLabels[row.original.status] || row.original.status}
          </Badge>
        );
      },
    }),
    cols.accessor("createdAt", {
      header: "Created Date",
      size: 150,
      enableSorting: true,
      cell: ({ row }: any) => (
        <span className="text-sm font-medium">
          {row.original.createdAt
            ? new Date(row.original.createdAt).toLocaleDateString()
            : "-"}
        </span>
      ),
    }),
    cols.display({
      header: "Action",
      size: 200,
      enableSorting: false,
      cell: ({ row }: any) => {
        const currentStatus = row.original.status;
        const canUpload = currentStatus === "SAMPLE_COLLECTED" || currentStatus === "COMPLETED";

        const handleUpdateStatus = () => {
          setSelectedLabTest(row.original);
          setNewStatus(row.original.status || "PENDING");
          updateStatusDisc.onOpen();
        };

        const handleUploadDocument = async () => {
          if (!canUpload) {
            toast.warning("Documents can only be uploaded when status is 'Sample Collected' or 'Completed'");
            return;
          }

          setSelectedLabTest(row.original);
          setSelectedFiles([]);
          setSelectedInvestigations([]);
          setSelectedInvestigationOptions([]);
          setUploadedDocs([]);
          setInvestigations([]);

          try {
            const formData = new FormData();
            formData.append(
              "data",
              JSON.stringify({
                labTestId: row.original.id,
              })
            );

            const response = await fetcher(
              { path: "/lab/get-lab-test-investigations" },
              { body: formData, }
            );

            if (response?.success && response.data) {
              setInvestigations(response.data);
            }

            // Fetch existing uploaded documents
            const docsFormData = new FormData();
            docsFormData.append(
              "data",
              JSON.stringify({
                labTestId: row.original.id,
              })
            );

            const docsResponse = await fetcher(
              { path: "/lab/get-uploaded-documents" },
              { body: docsFormData, }
            );

            if (docsResponse?.data) {
              setUploadedDocs(docsResponse.data);
            }
          } catch (error) {
            console.error("Failed to fetch investigations:", error);
          }

          uploadDocumentDisc.onOpen();
        };

        return (
          <HStack spacing={2}>
            <Button
              size="sm"
              colorScheme="blue"
              variant="outline"
              leftIcon={<FiEdit2 />}
              onClick={handleUpdateStatus}
            >
              Update Status
            </Button>
            <Tooltip
              label={!canUpload ? "Status must be 'Sample Collected' or 'Completed' to upload" : ""}
              hasArrow
            >
              <Button
                size="sm"
                colorScheme="teal"
                variant="outline"
                leftIcon={<FiUpload />}
                onClick={handleUploadDocument}
                isDisabled={!canUpload}
                opacity={!canUpload ? 0.5 : 1}
              >
                Upload
              </Button>
            </Tooltip>
          </HStack>
        );
      },
    }),
  ];

  const handleStatusUpdate = async () => {
    if (!selectedLabTest || !newStatus) return;

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append(
        "data",
        JSON.stringify({
          labTestId: selectedLabTest.id,
          status: newStatus,
        })
      );

      const response = await fetcher(
        { path: "/lab/update-status" },
        { body: formData, }
      );

      if (response?.success) {
        toast.success("Status updated successfully");
        tableState.refetchCurrentPage();
        updateStatusDisc.onClose();
        setSelectedLabTest(null);
      } else {
        toast.error(response?.message || "Failed to update status");
      }
    } catch (error) {
      toast.error("An error occurred while updating status");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    const invalidFiles = files.filter(f => !allowedTypes.includes(f.type));

    if (invalidFiles.length > 0) {
      toast.error("Only JPEG, PNG, JPG, PDF allowed");
      return;
    }

    const oversizedFiles = files.filter(f => f.size > 10 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      toast.error("Max 10MB per file");
      return;
    }

    setSelectedFiles(files);
  };

  const removeFileFromQueue = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const deleteUploadedDocument = async (docId: number, investigationIds: string) => {
    if (!confirm("Delete this document? The associated investigations will become available for upload again.")) return;

    try {
      const formData = new FormData();
      formData.append(
        "data",
        JSON.stringify({
          documentIds: [docId],
        })
      );

      const response = await fetcher(
        { path: "/lab/inactive-uploaded-lab-tests" },
        { body: formData, }
      );

      if (response?.success) {
        toast.success("Document deleted");

        setUploadedDocs(prev => prev.filter(doc => doc.id !== docId));

        if (investigationIds && investigationIds !== "[]") {
          try {
            const deletedIds: number[] = JSON.parse(investigationIds);
            setInvestigations(prev => prev.map(inv =>
              deletedIds.includes(inv.id)
                ? { ...inv, isAlreadyUploaded: false }
                : inv
            ));
          } catch (e) {
            console.error("Error parsing investigation IDs:", e);
          }
        }
      } else {
        toast.error(response?.message || "Failed to delete");
      }
    } catch (error) {
      console.error("Error deleting document:", error);
      toast.error("Failed to delete");
    }
  };

  const viewDocument = (fileUrl: string, filename: string, mimeType: string) => {
    setViewFileUrl(fileUrl);
    setViewFileName(filename);
    setViewFileType(mimeType);
    setViewModalOpen(true);
  };

  const downloadDocument = (fileUrl: string, filename: string) => {
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = filename;
    link.setAttribute('download', filename);
    link.click();
  };
  const handleDocumentUpload = async () => {
    if (!selectedLabTest || selectedFiles.length === 0) {
      toast.error("Please select at least one file");
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();

      // Get available (non-uploaded) investigations if none selected
      const availableInvestigations = investigations.filter(inv => !inv.isAlreadyUploaded);
      const investigationIdsToSend = selectedInvestigations.length > 0
        ? selectedInvestigations
        : availableInvestigations.map(inv => inv.id);

      if (investigationIdsToSend.length === 0) {
        toast.error("No investigations available to upload. All investigations already have documents.");
        setIsLoading(false);
        return;
      }

      formData.append(
        "data",
        JSON.stringify({
          labTestId: selectedLabTest.id,
          investigationIds: investigationIdsToSend,
        })
      );

      selectedFiles.forEach((file) => {
        formData.append("files", file);
      });

      const response = await fetcher(
        { path: "/lab/upload-lab-tests" },
        { body: formData, }
      );

      if (response?.success) {
        toast.success(`${selectedFiles.length} document(s) uploaded successfully`);

        if (response.uploaded && Array.isArray(response.uploaded)) {
          setUploadedDocs(prev => [...prev, ...response.uploaded]);

          // Mark uploaded investigations as uploaded
          setInvestigations(prev => prev.map(inv =>
            investigationIdsToSend.includes(inv.id)
              ? { ...inv, isAlreadyUploaded: true }
              : inv
          ));
        }

        setSelectedFiles([]);
        setSelectedInvestigations([]);
        setSelectedInvestigationOptions([]);
        tableState.refetchCurrentPage();
      } else {
        toast.error(response?.message || "Failed to upload documents");
      }
    } catch (error) {
      toast.error("An error occurred while uploading documents");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter available investigations (not uploaded)
  const availableInvestigations = investigations.filter(inv => !inv.isAlreadyUploaded);
  const uploadedInvestigationsCount = investigations.filter(inv => inv.isAlreadyUploaded).length;

  return (
    <div className="w-full h-full">
      <OmniTable title="Lab Tests" columns={columns} state={tableState} canSearch>
        <HStack spacing={{ base: 2, md: 4 }} align="start" flexWrap="wrap">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />

          <Select
            size={{ base: "sm", md: "md" }}
            width="150px"
            value={consultationType}
            onChange={(e) => setConsultationType(e.target.value as any)}
          >
            <option value="">All Types</option>
            <option value="opd">OPD</option>
            <option value="ipd">IPD</option>
          </Select>

          <HStack
            bg="gray.100"
            p={1}
            borderRadius="md"
            spacing={1}
            flexWrap={{ base: "wrap", sm: "nowrap" }}
          >
            <Button
              size="sm"
              variant={status === "PENDING" ? "solid" : "ghost"}
              colorScheme={status === "PENDING" ? "yellow" : "gray"}
              onClick={() => setStatus("PENDING")}
            >
              Pending
            </Button>
            <Button
              size="sm"
              variant={status === "SAMPLE_COLLECTED" ? "solid" : "ghost"}
              colorScheme={status === "SAMPLE_COLLECTED" ? "blue" : "gray"}
              onClick={() => setStatus("SAMPLE_COLLECTED")}
            >
              Samples Collection
            </Button>
            <Button
              size="sm"
              variant={status === "COMPLETED" ? "solid" : "ghost"}
              colorScheme={status === "COMPLETED" ? "green" : "gray"}
              onClick={() => setStatus("COMPLETED")}
            >
              Collected Samples
            </Button>
            <Button
              size="sm"
              variant={status === "CANCELLED" ? "solid" : "ghost"}
              colorScheme={status === "CANCELLED" ? "red" : "gray"}
              onClick={() => setStatus("CANCELLED")}
            >
              Cancelled
            </Button>
          </HStack>
        </HStack>
      </OmniTable>

      {/* Update Status Modal */}
      <Modal isOpen={updateStatusDisc.isOpen} onClose={updateStatusDisc.onClose} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader className="text-sm font-semibold">Update Lab Test Status</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <div className="space-y-3">
              <Text className="text-sm">
                <strong>Patient:</strong> {selectedLabTest?.patientName}
              </Text>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Status <span className="text-red-500">*</span>
                </label>
                <Select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  size="sm"
                  className="text-sm"
                >
                  <option value="PENDING" disabled={selectedLabTest?.status === "COMPLETED"}>
                    Pending
                  </option>
                  <option value="SAMPLE_COLLECTED" disabled={selectedLabTest?.status === "COMPLETED"}>
                    Accept Request
                  </option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </Select>
                {selectedLabTest?.status === "COMPLETED" && (
                  <Text fontSize="xs" color="orange.600" mt={1}>
                    From COMPLETED status, you can only change to CANCELLED
                  </Text>
                )}
              </div>
            </div>
          </ModalBody>
          <ModalFooter className="gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={updateStatusDisc.onClose}
              isDisabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              colorScheme="blue"
              onClick={handleStatusUpdate}
              isLoading={isLoading}
              loadingText="Updating..."
            >
              Update
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Upload Document Modal */}
      <Modal
        isOpen={uploadDocumentDisc.isOpen}
        onClose={uploadDocumentDisc.onClose}
        size="2xl"
        isCentered
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader className="text-sm font-semibold">Upload Lab Test Documents</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <div className="space-y-3">
              <Text className="text-sm">
                <strong>Patient:</strong> {selectedLabTest?.patientName}
              </Text>

              {/* Investigation Selection Info */}
              {investigations.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded p-2 text-xs">
                  <Text className="font-medium text-blue-900">
                    Total Investigations: {investigations.length} |
                    Already Uploaded: {uploadedInvestigationsCount} |
                    Available: {availableInvestigations.length}
                  </Text>
                </div>
              )}

              {/* Investigation Multi-Select - Only show available ones */}
              {availableInvestigations.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Select Investigations
                    <span className="text-gray-500 ml-1">(Leave empty to select all available)</span>
                  </label>
                  <ReactSelect
                    isMulti
                    isClearable
                    options={availableInvestigations.map((inv: Investigation) => ({
                      value: inv.id,
                      label: `${inv.name}${inv.code ? ` (${inv.code})` : ''}`,
                    }))}
                    value={selectedInvestigationOptions}
                    onChange={(selected) => {
                      setSelectedInvestigationOptions(selected || []);
                      setSelectedInvestigations((selected || []).map((s: any) => s.value));
                    }}
                    placeholder="Select investigations or leave empty for all available..."
                    className="text-sm"
                    styles={{
                      control: (base) => ({
                        ...base,
                        minHeight: '32px',
                        fontSize: '0.875rem',
                        borderColor: '#d1d5db',
                      }),
                      option: (base) => ({
                        ...base,
                        fontSize: '0.875rem',
                      }),
                      multiValue: (base) => ({
                        ...base,
                        backgroundColor: '#e0f2fe',
                      }),
                      multiValueLabel: (base) => ({
                        ...base,
                        color: '#0c4a6e',
                        fontSize: '0.75rem',
                      }),
                    }}
                  />
                  {selectedInvestigations.length > 0 ? (
                    <Text className="text-xs text-teal-600 mt-1">
                      {selectedInvestigations.length} investigation(s) selected
                    </Text>
                  ) : (
                    <Text className="text-xs text-blue-600 mt-1">
                      All {availableInvestigations.length} available investigation(s) will be included
                    </Text>
                  )}
                </div>
              )}

              {/* Show message if all uploaded */}
              {investigations.length > 0 && availableInvestigations.length === 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm">
                  <Text className="font-medium text-yellow-900">
                    All investigations already have uploaded documents.
                    Delete existing documents to upload new ones.
                  </Text>
                </div>
              )}

              {/* Upload Section */}
              <div className="bg-gray-50 border border-gray-200 rounded p-3">
                <div className="mb-2">
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/jpg,application/pdf"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    id="lab-file-upload"
                    disabled={availableInvestigations.length === 0}
                  />
                  <p className="mt-1 text-xs text-gray-500">JPEG, PNG, JPG, PDF. Max 10MB per file</p>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-gray-700">To upload ({selectedFiles.length}):</p>
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-1 bg-white border border-gray-200 rounded text-xs">
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <FileText className="w-3 h-3 text-blue-600 flex-shrink-0" />
                          <span className="truncate">{file.name}</span>
                          <span className="text-gray-500">({(file.size / 1024).toFixed(1)}KB)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFileFromQueue(index)}
                          className="text-red-600 hover:text-red-800 ml-1"
                        >
                          <FiX className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Uploaded Documents */}
              {uploadedDocs.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-900 mb-1">Already Uploaded ({uploadedDocs.length})</p>
                  <div className="grid grid-cols-1 gap-1">
                    {uploadedDocs.map((doc) => {
                      const docInvestigationIds = doc.investigationIds
                        ? JSON.parse(doc.investigationIds)
                        : [];

                      return (
                        <div key={doc.id} className="flex items-center justify-between p-1.5 bg-white border border-gray-200 rounded hover:shadow text-xs">
                          <div className="flex items-center gap-1 flex-1 min-w-0">
                            <FileText className="w-3 h-3 text-blue-600 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <Text mb={0} className="font-medium truncate">{doc.filename}</Text>
                              <Text mb={0} className="text-xs text-gray-500">
                                {(doc.fileSize / 1024).toFixed(1)}KB
                                {docInvestigationIds.length > 0 && (
                                  <span className="text-teal-600"> • {docInvestigationIds.length} investigation(s)</span>
                                )}
                              </Text>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 ml-1">
                            {/* <button
                              type="button"
                              onClick={() => viewDocument(doc.fileUrl, doc.filename, doc.mimeType)}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                              title="View"
                            >
                              <Eye className="w-3 h-3" />
                            </button> */}
                            <button
                              type="button"
                              onClick={() => downloadDocument(doc.fileUrl, doc.filename)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="Download"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteUploadedDocument(doc.id, doc.investigationIds)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="Delete (will make investigations available again)"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </ModalBody>
          <ModalFooter className="gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={uploadDocumentDisc.onClose}
              isDisabled={isLoading}
            >
              Close
            </Button>
            <Button
              size="sm"
              colorScheme="teal"
              onClick={handleDocumentUpload}
              isDisabled={selectedFiles.length === 0 || availableInvestigations.length === 0}
              isLoading={isLoading}
              loadingText="Uploading..."
            >
              Upload
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* View Document Modal */}
      {viewModalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setViewModalOpen(false)}
          style={{ zIndex: 9999 }} // Add this line

        >
          <div
            className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900 truncate">
                {viewFileName}
              </h3>
              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4">
              {viewFileType?.startsWith('image/') ? (
                <img
                  src={viewFileUrl}
                  alt={viewFileName}
                  className="max-w-full h-auto mx-auto"
                />
              ) : viewFileType === 'application/pdf' ? (
                <iframe
                  src={viewFileUrl}
                  className="w-full h-[70vh] border-0"
                  title={viewFileName}
                />
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-4">Preview not available for this file type</p>
                  <Button
                    size="sm"
                    colorScheme="blue"
                    onClick={() => downloadDocument(viewFileUrl, viewFileName)}
                  >
                    Download File
                  </Button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 p-4 border-t">
              <Button
                size="sm"
                colorScheme="green"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() => downloadDocument(viewFileUrl, viewFileName)}
              >
                Download
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setViewModalOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LabListPage;