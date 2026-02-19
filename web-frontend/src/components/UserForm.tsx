import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AsyncSelect } from "chakra-react-select";
import { Button, Flex, Box, Stack } from "@chakra-ui/react";
import {
  Save,
  X,
  Eye,
  EyeOff,
  Users,
  Building2,
  Stethoscope,
  ClipboardList,
  User,
  Search,
  UserCheck,
  AlertCircle,
  FileText,
  Upload,
} from "lucide-react";
import { ROLE } from "@/stores/user-store";
import { fetcher } from "@/services/fetcher";
import { AbhaForm } from "./Patient/AbhaForm";
import { toast } from "react-toastify";

const BloodGroup = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
const Gender = ["MALE", "FEMALE", "OTHER"] as const;
const Specialization = [
  "General Medicine",
  "Cardiology",
  "Orthopedics",
  "Pediatrics",
  "Gynecology",
  "Dermatology",
  "Neurology",
  "Psychiatry",
  "ENT",
  "Ophthalmology",
] as const;

const roleHierarchy: Record<string, string[]> = {
  [ROLE.SUPER_ADMIN]: [
    ROLE.TENANT_ADMIN,
    ROLE.LAB_ADMIN,
    ROLE.BRANCH_ADMIN,
    ROLE.DOCTOR,
    ROLE.ASSISTANT_DOCTOR,
    ROLE.NURSE,
    ROLE.RECEPTIONIST,
    ROLE.PATIENT,
  ],
  [ROLE.TENANT_ADMIN]: [
    ROLE.BRANCH_ADMIN,
    ROLE.LAB_ADMIN,
    ROLE.DOCTOR,
    ROLE.ASSISTANT_DOCTOR,
    ROLE.NURSE,
    ROLE.RECEPTIONIST,
    ROLE.PATIENT,
  ],
  [ROLE.BRANCH_ADMIN]: [
    ROLE.DOCTOR,
    ROLE.ASSISTANT_DOCTOR,
    ROLE.NURSE,
    ROLE.RECEPTIONIST,
    ROLE.PATIENT,
  ],
};

const rolesNeedingDoctor = [ROLE.NURSE, ROLE.ASSISTANT_DOCTOR];
const rolesNeedingTenantBranch = [
  ROLE.TENANT_ADMIN,
  ROLE.LAB_ADMIN,
  ROLE.BRANCH_ADMIN,
  ROLE.DOCTOR,
  ROLE.ASSISTANT_DOCTOR,
  ROLE.NURSE,
  ROLE.RECEPTIONIST,
];

interface Doctor {
  id: number;
  name: string;
  specialization?: string;
  tenantId?: number;
  branchId?: number;
}

interface UserFormProps {
  role?: string;
  currentUserRole: string;
  currentUserTenantId?: number;
  currentUserBranchId?: number;
  patientId?: number | null;
  isEditMode?: boolean;
  onSuccess?: (data: any) => void;
  onCancel?: () => void;
}

