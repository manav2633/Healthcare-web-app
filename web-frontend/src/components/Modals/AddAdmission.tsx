import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Grid,
  GridItem,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Select,
  Textarea,
  useDisclosure,
  Flex,
  Badge,
  Spinner,
  Text,
  Stack,
} from "@chakra-ui/react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AsyncSelect from "react-select/async";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import PatientForm from "@/components/PatientForm";
import {
  User,
  Briefcase,
  Home,
  Activity,
  CreditCard,
  Shield,
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
} from "lucide-react";

// Schemas
const insuranceItemSchema = z.object({
  id: z.number().optional(),
  insuranceProviderName: z.string().min(1, "Provider required"),
  policyNumber: z.string().min(1, "Policy # required"),
  policyHolderName: z.string().min(1, "Holder required"),
  billingType: z.string().default("INSURANCE"),
  insuranceCoveredAmount: z.string().min(1, "Amount required"),
});

const paymentSchema = z.object({
  id: z.string().optional(),
  paymentDate: z.string().min(1, "Date required"),
  amount: z.string().min(1, "Amount required"),
  paymentMethod: z.enum(["CASH", "CARD", "UPI", "INSURANCE", "OTHER"]),
  insuranceId: z.string().optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
});

const admissionSchema = z.object({
  id: z.number().optional(),
  patientId: z.number().min(1, "Patient required"),
  doctorId: z.number().min(1, "Doctor required"),
  wardId: z.number().min(1, "Ward required"),
  roomId: z.number().min(1, "Room required"),
  bedId: z.number().min(1, "Bed required"),
  admissionDate: z.string().min(1, "Admission date required"),
  expectedDischargeDate: z.string().min(1, "Discharge date required"),
  admissionType: z.string().min(1, "Type required"),
  admissionReason: z.string().min(1, "Reason required"),
  admissionNotes: z.string().optional(),
  isSubmitted: z.boolean().optional(),
  ipdPayments: z.array(paymentSchema).optional(),
  vitals: z
    .object({
      bp: z.string().regex(/^\d{2,3}\/\d{2,3}$/, "Invalid BP").optional().or(z.literal("")),
      pulseRate: z.string().regex(/^\d{1,3}$/, "Invalid pulse").optional().or(z.literal("")),
      spo2: z.string().regex(/^\d{1,3}$/, "Invalid SpO₂").optional().or(z.literal("")),
      weight: z.string().regex(/^\d{1,3}(\.\d{1})?$/, "Invalid weight").optional().or(z.literal("")),
      temperature: z.string().regex(/^\d{2}(\.\d{1})?$/, "Invalid temp").optional().or(z.literal("")),
      respiratoryRate: z.string().regex(/^\d{1,2}$/, "Invalid RR").optional().or(z.literal("")),
      rbs: z.string().regex(/^\d{1,3}$/, "Invalid RBS").optional().or(z.literal("")),
      height: z.string().regex(/^\d{1,3}$/, "Invalid height").optional().or(z.literal("")),
    })
    .optional(),
});

type AdmissionFormData = z.infer<typeof admissionSchema>;
type InsuranceData = z.infer<typeof insuranceItemSchema>;

interface Props {
  data?: any;
  onClose: () => void;
  onSave: () => void;
}

const ADD_NEW_OPTION = [{ label: "No options. Add new?", value: -1 }];