const createUserSchema = (role: any, currentUserRole: string) => {
  const baseSchema: Record<string, z.ZodTypeAny> = {
    role: z.nativeEnum(ROLE),
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().optional(),
    phone: z.string().min(10, "Phone number must be at least 10 digits"),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]),
    dateOfBirth: z.string().min(1, "Date of birth is required"),
    address: z.string().min(5, "Address must be at least 5 characters"),
  };

  if (
    currentUserRole === ROLE.SUPER_ADMIN &&
    rolesNeedingTenantBranch.includes(role)
  ) {
    if (role === ROLE.TENANT_ADMIN) {
      baseSchema.tenantId = z.string().min(1, "Tenant is required");
    } else {
      baseSchema.tenantId = z.string().min(1, "Tenant is required");
      baseSchema.branchId = z.string().min(1, "Branch is required");
    }
  }

  if (
    currentUserRole === ROLE.TENANT_ADMIN &&
    rolesNeedingTenantBranch.includes(role) &&
    role !== ROLE.TENANT_ADMIN
  ) {
    baseSchema.branchId = z.string().min(1, "Branch is required");
  }

  if (rolesNeedingDoctor.includes(role)) {
    baseSchema.assignedDoctorId = z.string().min(1, "Assigned doctor is required");
  }

  if (role !== ROLE.PATIENT) {
    baseSchema.username = z
      .string()
      .min(3, "Username must be at least 3 characters")
      .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores");
    baseSchema.password = z.string().min(8, "Password must be at least 8 characters");
    baseSchema.confirmPassword = z.string();
  }

  if (role === ROLE.DOCTOR || role === ROLE.ASSISTANT_DOCTOR) {
    baseSchema.specialization = z.string().min(1, "Specialization is required");
    baseSchema.licenseNumber = z.string().min(1, "License number is required");
    baseSchema.qualification = z.string().min(1, "Qualification is required");
    baseSchema.experience = z.string().min(1, "Experience is required");
    baseSchema.consultationFee = z.string().min(1, "Consultation fee is required");
    if (role === ROLE.ASSISTANT_DOCTOR) {
      baseSchema.supervisingDoctorId = z.string().min(1, "Supervising doctor is required");
    }
  }

  if (role === ROLE.NURSE) {
    baseSchema.nursingLicense = z.string().min(1, "Nursing license is required");
    baseSchema.qualification = z.string().min(1, "Qualification is required");
    baseSchema.department = z.string().min(1, "Department is required");
  }

  if (role === ROLE.RECEPTIONIST) {
    baseSchema.employeeId = z.string().min(1, "Employee ID is required");
    baseSchema.shift = z.string().min(1, "Shift is required");
  }

  if (role === ROLE.PATIENT) {
    baseSchema.bloodGroup = z.string().optional().or(z.literal(""));
    baseSchema.emergencyContact = z.string().min(10, "Emergency contact is required");
    baseSchema.emergencyContactName = z.string().min(2, "Emergency contact name is required");
    baseSchema.abhaNumber = z.string().optional();
    baseSchema.abhaAddress = z.string().optional();
  }

  const schema = z.object(baseSchema);
  if (baseSchema.password && baseSchema.confirmPassword) {
    return schema.refine((data: any) => data.password === data.confirmPassword, {
      message: "Passwords don't match",
      path: ["confirmPassword"],
    });
  }
  return schema;
};

const UserForm: React.FC<UserFormProps> = ({
  role: preSelectedRole,
  currentUserRole,
  currentUserTenantId,
  currentUserBranchId,
  patientId,
  isEditMode = !!patientId,
  onSuccess,
  onCancel,
}) => {
  const [selectedRole, setSelectedRole] = useState(preSelectedRole || "");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [age, setAge] = useState<number | null>(null);
  const [showAbhaForm, setShowAbhaForm] = useState(false);
  const [selectedGender, setSelectedGender] = useState("");
  const [searchPhone, setSearchPhone] = useState("");
  const [searchEmail, setSearchEmail] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [existingPatientFound, setExistingPatientFound] = useState<any>(null);
  const [searchMessage, setSearchMessage] = useState("");
  const [isExistingPatient, setIsExistingPatient] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string>("");
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [documentFiles, setDocumentFiles] = useState<File[]>([]);
  const [documentType, setDocumentType] = useState("AADHAR_CARD");
  const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);
  // Organization state
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [selectedBranch, setSelectedBranch] = useState<any>(null);

  // Doctors state
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isDoctorsLoading, setIsDoctorsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: selectedRole ? zodResolver(createUserSchema(selectedRole, currentUserRole)) : undefined,
    defaultValues: { role: preSelectedRole || "" },
  });

  // Load patient data when editing
  useEffect(() => {
    if (!isEditMode || !patientId) return;
    const fetchPatient = async () => {
      setIsLoading(true);
      try {
        const res = await fetcher({ path: "/user/get-patient-detail" }, { json: { patientId } });
        if (res?.success && res.data) {
          const p = res.data;
          setValue("firstName", p.firstName || "");
          setValue("lastName", p.lastName || "");
          setValue("email", p.email || "");
          setValue("phone", p.mobile || "");
          setValue("gender", p.gender || "");
          if (p.gender) setSelectedGender(p.gender);
          if (p.dateOfBirth) {
            const formatted = new Date(p.dateOfBirth).toISOString().split("T")[0];
            setValue("dateOfBirth", formatted);
          }
          setValue("address", p.address || "");
          setValue("bloodGroup", p.bloodGroup || "");
          setValue("emergencyContact", p.emergencyContact || "");
          setValue("emergencyContactName", p.emergencyContactName || "");
          setValue("abhaNumber", p.abhaNumber || "");
          setValue("abhaAddress", p.abhaAddress || "");
          if (p.primaryDoctorId) setValue("assignedDoctorId", String(p.primaryDoctorId));
        }
      } catch (err) {
        console.error("Failed to load patient:", err);
        toast.error("Could not load patient details");
      } finally {
        setIsLoading(false);
      }
    };
    fetchPatient();
  }, [isEditMode, patientId, setValue]);

  // Fetch doctors dynamically based on org context
  useEffect(() => {
    const loadDoctors = async () => {
      let tenantId: number | null = null;
      let branchId: number | null = null;

      if (currentUserRole === ROLE.SUPER_ADMIN) {
        tenantId = watch("tenantId") ? parseInt(watch("tenantId")) : null;
        branchId = watch("branchId") ? parseInt(watch("branchId")) : null;
        if (!tenantId) {
          setDoctors([]);
          return;
        }
      } else if (currentUserRole === ROLE.TENANT_ADMIN) {
        tenantId = currentUserTenantId || null;
        branchId = watch("branchId") ? parseInt(watch("branchId")) : null;
      } else if (currentUserRole === ROLE.BRANCH_ADMIN) {
        tenantId = currentUserTenantId || null;
        branchId = currentUserBranchId || null;
      }

      if (tenantId === null) {
        setDoctors([]);
        return;
      }

      setIsDoctorsLoading(true);
      try {
        const res = await fetcher(
          { path: "/user/custome-doctors" },
          { json: { tenantId, branchId } }
        );
        if (res?.success && Array.isArray(res.data)) {
          setDoctors(res.data);
        } else {
          setDoctors([]);
        }
      } catch (err) {
        console.error("Failed to fetch doctors:", err);
        toast.error("Failed to load doctors");
        setDoctors([]);
      } finally {
        setIsDoctorsLoading(false);
      }
    };

    const shouldLoad =
      (currentUserRole === ROLE.SUPER_ADMIN && (watch("tenantId") || watch("branchId"))) ||
      (currentUserRole === ROLE.TENANT_ADMIN && watch("branchId")) ||
      currentUserRole === ROLE.BRANCH_ADMIN;

    if (shouldLoad && rolesNeedingDoctor.includes(selectedRole)) {
      loadDoctors();
    } else if (!shouldLoad) {
      setDoctors([]);
    }
  }, [
    watch("tenantId"),
    watch("branchId"),
    currentUserRole,
    currentUserTenantId,
    currentUserBranchId,
    selectedRole,
  ]);

  const searchExistingPatient = async () => {
    if (!searchPhone && !searchEmail) {
      toast.error("Please enter phone number or email to search");
      return;
    }
    setIsSearching(true);
    setSearchMessage("");
    setExistingPatientFound(null);
    try {
      const res = await fetcher(
        { path: "/user/search-existing-patient" },
        { json: { phone: searchPhone, email: searchEmail } }
      );
      if (res?.success && res.found) {
        if (res.alreadyInTenant) {
          setSearchMessage(`Patient already registered in this tenant. Patient ID: ${res.patientNumber}`);
          toast.warning(`Patient already exists! ID: ${res.patientNumber}`);
        } else {
          setExistingPatientFound(res);
          setIsExistingPatient(true);
          setSearchMessage("Existing patient found! Form auto-filled. Click 'Create User' to register in this tenant.");
          setValue("firstName", res.firstName || "");
          setValue("lastName", res.lastName || "");
          setValue("email", res.email || "");
          setValue("phone", res.phone || "");
          setValue("gender", res.gender || "");
          if (res.gender) setSelectedGender(res.gender);
          setValue("dateOfBirth", res.dateOfBirth || "");
          setValue("address", res.address || "");
          setValue("bloodGroup", res.bloodGroup || "");
          setValue("emergencyContactName", res.emergencyContactName || "");
          setValue("emergencyContact", res.emergencyContact || "");
          if (res.abhaNumber) setValue("abhaNumber", res.abhaNumber);
          if (res.abhaAddress) setValue("abhaAddress", res.abhaAddress);
          toast.success("Patient found! Details auto-filled.");
        }
      } else {
        setSearchMessage("No existing patient found. You can register a new patient.");
        setIsExistingPatient(false);
      }
    } catch (error) {
      console.error("Error searching patient:", error);
      toast.error("Error searching for patient");
    } finally {
      setIsSearching(false);
    }
  };

  const clearPatientSearch = () => {
    setSearchPhone("");
    setSearchEmail("");
    setSearchMessage("");
    setExistingPatientFound(null);
    setIsExistingPatient(false);
    handleReset();
  };

  const findTenants = async (inputText: string) => {
    try {
      const res = await fetcher({ path: "/user/tenants" }, { json: { keywords: inputText } });
      return res?.success && res.data?.length > 0
        ? res.data.map((tenant: any) => ({
          value: tenant.id,
          label: `${tenant.name} (${tenant.registrationNumber})`,
        }))
        : [];
    } catch (error) {
      console.error("Error fetching tenants:", error);
      return [];
    }
  };

  const findBranches = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: "/user/branches" },
        { json: { keywords: inputText, tenantId: watch("tenantId") ? parseInt(watch("tenantId")) : null } }
      );
      return res?.success && res.data?.length > 0
        ? res.data.map((branch: any) => ({
          value: branch.id,
          label: `${branch.name} (${branch.code})`,
        }))
        : [];
    } catch (error) {
      console.error("Error fetching branches:", error);
      return [];
    }
  };

  const handleTenantChange = (tenant: any) => {
    setSelectedTenant(tenant);
    setValue("tenantId", tenant?.value?.toString() || "");
    setValue("branchId", "");
    setSelectedBranch(null);
  };

  const handleBranchChange = (branch: any) => {
    setSelectedBranch(branch);
    setValue("branchId", branch?.value?.toString() || "");
  };

  const watchRole = watch("role");
  const watchDateOfBirth = watch("dateOfBirth");
  const watchGender = watch("gender");

  useEffect(() => {
    if (watchGender) setSelectedGender(watchGender);
  }, [watchGender]);

  useEffect(() => {
    if (watchDateOfBirth) {
      const birthDate = new Date(watchDateOfBirth);
      const today = new Date();
      let calculatedAge = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        calculatedAge--;
      }
      setAge(calculatedAge);
    } else {
      setAge(null);
    }
  }, [watchDateOfBirth]);

  useEffect(() => {
    if (watchRole) {
      setSelectedRole(watchRole);
      setValue("tenantId", "");
      setValue("branchId", "");
      setValue("assignedDoctorId", "");
      setValue("supervisingDoctorId", "");
      setSelectedTenant(null);
      setSelectedBranch(null);
    }
  }, [watchRole, setValue]);

  const availableRoles = roleHierarchy[currentUserRole] || [];

  const needsTenantSelection = () =>
    currentUserRole === ROLE.SUPER_ADMIN && rolesNeedingTenantBranch.includes(selectedRole);

  const needsBranchSelection = () => {
    if (currentUserRole === ROLE.SUPER_ADMIN && rolesNeedingTenantBranch.includes(selectedRole) && selectedRole !== ROLE.TENANT_ADMIN)
      return true;
    if (currentUserRole === ROLE.TENANT_ADMIN && rolesNeedingTenantBranch.includes(selectedRole) && selectedRole !== ROLE.TENANT_ADMIN)
      return true;
    return false;
  };

  const needsDoctorAssignment = () => rolesNeedingDoctor.includes(selectedRole);
  const needsSupervisingDoctor = () => selectedRole === ROLE.ASSISTANT_DOCTOR;

  const onSubmit = async (data: any) => {
    try {
      let payload = { ...data };
      if (selectedRole === ROLE.PATIENT) {
        if (data.abhaNumber || data.abhaAddress) {
          payload = {
            ...payload,
            abhaLinked: true,
            abhaVerifiedAt: new Date().toISOString(),
          };
        }
        if (isEditMode) delete payload.role;
        const endpoint = isEditMode ? "/user/update-patient" : "/user/register-patient";
        if (isEditMode) payload.patientId = patientId;
        const res = await fetcher({ path: endpoint }, { json: payload });
        if (res?.success) {
          if (onSuccess) onSuccess(res);
          else {
            if (isEditMode) toast.success("Patient updated successfully");
            else if (res.patientNumber) {
              if (res.isExistingUser) toast.success(`Existing patient registered in this tenant! Patient ID: ${res.patientNumber}`);
              else toast.success(`Patient registered successfully! Patient ID: ${res.patientNumber}`);
            }
          }
          handleReset();
        } else if (res?.message) {
          if (res.existingPatient) toast.error(`Patient already exists in this tenant. Patient ID: ${res.patientNumber}`);
          else toast.error(res.message);
        }
      } else {
        if (currentUserRole === ROLE.TENANT_ADMIN && currentUserTenantId) {
          payload.tenantId = currentUserTenantId.toString();
        }
        if (currentUserRole === ROLE.BRANCH_ADMIN) {
          if (currentUserTenantId) payload.tenantId = currentUserTenantId.toString();
          if (currentUserBranchId) payload.branchId = currentUserBranchId.toString();
        }
        const res = await fetcher({ path: "/auth/save-user" }, { json: payload });
        if (res?.success) {
          if (onSuccess) onSuccess(res);
          else toast.success("User created successfully");
          handleReset();
        } else if (res?.message) {
          toast.error(res.message);
        }
      }
    } catch (error) {
      console.error("Error creating/updating user:", error);
      toast.error("Operation failed. Please try again.");
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case ROLE.DOCTOR:
      case ROLE.ASSISTANT_DOCTOR:
        return <Stethoscope className="w-4 h-4" />;
      case ROLE.NURSE:
        return <ClipboardList className="w-4 h-4" />;
      case ROLE.RECEPTIONIST:
        return <Users className="w-4 h-4" />;
      case ROLE.PATIENT:
        return <User className="w-4 h-4" />;
      default:
        return <Building2 className="w-4 h-4" />;
    }
  };

  const handleReset = () => {
    reset();
    if (!preSelectedRole) setSelectedRole("");
    setSelectedTenant(null);
    setSelectedBranch(null);
    setSearchPhone("");
    setSearchEmail("");
    setSearchMessage("");
    setExistingPatientFound(null);
    setIsExistingPatient(false);
    setSelectedGender("");
  };
  const loadDocuments = async () => {
    if (!patientId) return;
    const res = await fetcher({ path: "/patients/list" }, { json: { patientId } });
    if (res?.success) setUploadedDocs(res.documents || []);
  };

  useEffect(() => {
    if (isEditMode && patientId) loadDocuments();
  }, [isEditMode, patientId]);
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {!preSelectedRole && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Role <span className="text-red-500">*</span>
          </label>
          <select
            {...register("role")}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            <option value="">Choose a role...</option>
            {availableRoles.map((role) => (
              <option key={role} value={role}>
                {role.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          {errors.role && <p className="mt-1 text-sm text-red-600">{errors.role.message as string}</p>}
        </div>
      )}

      {selectedRole && (
        <>
          {selectedRole === ROLE.PATIENT && !isEditMode && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center gap-2">
                <Search className="w-5 h-5" /> Search Existing Patient
              </h3>
              <p className="text-sm text-blue-700 mb-3">
                Search by phone or email to check if patient is already registered in the system.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={searchPhone}
                    onChange={(e) => setSearchPhone(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter email address"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    colorScheme="blue"
                    leftIcon={<Search className="w-4 h-4" />}
                    onClick={searchExistingPatient}
                    isLoading={isSearching}
                    loadingText="Searching..."
                  >
                    Search
                  </Button>
                  <Button type="button" variant="outline" colorScheme="gray" onClick={clearPatientSearch}>
                    Clear
                  </Button>
                </div>
              </div>
              {searchMessage && (
                <div
                  className={`mt-3 p-3 rounded-lg flex items-center gap-2 ${existingPatientFound
                    ? "bg-green-100 text-green-800 border border-green-300"
                    : searchMessage.includes("already")
                      ? "bg-yellow-100 text-yellow-800 border border-yellow-300"
                      : "bg-gray-100 text-gray-700 border border-gray-300"
                    }`}
                >
                  {existingPatientFound ? <UserCheck className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  <span className="text-sm font-medium">{searchMessage}</span>
                </div>
              )}
              {existingPatientFound && (
                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">
                    <strong>Found:</strong> {existingPatientFound.firstName} {existingPatientFound.lastName} | Phone:{" "}
                    {existingPatientFound.phone} | Email: {existingPatientFound.email || "N/A"}
                  </p>
                </div>
              )}
            </div>
          )}

          {(needsTenantSelection() || needsBranchSelection()) && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5" /> Organization Assignment
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {needsTenantSelection() && (
                  <div className={needsBranchSelection() ? "" : "md:col-span-2"}>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Tenant/Hospital <span className="text-red-500">*</span>
                    </label>
                    <AsyncSelect
                      placeholder="Type tenant name"
                      isClearable
                      loadOptions={findTenants}
                      onChange={handleTenantChange}
                      value={selectedTenant}
                      colorScheme="teal"
                    />
                    {errors.tenantId && <p className="mt-1 text-sm text-red-600">{errors.tenantId.message as string}</p>}
                  </div>
                )}
                {needsBranchSelection() && (
                  <div className={needsTenantSelection() ? "" : "md:col-span-2"}>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Branch <span className="text-red-500">*</span>
                    </label>
                    <AsyncSelect
                      placeholder="Type branch name"
                      isClearable
                      loadOptions={findBranches}
                      onChange={handleBranchChange}
                      value={selectedBranch}
                      isDisabled={currentUserRole === ROLE.SUPER_ADMIN && !watch("tenantId")}
                      colorScheme="teal"
                    />
                    {errors.branchId && <p className="mt-1 text-sm text-red-600">{errors.branchId.message as string}</p>}
                  </div>
                )}
              </div>
            </div>
          )}

          {needsDoctorAssignment() && (
            <div className={needsSupervisingDoctor() ? "" : "md:col-span-2"}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {selectedRole === ROLE.NURSE ? "Reporting Doctor" : "Assigned Doctor"}{" "}
                <span className="text-red-500">*</span>
              </label>
              {isDoctorsLoading ? (
                <div className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500">
                  Loading doctors...
                </div>
              ) : (
                <select
                  {...register("assignedDoctorId")}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="">Choose doctor...</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.name}
                    </option>
                  ))}
                </select>
              )}
              {errors.assignedDoctorId && (
                <p className="mt-1 text-sm text-red-600">{errors.assignedDoctorId.message as string}</p>
              )}
            </div>
          )}

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              {getRoleIcon(selectedRole)} Basic Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("firstName")}
                  type="text"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Enter first name"
                />
                {errors.firstName && <p className="mt-1 text-sm text-red-600">{errors.firstName.message as string}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("lastName")}
                  type="text"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Enter last name"
                />
                {errors.lastName && <p className="mt-1 text-sm text-red-600">{errors.lastName.message as string}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  {...register("email")}
                  type="email"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Enter email address"
                />
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message as string}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  {...register("phone")}
                  type="tel"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Enter phone number"
                />
                {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone.message as string}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gender <span className="text-red-500">*</span>
                </label>
                <Stack direction="row" spacing={2}>
                  {(["MALE", "FEMALE", "OTHER"] as const).map((gender) => (
                    <Box
                      key={gender}
                      as="button"
                      type="button"
                      px={4}
                      py={2}
                      borderWidth="2px"
                      borderRadius="md"
                      borderColor={selectedGender === gender ? "teal.500" : "gray.300"}
                      bg={selectedGender === gender ? "teal.50" : "white"}
                      color={selectedGender === gender ? "teal.700" : "gray.700"}
                      fontWeight={selectedGender === gender ? "semibold" : "normal"}
                      onClick={() => {
                        setSelectedGender(gender);
                        setValue("gender", gender);
                      }}
                      transition="all 0.2s"
                      _hover={{ borderColor: "teal.400" }}
                      flex={1}
                    >
                      {gender.charAt(0) + gender.slice(1).toLowerCase()}
                    </Box>
                  ))}
                </Stack>
                <input type="hidden" {...register("gender")} />
                {errors.gender && <p className="mt-1 text-sm text-red-600">{errors.gender.message as string}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date of Birth <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    {...register("dateOfBirth")}
                    type="date"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  />
                  {age !== null && <span className="text-sm font-medium text-gray-600 whitespace-nowrap">Age: {age} years</span>}
                </div>
                {errors.dateOfBirth && <p className="mt-1 text-sm text-red-600">{errors.dateOfBirth.message as string}</p>}
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address <span className="text-red-500">*</span>
                </label>
                <textarea
                  {...register("address")}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="Enter full address"
                />
                {errors.address && <p className="mt-1 text-sm text-red-600">{errors.address.message as string}</p>}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Profile Photo
                </label>
                <div className="flex items-center gap-4">
                  {profilePhotoPreview && (
                    <img src={profilePhotoPreview} alt="Preview" className="w-20 h-20 rounded-full object-cover border-2 border-gray-300" />
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/jpg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setProfilePhoto(file);
                        setProfilePhotoPreview(URL.createObjectURL(file));
                      }
                    }}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                  />
                </div>
              </div>

              {selectedRole === ROLE.PATIENT && isEditMode && patientId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Documents
                  </label>
                  <Button
                    type="button"
                    leftIcon={<FileText className="w-4 h-4" />}
                    onClick={() => setShowDocumentModal(true)}
                    colorScheme="blue"
                    variant="outline"
                  >
                    Manage Documents ({uploadedDocs.length})
                  </Button>
                </div>
              )}
            </div>
          </div>

          {selectedRole === ROLE.PATIENT && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">ABHA Information</h3>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAbhaForm}
                    onChange={(e) => setShowAbhaForm(e.target.checked)}
                    className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Enable ABHA Linking</span>
                </label>
              </div>
              {showAbhaForm && (
                <AbhaForm
                  onSuccess={(abhaData) => {
                    setValue("abhaNumber", abhaData.abhaNumber);
                    setValue("abhaAddress", abhaData.abhaAddress);
                  }}
                />
              )}
            </div>
          )}

          {selectedRole !== ROLE.PATIENT && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Authentication</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Username <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("username")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Enter username"
                  />
                  {errors.username && <p className="mt-1 text-sm text-red-600">{errors.username.message as string}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        {...register("password")}
                        type={showPassword ? "text" : "password"}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent pr-10"
                        placeholder="Enter password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message as string}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        {...register("confirmPassword")}
                        type={showConfirmPassword ? "text" : "password"}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent pr-10"
                        placeholder="Confirm password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message as string}</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {(selectedRole === ROLE.DOCTOR || selectedRole === ROLE.ASSISTANT_DOCTOR) && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Professional Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Specialization <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register("specialization")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="">Select specialization</option>
                    {Specialization.map((spec) => (
                      <option key={spec} value={spec}>
                        {spec}
                      </option>
                    ))}
                  </select>
                  {errors.specialization && <p className="mt-1 text-sm text-red-600">{errors.specialization.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    License Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("licenseNumber")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Enter license number"
                  />
                  {errors.licenseNumber && <p className="mt-1 text-sm text-red-600">{errors.licenseNumber.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Qualification <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("qualification")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="e.g., MBBS, MD"
                  />
                  {errors.qualification && <p className="mt-1 text-sm text-red-600">{errors.qualification.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Experience (Years) <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("experience")}
                    type="number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Years of experience"
                  />
                  {errors.experience && <p className="mt-1 text-sm text-red-600">{errors.experience.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Consultation Fee <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("consultationFee")}
                    type="number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Enter consultation fee"
                  />
                  {errors.consultationFee && <p className="mt-1 text-sm text-red-600">{errors.consultationFee.message as string}</p>}
                </div>
              </div>
            </div>
          )}

          {selectedRole === ROLE.NURSE && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Professional Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nursing License <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("nursingLicense")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Enter nursing license number"
                  />
                  {errors.nursingLicense && <p className="mt-1 text-sm text-red-600">{errors.nursingLicense.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Qualification <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("qualification")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="e.g., BSc Nursing, GNM"
                  />
                  {errors.qualification && <p className="mt-1 text-sm text-red-600">{errors.qualification.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("department")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Enter department"
                  />
                  {errors.department && <p className="mt-1 text-sm text-red-600">{errors.department.message as string}</p>}
                </div>
              </div>
            </div>
          )}

          {selectedRole === ROLE.RECEPTIONIST && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Employment Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employee ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("employeeId")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Enter employee ID"
                  />
                  {errors.employeeId && <p className="mt-1 text-sm text-red-600">{errors.employeeId.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Shift <span className="text-red-500">*</span>
                  </label>
                  <select
                    {...register("shift")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="">Select shift</option>
                    <option value="MORNING">Morning (6 AM - 2 PM)</option>
                    <option value="AFTERNOON">Afternoon (2 PM - 10 PM)</option>
                    <option value="NIGHT">Night (10 PM - 6 AM)</option>
                  </select>
                  {errors.shift && <p className="mt-1 text-sm text-red-600">{errors.shift.message as string}</p>}
                </div>
              </div>
            </div>
          )}

          {selectedRole === ROLE.PATIENT && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Medical Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Blood Group</label>
                  <select
                    {...register("bloodGroup")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  >
                    <option value="">Select blood group</option>
                    {BloodGroup.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                  {errors.bloodGroup && <p className="mt-1 text-sm text-red-600">{errors.bloodGroup.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Emergency Contact Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("emergencyContactName")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Emergency contact name"
                  />
                  {errors.emergencyContactName && <p className="mt-1 text-sm text-red-600">{errors.emergencyContactName.message as string}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Emergency Contact Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    {...register("emergencyContact")}
                    type="tel"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                    placeholder="Emergency contact number"
                  />
                  {errors.emergencyContact && <p className="mt-1 text-sm text-red-600">{errors.emergencyContact.message as string}</p>}
                </div>
              </div>
            </div>
          )}

          <Flex gap={4} pt={6} borderTop="1px" borderColor="gray.200">
            <Button
              type="submit"
              colorScheme="teal"
              leftIcon={<Save className="w-5 h-5" />}
              isLoading={isLoading}
            >
              {isEditMode ? "Update Patient" : "Create User"}
            </Button>
            <Button
              type="button"
              onClick={handleReset}
              colorScheme="gray"
              variant="solid"
              leftIcon={<X className="w-5 h-5" />}
            >
              Reset Form
            </Button>
            {onCancel && (
              <Button type="button" onClick={onCancel} colorScheme="gray" variant="outline">
                Cancel
              </Button>
            )}
          </Flex>
          {showDocumentModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <h3 className="text-xl font-semibold mb-4">Patient Documents</h3>

                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Document Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={documentType}
                    onChange={(e) => setDocumentType(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4"
                  >
                    <option value="AADHAR_CARD">Aadhar Card</option>
                    <option value="PAN_CARD">PAN Card</option>
                    <option value="LAB_REPORT">Lab Report</option>
                    <option value="PRESCRIPTION">Prescription</option>
                    <option value="MEDICAL_CERTIFICATE">Medical Certificate</option>
                    <option value="OTHER">Other</option>
                  </select>

                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/jpg,application/pdf"
                    onChange={(e) => setDocumentFiles(Array.from(e.target.files || []))}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 mb-4"
                  />

                  <Button
                    leftIcon={<Upload className="w-4 h-4" />}
                    onClick={async () => {
                      if (!documentFiles.length) return toast.error("Select files");
                      const formData = new FormData();
                      documentFiles.forEach(f => formData.append("files", f));
                      formData.append("patientId", String(patientId));
                      formData.append("documentType", documentType);

                      const res = await fetcher(
                        { path: "/patients/upload", shouldEncrypt: false, shouldDecrypt: false },
                        { body: formData }
                      );

                      if (res?.success) {
                        toast.success("Documents uploaded");
                        loadDocuments();
                        setDocumentFiles([]);
                      }
                    }}
                    colorScheme="blue"
                  >
                    Upload Documents
                  </Button>
                </div>

                <div className="space-y-3">
                  {uploadedDocs.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-gray-600" />
                        <div>
                          <p className="font-medium text-sm">{doc.filename}</p>
                          <p className="text-xs text-gray-500">{doc.documentType} • {(doc.fileSize / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                      <Button size="sm" colorScheme="red" variant="ghost" onClick={async () => {
                        const res = await fetcher({ path: "/patients/delete" }, { json: { documentId: doc.id } });
                        if (res?.success) {
                          toast.success("Deleted");
                          loadDocuments();
                        }
                      }}>
                        Delete
                      </Button>
                    </div>
                  ))}
                </div>

                <Button mt={4} onClick={() => setShowDocumentModal(false)} colorScheme="gray">
                  Close
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </form>
  );
};

export default UserForm;