export default function AddAdmission({ data, onClose, onSave }: Props) {
  const editPatientModal = useDisclosure();
  const [showInsuranceSection, setShowInsuranceSection] = useState(false);
  const [showPaymentsSection, setShowPaymentsSection] = useState(false);
  const [showVitalsSection, setShowVitalsSection] = useState(false);

  // Selection States
  const [selectedPatient, setSelectedPatient] = useState<any>(
    data?.patientId
      ? { value: data.patientId, label: `${data.patientName} ${data.patientLastName || ""}` }
      : null
  );
  const [selectedDoctor, setSelectedDoctor] = useState<any>(
    data?.doctorId
      ? { value: data.doctorId, label: `${data.doctorName} ${data.doctorLastName || ""}` }
      : null
  );
  const [selectedWard, setSelectedWard] = useState<any>(
    data ? { value: data.wardId, label: `${data.wardName} (${data.wardType})` } : null
  );
  const [selectedRoom, setSelectedRoom] = useState<any>(
    data ? { value: data.roomId, label: `Room ${data.roomNumber}` } : null
  );
  const [selectedBed, setSelectedBed] = useState<any>(
    data ? { value: data.bedId, label: `Bed ${data.bedNumber}` } : null
  );

  // Patient Data States
  const [patientDetails, setPatientDetails] = useState<any>(null);
  const [loadingPatient, setLoadingPatient] = useState(false);

  // Insurance States
  const [patientInsurance, setPatientInsurance] = useState<any[]>([]);
  const [loadingInsurance, setLoadingInsurance] = useState(false);
  const [editingInsurance, setEditingInsurance] = useState<any>(null);
  const [newInsurance, setNewInsurance] = useState<Partial<InsuranceData>>({
    insuranceProviderName: "",
    policyNumber: "",
    policyHolderName: "",
    billingType: "INSURANCE",
    insuranceCoveredAmount: "",
  });

  // Helper Functions
  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const calculateExpectedDischargeDate = (admissionDate: string) => {
    if (!admissionDate) return "";
    const admission = new Date(admissionDate);
    const discharge = new Date(admission);
    discharge.setDate(discharge.getDate() + 3);
    discharge.setMinutes(discharge.getMinutes() - discharge.getTimezoneOffset());
    return discharge.toISOString().slice(0, 16);
  };

  const defaultAdmissionDate = data?.admissionDate
    ? new Date(data.admissionDate).toISOString().slice(0, 16)
    : getCurrentDateTime();

  // Form Setup
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
    reset,
  } = useForm<AdmissionFormData>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      id: data?.admissionId,
      patientId: data?.patientId || 0,
      doctorId: data?.doctorId || 0,
      wardId: data?.wardId || 0,
      roomId: data?.roomId || 0,
      bedId: data?.bedId || 0,
      admissionDate: defaultAdmissionDate,
      expectedDischargeDate: data?.expectedDischargeDate
        ? new Date(data.expectedDischargeDate).toISOString().slice(0, 16)
        : calculateExpectedDischargeDate(defaultAdmissionDate),
      admissionType: data?.admissionType || "",
      admissionReason: data?.admissionReason || "",
      admissionNotes: data?.admissionNotes || "",
      vitals: data?.vitals || {},
      ipdPayments: data?.ipdPayments ? JSON.parse(data.ipdPayments) : [],
      isSubmitted: false,
    },
  });

  // Field Array for Payments
  const {
    fields: paymentFields,
    append: appendPayment,
    remove: removePayment,
  } = useFieldArray({
    control,
    name: "ipdPayments",
  });

  // Watch Values
  const wardId = watch("wardId");
  const roomId = watch("roomId");
  const admissionDate = watch("admissionDate");

  // Effects
  useEffect(() => {
    if (admissionDate) {
      setValue("expectedDischargeDate", calculateExpectedDischargeDate(admissionDate));
    }
  }, [admissionDate, setValue]);

  useEffect(() => {
    if (selectedPatient?.value && selectedPatient.value > 0) {
      loadPatientDetails(selectedPatient.value);
      loadPatientInsurance(selectedPatient.value);
    } else {
      setPatientDetails(null);
      setPatientInsurance([]);
    }
  }, [selectedPatient]);

  // API Calls
  const loadPatientDetails = async (patientId: number) => {
    setLoadingPatient(true);
    try {
      const res = await fetcher(
        { path: "/patients/get-patient-detail" },
        { json: { patientId } }
      );
      if (res?.success && res.data) {
        setPatientDetails(res.data);
      } else {
        setPatientDetails(null);
        toast.error("Failed to load patient");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error loading patient");
      setPatientDetails(null);
    } finally {
      setLoadingPatient(false);
    }
  };

  const loadPatientInsurance = async (patientId: number) => {
    setLoadingInsurance(true);
    try {
      const res = await fetcher(
        { path: "/patients/get-patient-insurance" },
        { json: { patientId } }
      );
      if (res?.success && res.data) {
        setPatientInsurance(res.data);
      } else {
        setPatientInsurance([]);
      }
    } catch (err) {
      console.error(err);
      setPatientInsurance([]);
    } finally {
      setLoadingInsurance(false);
    }
  };

  const handleAddInsurance = async () => {
    if (!selectedPatient?.value) {
      toast.error("Select patient first");
      return;
    }
    if (
      !newInsurance.insuranceProviderName ||
      !newInsurance.policyNumber ||
      !newInsurance.policyHolderName ||
      !newInsurance.insuranceCoveredAmount
    ) {
      toast.error("Fill all insurance fields");
      return;
    }
    try {
      const res = await fetcher(
        { path: "/patients/add-patient-insurance" },
        {
          json: {
            patientId: selectedPatient.value,
            insuranceProviderName: newInsurance.insuranceProviderName,
            policyNumber: newInsurance.policyNumber,
            policyHolderName: newInsurance.policyHolderName,
            billingType: newInsurance.billingType || "INSURANCE",
            insuranceCoveredAmount: newInsurance.insuranceCoveredAmount,
          },
        }
      );
      if (res?.success) {
        toast.success("Insurance added");
        setNewInsurance({
          insuranceProviderName: "",
          policyNumber: "",
          policyHolderName: "",
          billingType: "INSURANCE",
          insuranceCoveredAmount: "",
        });
        await loadPatientInsurance(selectedPatient.value);
      } else {
        throw new Error(res.message || "Failed");
      }
    } catch (error: any) {
      toast.error(error.message || "Error adding insurance");
    }
  };

  const handleUpdateInsurance = async (ins: any) => {
    try {
      const res = await fetcher(
        { path: "/patients/update-patient-insurance" },
        {
          json: {
            insuranceId: ins.id,
            insuranceProviderName: ins.insuranceProviderName,
            policyNumber: ins.policyNumber,
            policyHolderName: ins.policyHolderName,
            billingType: ins.billingType,
            insuranceCoveredAmount: ins.insuranceCoveredAmount,
          },
        }
      );
      if (res?.success) {
        toast.success("Insurance updated");
        setEditingInsurance(null);
        await loadPatientInsurance(selectedPatient.value);
      } else {
        throw new Error(res.message || "Failed");
      }
    } catch (error: any) {
      toast.error(error.message || "Error updating");
    }
  };

  const handleDeleteInsurance = async (insuranceId: number) => {
    if (!window.confirm("Deactivate this insurance?")) return;
    try {
      const res = await fetcher(
        { path: "/patients/update-patient-insurance" },
        { json: { insuranceId, isActive: false } }
      );
      if (res?.success) {
        toast.success("Insurance deactivated");
        await loadPatientInsurance(selectedPatient.value);
      } else {
        throw new Error(res.message || "Failed");
      }
    } catch (error: any) {
      toast.error(error.message || "Error deactivating");
    }
  };

  // Search Functions
  const findPatients = async (inputText: string) => {
    const res = await fetcher({ path: "/user/patients" }, { json: { keywords: inputText } });
    if (res?.success && res.data?.length > 0) {
      return res.data.map((p: any) => ({
        value: p.id,
        label: `${p.first_name} ${p.last_name} | ID: ${p.id} | ${p.gender} | ${p.mobile}`,
      }));
    }
    return ADD_NEW_OPTION;
  };

  const findDoctors = async (inputText: string) => {
    const res = await fetcher({ path: "/user/doctors" }, { json: { keywords: inputText } });
    if (res?.success && res.data?.length > 0) {
      return res.data.map((d: any) => ({
        value: d.id,
        label: `${d.first_name} ${d.last_name}`,
      }));
    }
    return [];
  };

  const findWards = async (inputText: string) => {
    const res = await fetcher({ path: "/admission/wards" }, { json: { keywords: inputText } });
    if (res?.success && res.data?.length > 0) {
      return res.data.map((w: any) => ({
        value: w.id,
        label: `${w.name} (${w.wardType})`,
      }));
    }
    return [];
  };

  const findRooms = async (inputText: string) => {
    if (!wardId) return [];
    const res = await fetcher(
      { path: "/admission/rooms" },
      { json: { wardId, keywords: inputText } }
    );
    if (res?.success && res.data?.length > 0) {
      return res.data.map((r: any) => ({
        value: r.id,
        label: `Room ${r.roomNumber} - ${r.roomType} (${r.occupiedBeds}/${r.totalBeds})`,
        isDisabled: r.isAllOccupied,
      }));
    }
    return [];
  };

  const findBeds = async (inputText: string) => {
    if (!roomId) return [];
    const res = await fetcher(
      { path: "/admission/beds" },
      { json: { roomId, keywords: inputText } }
    );
    if (res?.success && res.data?.length > 0) {
      return res.data.map((b: any) => ({
        value: b.id,
        label: `Bed ${b.bedNumber} (${b.bedType})`,
        isDisabled: b.isOccupied,
      }));
    }
    return [];
  };

  // Change Handlers
  const handlePatientChange = (patient: any) => {
    if (!patient) {
      setSelectedPatient(null);
      setValue("patientId", 0);
      setPatientDetails(null);
      setPatientInsurance([]);
      return;
    }
    if (patient.value === -1) {
      setSelectedPatient(null);
      setValue("patientId", 0);
      editPatientModal.onOpen();
      return;
    }
    setSelectedPatient(patient);
    setValue("patientId", patient.value);
  };

  const handleDoctorChange = (doctor: any) => {
    setSelectedDoctor(doctor);
    setValue("doctorId", doctor?.value || 0);
  };

  const handleWardChange = (ward: any) => {
    setSelectedWard(ward);
    setValue("wardId", ward?.value || 0);
    setSelectedRoom(null);
    setValue("roomId", 0);
    setSelectedBed(null);
    setValue("bedId", 0);
  };

  const handleRoomChange = (room: any) => {
    setSelectedRoom(room);
    setValue("roomId", room?.value || 0);
    setSelectedBed(null);
    setValue("bedId", 0);
  };

  const handleBedChange = (bed: any) => {
    setSelectedBed(bed);
    setValue("bedId", bed?.value || 0);
  };

  const handleAddPayment = () => {
    appendPayment({
      id: Date.now().toString(),
      paymentDate: getCurrentDateTime(),
      amount: "",
      paymentMethod: "CASH",
      insuranceId: undefined,
      transactionId: "",
      notes: "",
    });
    setShowPaymentsSection(true);
  };

  // Form Submission
  const onSubmit = async (formData: AdmissionFormData) => {
    try {
      const requestData = {
        ...formData,
        id: data?.admissionId,
        isSubmitted: formData.isSubmitted ?? true,
        ipdPayments: JSON.stringify(formData.ipdPayments || []),
      };
      console.log("requestData", requestData);
      const response = await fetcher({ path: "/admission/save" }, { json: requestData });
      if (response?.success) {
        toast.success(response.data.isSubmitted ? "Patient admitted" : "Saved as draft");
        reset();
        onClose();
        onSave();
      } else {
        throw new Error(response.message || "Failed");
      }
    } catch (error: any) {
      toast.error(error.message || "Error admitting");
    }
  };

  const onCancel = () => {
    reset();
    onClose();
  };

  const onPatientSaved = (savedData: any) => {
    if (savedData?.patientId) {
      const newPatientOption = {
        value: savedData.patientId,
        label: `${savedData.firstName} ${savedData.lastName} | ID: ${savedData.patientId}`,
      };
      setSelectedPatient(newPatientOption);
      setValue("patientId", savedData.patientId);
    }
    editPatientModal.onClose();
  };

  // CONTINUED IN PART 2...
  // CONTINUED FROM PART 1...

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      {/* Patient & Doctor Selection */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1">
          <User className="w-4 h-4" /> Patient & Doctor
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <div>
            <FormControl isInvalid={!!errors.patientId}>
              <FormLabel fontSize="xs" mb={1}>
                Patient <span className="text-red-500">*</span>
              </FormLabel>
              <AsyncSelect
                placeholder="Search patient"
                isClearable
                defaultOptions
                loadOptions={findPatients}
                onChange={handlePatientChange}
                value={selectedPatient}
                styles={{
                  control: (base) => ({ ...base, fontSize: "0.875rem", minHeight: "32px" }),
                  menu: (base) => ({ ...base, fontSize: "0.875rem" }),
                }}
              />
              <FormErrorMessage fontSize="xs">{errors.patientId?.message}</FormErrorMessage>
            </FormControl>
          </div>

          <div>
            <FormControl isInvalid={!!errors.doctorId}>
              <FormLabel fontSize="xs" mb={1}>
                Doctor <span className="text-red-500">*</span>
              </FormLabel>
              <AsyncSelect
                placeholder="Search doctor"
                isClearable
                loadOptions={findDoctors}
                onChange={handleDoctorChange}
                value={selectedDoctor}
                defaultOptions
                styles={{
                  control: (base) => ({ ...base, fontSize: "0.875rem", minHeight: "32px" }),
                  menu: (base) => ({ ...base, fontSize: "0.875rem" }),
                }}
              />
              <FormErrorMessage fontSize="xs">{errors.doctorId?.message}</FormErrorMessage>
            </FormControl>
          </div>
        </div>
      </div>

      {/* Patient Details Display */}
      {patientDetails && (
        <div className="bg-gray-50 border border-gray-200 rounded-md p-2">
          <Flex justify="space-between" align="center" mb={1}>
            <Text mb={2} className="font-bold text-sm">
              {patientDetails.firstName} {patientDetails.lastName}
            </Text>
            <Button
              size="xs"
              variant="outline"
              leftIcon={<Edit2 className="w-3 h-3" />}
              onClick={() => editPatientModal.onOpen()}
            >
              Edit
            </Button>
          </Flex>
          <Flex wrap="wrap" gap={1} fontSize="xs">
            <Badge colorScheme="blue" fontSize="xs">
              ID: {patientDetails.id}
            </Badge>
            <Badge colorScheme="purple" fontSize="xs">
              {patientDetails.gender}
            </Badge>
            <Badge colorScheme="green" fontSize="xs">
              {patientDetails.mobile}
            </Badge>
            <Badge colorScheme="orange" fontSize="xs">
              DOB: {new Date(patientDetails.dateOfBirth).toLocaleDateString()}
            </Badge>
            {patientDetails.bloodGroup && (
              <Badge colorScheme="red" fontSize="xs">
                {patientDetails.bloodGroup}
              </Badge>
            )}
          </Flex>
        </div>
      )}

      {/* Ward, Room & Bed Selection */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1">
          <Home className="w-4 h-4" /> Ward & Bed
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div>
            <FormControl isInvalid={!!errors.wardId}>
              <FormLabel fontSize="xs" mb={1}>
                Ward <span className="text-red-500">*</span>
              </FormLabel>
              <AsyncSelect
                placeholder="Select ward"
                isClearable
                loadOptions={findWards}
                onChange={handleWardChange}
                value={selectedWard}
                defaultOptions
                styles={{
                  control: (base) => ({ ...base, fontSize: "0.875rem", minHeight: "32px" }),
                  menu: (base) => ({ ...base, fontSize: "0.875rem" }),
                }}
              />
              <FormErrorMessage fontSize="xs">{errors.wardId?.message}</FormErrorMessage>
            </FormControl>
          </div>

          <div>
            <FormControl isInvalid={!!errors.roomId}>
              <FormLabel fontSize="xs" mb={1}>
                Room <span className="text-red-500">*</span>
              </FormLabel>
              <AsyncSelect
                key={`room-${wardId}`}
                placeholder="Select room"
                isClearable
                loadOptions={findRooms}
                onChange={handleRoomChange}
                value={selectedRoom}
                isDisabled={!wardId}
                defaultOptions
                styles={{
                  control: (base) => ({ ...base, fontSize: "0.875rem", minHeight: "32px" }),
                  menu: (base) => ({ ...base, fontSize: "0.875rem" }),
                }}
              />
              <FormErrorMessage fontSize="xs">{errors.roomId?.message}</FormErrorMessage>
            </FormControl>
          </div>

          <div>
            <FormControl isInvalid={!!errors.bedId}>
              <FormLabel fontSize="xs" mb={1}>
                Bed <span className="text-red-500">*</span>
              </FormLabel>
              <AsyncSelect
                key={`bed-${roomId}`}
                placeholder="Select bed"
                isClearable
                loadOptions={findBeds}
                onChange={handleBedChange}
                value={selectedBed}
                isDisabled={!roomId}
                defaultOptions
                styles={{
                  control: (base) => ({ ...base, fontSize: "0.875rem", minHeight: "32px" }),
                  menu: (base) => ({ ...base, fontSize: "0.875rem" }),
                }}
              />
              <FormErrorMessage fontSize="xs">{errors.bedId?.message}</FormErrorMessage>
            </FormControl>
          </div>
        </div>
      </div>

      {/* Admission Details */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1">
          <Briefcase className="w-4 h-4" /> Admission Details
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <div>
            <FormControl isInvalid={!!errors.admissionDate}>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Admission Date <span className="text-red-500">*</span>
              </label>
              <Input
                {...register("admissionDate")}
                type="datetime-local"
                size="sm"
                fontSize="sm"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
              />
              <FormErrorMessage fontSize="xs">
                {errors.admissionDate?.message}
              </FormErrorMessage>
            </FormControl>
          </div>

          <div>
            <FormControl isInvalid={!!errors.expectedDischargeDate}>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Expected Discharge <span className="text-red-500">*</span>
              </label>
              <Input
                {...register("expectedDischargeDate")}
                type="datetime-local"
                size="sm"
                fontSize="sm"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
              />
              <FormErrorMessage fontSize="xs">
                {errors.expectedDischargeDate?.message}
              </FormErrorMessage>
            </FormControl>
          </div>

          <div>
            <FormControl isInvalid={!!errors.admissionType}>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Type <span className="text-red-500">*</span>
              </label>
              <Select
                {...register("admissionType")}
                size="sm"
                fontSize="sm"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
              >
                <option value="">Select</option>
                <option value="EMERGENCY">Emergency</option>
                <option value="PLANNED">Planned</option>
                <option value="TRANSFER">Transfer</option>
              </Select>
              <FormErrorMessage fontSize="xs">
                {errors.admissionType?.message}
              </FormErrorMessage>
            </FormControl>
          </div>

          <div>
            <FormControl isInvalid={!!errors.admissionReason}>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Reason <span className="text-red-500">*</span>
              </label>
              <Input
                {...register("admissionReason")}
                size="sm"
                fontSize="sm"
                placeholder="Admission reason"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
              />
              <FormErrorMessage fontSize="xs">
                {errors.admissionReason?.message}
              </FormErrorMessage>
            </FormControl>
          </div>

          <div className="md:col-span-4">
            <FormControl>
              <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
              <Textarea
                {...register("admissionNotes")}
                rows={2}
                size="sm"
                fontSize="sm"
                placeholder="Additional notes"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
              />
            </FormControl>
          </div>
        </div>
      </div>

      {/* Vitals Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-1">
            <Activity className="w-4 h-4" /> Vitals
          </h3>
          <Button
            type="button"
            size="xs"
            variant="outline"
            colorScheme="purple"
            onClick={() => setShowVitalsSection(!showVitalsSection)}
          >
            {showVitalsSection ? "Hide" : "Show"}
          </Button>
        </div>

        {showVitalsSection && (
          <div className="bg-grey-50 border border-grey-200 rounded-md p-2">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <div>
                <FormControl isInvalid={!!errors.vitals?.bp}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    BP (120/80)
                  </label>
                  <Input
                    {...register("vitals.bp")}
                    size="sm"
                    fontSize="sm"
                    placeholder="120/80"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.bp?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.pulseRate}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Pulse Rate (bpm)
                  </label>
                  <Input
                    {...register("vitals.pulseRate")}
                    size="sm"
                    fontSize="sm"
                    placeholder="72"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.pulseRate?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.spo2}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    SpO₂ (%)
                  </label>
                  <Input
                    {...register("vitals.spo2")}
                    size="sm"
                    fontSize="sm"
                    placeholder="98"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.spo2?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.temperature}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Temp (°F)
                  </label>
                  <Input
                    {...register("vitals.temperature")}
                    size="sm"
                    fontSize="sm"
                    placeholder="98.6"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.temperature?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.weight}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Weight (kg)
                  </label>
                  <Input
                    {...register("vitals.weight")}
                    size="sm"
                    fontSize="sm"
                    placeholder="70"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.weight?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.height}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Height (cm)
                  </label>
                  <Input
                    {...register("vitals.height")}
                    size="sm"
                    fontSize="sm"
                    placeholder="170"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.height?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.respiratoryRate}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Respiratory Rate
                  </label>
                  <Input
                    {...register("vitals.respiratoryRate")}
                    size="sm"
                    fontSize="sm"
                    placeholder="16"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.respiratoryRate?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>

              <div>
                <FormControl isInvalid={!!errors.vitals?.rbs}>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    RBS (mg/dL)
                  </label>
                  <Input
                    {...register("vitals.rbs")}
                    size="sm"
                    fontSize="sm"
                    placeholder="100"
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                  />
                  <FormErrorMessage fontSize="xs">
                    {errors.vitals?.rbs?.message}
                  </FormErrorMessage>
                </FormControl>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CONTINUED IN PART 3 with Insurance and Payments sections... */}
      {/* CONTINUED FROM PART 2... */}

      {/* Insurance Section */}
      {selectedPatient && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-1">
              <Shield className="w-4 h-4" /> Patient Insurance ({patientInsurance.length})
            </h3>
            <Button
              type="button"
              size="xs"
              variant="outline"
              colorScheme="blue"
              onClick={() => setShowInsuranceSection(!showInsuranceSection)}
            >
              {showInsuranceSection ? "Hide" : "Show"}
            </Button>
          </div>

          {showInsuranceSection && (
            <div className="space-y-2">
              {loadingInsurance ? (
                <Flex justify="center" p={2}>
                  <Spinner size="sm" />
                </Flex>
              ) : (
                <>
                  {/* Add New Insurance Form */}
                  <div className="bg-green-50 border border-green-200 rounded-md p-2">
                    <p className="text-xs font-semibold text-gray-900 mb-2">Add New Insurance</p>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                      <input
                        type="text"
                        placeholder="Provider"
                        value={newInsurance.insuranceProviderName}
                        onChange={(e) =>
                          setNewInsurance({ ...newInsurance, insuranceProviderName: e.target.value })
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-green-500"
                      />
                      <input
                        type="text"
                        placeholder="Policy #"
                        value={newInsurance.policyNumber}
                        onChange={(e) =>
                          setNewInsurance({ ...newInsurance, policyNumber: e.target.value })
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-green-500"
                      />
                      <input
                        type="text"
                        placeholder="Holder"
                        value={newInsurance.policyHolderName}
                        onChange={(e) =>
                          setNewInsurance({ ...newInsurance, policyHolderName: e.target.value })
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-green-500"
                      />
                      <input
                        type="number"
                        placeholder="Amount"
                        value={newInsurance.insuranceCoveredAmount}
                        onChange={(e) =>
                          setNewInsurance({
                            ...newInsurance,
                            insuranceCoveredAmount: e.target.value,
                          })
                        }
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-green-500"
                      />
                      <Button
                        type="button"
                        size="sm"
                        colorScheme="green"
                        leftIcon={<Plus className="w-3 h-3" />}
                        onClick={handleAddInsurance}
                        w="full"
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* Existing Insurance List */}
                  {patientInsurance.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {patientInsurance.map((ins) => (
                        <div
                          key={ins.id}
                          className="flex items-start justify-between p-2 bg-white border border-gray-200 rounded hover:shadow text-xs"
                        >
                          {editingInsurance?.id === ins.id ? (
                            <div className="flex-1 space-y-1">
                              <input
                                type="text"
                                value={editingInsurance.insuranceProviderName}
                                onChange={(e) =>
                                  setEditingInsurance({
                                    ...editingInsurance,
                                    insuranceProviderName: e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                              />
                              <input
                                type="text"
                                value={editingInsurance.policyNumber}
                                onChange={(e) =>
                                  setEditingInsurance({
                                    ...editingInsurance,
                                    policyNumber: e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                              />
                              <input
                                type="text"
                                value={editingInsurance.policyHolderName}
                                onChange={(e) =>
                                  setEditingInsurance({
                                    ...editingInsurance,
                                    policyHolderName: e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                              />
                              <input
                                type="number"
                                value={editingInsurance.insuranceCoveredAmount}
                                onChange={(e) =>
                                  setEditingInsurance({
                                    ...editingInsurance,
                                    insuranceCoveredAmount: e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                              />
                              <Flex gap={1}>
                                <Button
                                  type="button"
                                  size="xs"
                                  colorScheme="green"
                                  leftIcon={<Save className="w-3 h-3" />}
                                  onClick={() => handleUpdateInsurance(editingInsurance)}
                                >
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  onClick={() => setEditingInsurance(null)}
                                >
                                  Cancel
                                </Button>
                              </Flex>
                            </div>
                          ) : (
                            <>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm truncate">
                                  {ins.insuranceProviderName}
                                </p>
                                <p className="text-xs text-gray-600">Policy: {ins.policyNumber}</p>
                                <p className="text-xs text-gray-600">
                                  Holder: {ins.policyHolderName}
                                </p>
                                <p className="text-xs font-semibold text-green-600">
                                  ₹{ins.insuranceCoveredAmount}
                                </p>
                              </div>
                              <Flex gap={1} ml={1}>
                                <button
                                  type="button"
                                  onClick={() => setEditingInsurance(ins)}
                                  className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                  title="Edit"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInsurance(ins.id)}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </Flex>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* IPD Payments Section */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-1">
            <CreditCard className="w-4 h-4" /> IPD Payments ({paymentFields.length})
          </h3>
          <Flex gap={2}>
            <Button
              type="button"
              size="xs"
              colorScheme="purple"
              leftIcon={<Plus className="w-3 h-3" />}
              onClick={handleAddPayment}
            >
              Add Payment
            </Button>
            {paymentFields.length > 0 && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                colorScheme="purple"
                onClick={() => setShowPaymentsSection(!showPaymentsSection)}
              >
                {showPaymentsSection ? "Hide" : "Show"}
              </Button>
            )}
          </Flex>
        </div>

        {showPaymentsSection && paymentFields.length > 0 && (
          <div className="space-y-2">
            {paymentFields.map((field, index) => (
              <div
                key={field.id}
                className="p-2 bg-grey-50 border border-grey-200 rounded-md"
              >
                <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
                  <div>
                    <FormControl isInvalid={!!errors.ipdPayments?.[index]?.paymentDate}>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Date <span className="text-red-500">*</span>
                      </label>
                      <Input
                        {...register(`ipdPayments.${index}.paymentDate`)}
                        type="datetime-local"
                        size="sm"
                        fontSize="sm"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                      />
                      <FormErrorMessage fontSize="xs">
                        {errors.ipdPayments?.[index]?.paymentDate?.message}
                      </FormErrorMessage>
                    </FormControl>
                  </div>

                  <div>
                    <FormControl isInvalid={!!errors.ipdPayments?.[index]?.amount}>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Amount <span className="text-red-500">*</span>
                      </label>
                      <Input
                        {...register(`ipdPayments.${index}.amount`)}
                        type="number"
                        size="sm"
                        fontSize="sm"
                        placeholder="Amount"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                      />
                      <FormErrorMessage fontSize="xs">
                        {errors.ipdPayments?.[index]?.amount?.message}
                      </FormErrorMessage>
                    </FormControl>
                  </div>

                  <div>
                    <FormControl isInvalid={!!errors.ipdPayments?.[index]?.paymentMethod}>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Method <span className="text-red-500">*</span>
                      </label>
                      <Select
                        {...register(`ipdPayments.${index}.paymentMethod`)}
                        size="sm"
                        fontSize="sm"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                      >
                        <option value="CASH">Cash</option>
                        <option value="CARD">Card</option>
                        <option value="UPI">UPI</option>
                        <option value="INSURANCE">Insurance</option>
                        <option value="OTHER">Other</option>
                      </Select>
                      <FormErrorMessage fontSize="xs">
                        {errors.ipdPayments?.[index]?.paymentMethod?.message}
                      </FormErrorMessage>
                    </FormControl>
                  </div>

                  <div>
                    <FormControl>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Insurance
                      </label>
                      <Select
                        {...register(`ipdPayments.${index}.insuranceId`)}
                        size="sm"
                        fontSize="sm"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                      >
                        <option value="">None</option>
                        {patientInsurance.map((ins) => (
                          <option key={ins.id} value={ins.id}>
                            {ins.insuranceProviderName}
                          </option>
                        ))}
                      </Select>
                    </FormControl>
                  </div>

                  <div>
                    <FormControl>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Transaction ID
                      </label>
                      <Input
                        {...register(`ipdPayments.${index}.transactionId`)}
                        size="sm"
                        fontSize="sm"
                        placeholder="Txn ID"
                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                      />
                    </FormControl>
                  </div>

                  <div>
                    <FormControl>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Notes
                      </label>
                      <Flex gap={1}>
                        <Input
                          {...register(`ipdPayments.${index}.notes`)}
                          size="sm"
                          fontSize="sm"
                          placeholder="Notes"
                          className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => removePayment(index)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </Flex>
                    </FormControl>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <Flex gap={2} pt={3} borderTop="1px" borderColor="gray.200" justifyContent={"flex-end"}>
        <Button
          type="submit"
          size="sm"
          colorScheme="teal"
          leftIcon={<Save className="w-4 h-4" />}
          onClick={handleSubmit((d) => onSubmit({ ...d, isSubmitted: true }))}
        >
          Admit Patient
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          colorScheme="blue"
          onClick={handleSubmit((d) => onSubmit({ ...d, isSubmitted: false }))}
        >
          Save Draft
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onCancel}
          colorScheme="gray"
          variant="solid"
          leftIcon={<X className="w-4 h-4" />}
        >
          Cancel
        </Button>
      </Flex>

      {/* Patient Edit/Create Modal */}
      <Modal
        isOpen={editPatientModal.isOpen}
        onClose={editPatientModal.onClose}
        size="6xl"
        isCentered
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="md">
            {selectedPatient ? "Edit Patient" : "Add New Patient"}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={4}>
            <PatientForm
              patientId={selectedPatient?.value || undefined}
              isEditMode={!!selectedPatient}
              onSuccess={onPatientSaved}
              onCancel={editPatientModal.onClose}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </form>
  );
}
