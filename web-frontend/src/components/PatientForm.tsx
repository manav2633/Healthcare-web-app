import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Flex, Box, Stack, Text } from "@chakra-ui/react";
import {
    Save,
    X,
    User,
    Search,
    UserCheck,
    AlertCircle,
    FileText,
    Download,
    Eye,
    Trash2,
    Image as ImageIcon,
} from "lucide-react";
import { fetcher } from "@/services/fetcher";
import { AbhaForm } from "./Patient/AbhaForm";
import { toast } from "react-toastify";

const BloodGroup = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
const Gender = ["MALE", "FEMALE", "OTHER"] as const;

const DocumentTypes = [
    { value: "AADHAR_CARD", label: "Aadhar Card" },
    { value: "PAN_CARD", label: "PAN Card" },
    { value: "LAB_REPORT", label: "Lab Report" },
    { value: "PRESCRIPTION", label: "Prescription" },
    { value: "MEDICAL_CERTIFICATE", label: "Medical Certificate" },
    { value: "INSURANCE", label: "Insurance" },
    { value: "OTHER", label: "Other" },
] as const;

interface PatientFormProps {
    patientId?: number | null;
    isEditMode?: boolean;
    onSuccess?: (data: any) => void;
    onCancel?: () => void;
}

const patientSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().optional(),
    phone: z.string().min(10, "Phone number must be 10 digits").max(10, "Phone number must be 10 digits"),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]),
    dateOfBirth: z
        .string()
        .min(1, "Date of birth is required")
        .refine((val) => {
            const selectedDate = new Date(val);
            const today = new Date();

            // remove time part for accurate comparison
            today.setHours(0, 0, 0, 0);

            return selectedDate <= today;
        }, {
            message: "Date of birth cannot be in the future",
        }), address: z.string().min(5, "Address must be at least 5 characters"),
    bloodGroup: z.string().optional().or(z.literal("")),
    emergencyContact: z.string().min(10, "Emergency contact is required"),
    emergencyContactName: z.string().min(2, "Emergency contact name is required"),
    abhaNumber: z.string().optional(),
    abhaAddress: z.string().optional(),
    assignedDoctorId: z.string().optional(),
    branchId: z.string().optional(),
});

const PatientForm: React.FC<PatientFormProps> = ({
    patientId,
    isEditMode = !!patientId,
    onSuccess,
    onCancel,
}) => {
    const [age, setAge] = useState<number | null>(null);
    const [showAbhaForm, setShowAbhaForm] = useState(false);
    const [selectedGender, setSelectedGender] = useState("");
    const [searchPhone, setSearchPhone] = useState("");
    const [searchEmail, setSearchEmail] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [existingPatientFound, setExistingPatientFound] = useState<any>(null);
    const [searchMessage, setSearchMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    // Profile Photo State
    const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
    const [profilePhotoPreview, setProfilePhotoPreview] = useState<string>("");
    const [currentProfilePhotoUrl, setCurrentProfilePhotoUrl] = useState<string>("");

    // Documents State
    const [documentFiles, setDocumentFiles] = useState<File[]>([]);
    const [documentType, setDocumentType] = useState("AADHAR_CARD");
    const [uploadedDocs, setUploadedDocs] = useState<any[]>([]);
    const [showDocumentSection, setShowDocumentSection] = useState(false);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [viewFileUrl, setViewFileUrl] = useState("");
    const [viewFileName, setViewFileName] = useState("");
    const [viewFileType, setViewFileType] = useState("");
    const {
        register,
        handleSubmit,
        watch,
        reset,
        setValue,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(patientSchema),
    });

    // Load patient data when editing
    useEffect(() => {
        if (!isEditMode || !patientId) return;

        const fetchPatient = async () => {
            setIsLoading(true);
            try {
                const res = await fetcher(
                    { path: "/patients/get-patient-detail" },
                    { json: { patientId } }
                );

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

                    if (p.primaryDoctorId) {
                        setValue("assignedDoctorId", String(p.primaryDoctorId));
                    }

                    if (p.profileImage) {
                        setCurrentProfilePhotoUrl(p.profileImage);
                        setProfilePhotoPreview(p.profileImage);
                    }

                    if (p.documents && Array.isArray(p.documents)) {
                        setUploadedDocs(p.documents);
                    }

                    toast.success("Patient details loaded");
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

    // Search existing patient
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
                    setSearchMessage(`Patient already registered. ID: ${res.patientNumber}`);
                    toast.warning(`Patient exists! ID: ${res.patientNumber}`);
                } else {
                    setExistingPatientFound(res);
                    setSearchMessage("Patient found! Form auto-filled.");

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
                setSearchMessage("No patient found. Register new.");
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
        handleReset();
    };

    // Calculate age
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

    // Handle profile photo
    const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
            if (!allowedTypes.includes(file.type)) {
                toast.error("Only JPEG, PNG, JPG allowed");
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                toast.error("Max 5MB");
                return;
            }

            setProfilePhoto(file);
            setProfilePhotoPreview(URL.createObjectURL(file));
        }
    };

    // Handle documents
    const handleDocumentFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

        setDocumentFiles(files);
    };

    const removeDocumentFromQueue = (index: number) => {
        setDocumentFiles(prev => prev.filter((_, i) => i !== index));
    };

    const deleteUploadedDocument = async (docId: number) => {
        if (!confirm("Delete this document?")) return;

        try {
            const res = await fetcher(
                { path: "/patients/delete-doc" },
                { json: { documentId: docId } }
            );

            if (res?.success) {
                toast.success("Document deleted");
                setUploadedDocs(prev => prev.filter(doc => doc.id !== docId));
            } else {
                toast.error(res?.message || "Failed to delete");
            }
        } catch (error) {
            console.error("Error deleting document:", error);
            toast.error("Failed to delete");
        }
    };

    const viewDocument = (presignedUrl: string, filename: string, mimeType: string) => {
        setViewFileUrl(presignedUrl);
        setViewFileName(filename);
        setViewFileType(mimeType);
        setViewModalOpen(true);
    };

    const downloadDocument = (presignedUrl: string, filename: string) => {
        // Create a temporary anchor element with download attribute
        const link = document.createElement("a");
        link.href = presignedUrl;
        link.download = filename;
        link.setAttribute('download', filename); // Force download

        // Trigger click
        link.click();
    };

    // Submit form - FIXED FormData issue
    const onSubmit = async (data: any) => {
        setIsLoading(true);

        try {
            const formData = new FormData();

            // Prepare JSON data
            const jsonData: any = {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                gender: data.gender,
                dateOfBirth: data.dateOfBirth,
                address: data.address,
                bloodGroup: data.bloodGroup,
                emergencyContact: data.emergencyContact,
                emergencyContactName: data.emergencyContactName,
                documentType: documentType,
            };

            if (data.abhaNumber) jsonData.abhaNumber = data.abhaNumber;
            if (data.abhaAddress) jsonData.abhaAddress = data.abhaAddress;
            if (data.assignedDoctorId) jsonData.assignedDoctorId = data.assignedDoctorId;
            if (data.branchId) jsonData.branchId = data.branchId;

            if (isEditMode && patientId) {
                jsonData.patientId = patientId;
            }

            if (data.abhaNumber || data.abhaAddress) {
                jsonData.abhaLinked = true;
            }

            // CRITICAL FIX: Append data as string
            formData.append("data", JSON.stringify(jsonData));

            // Add profile photo
            if (profilePhoto) {
                formData.append("profilePhoto", profilePhoto);
            }

            // Add documents
            if (documentFiles.length > 0) {
                documentFiles.forEach((file) => {
                    formData.append("documents", file);
                });
            }

            console.log("FormData entries:");
            for (let pair of formData.entries()) {
                console.log(pair[0], pair[1]);
            }

            const endpoint = isEditMode
                ? "/patients/update-patient"
                : "/patients/new-register-patient";

            const res = await fetcher(
                { path: endpoint, },
                { body: formData }
            );

            if (res?.success) {
                if (isEditMode) {
                    toast.success("Patient updated!");
                } else {
                    if (res.isExistingUser) {
                        toast.success(`Existing patient registered! ID: ${res.patientNumber}`);
                    } else {
                        toast.success(`Patient registered! ID: ${res.patientNumber}`);
                    }
                }

                if (res.documents && Array.isArray(res.documents)) {
                    setUploadedDocs(res.documents); // This gets ALL documents including old ones
                }

                if (res.profilePhotoUrl) {
                    setCurrentProfilePhotoUrl(res.profilePhotoUrl);
                    setProfilePhotoPreview(res.profilePhotoUrl);
                }

                setProfilePhoto(null);
                setDocumentFiles([]);

                if (onSuccess) {
                    onSuccess(res);
                }

                if (!isEditMode) {
                    handleReset();
                }
            } else if (res?.existingPatient) {
                toast.error(`Patient exists! ID: ${res.patientNumber}`);
            } else {
                toast.error(res?.message || "Operation failed");
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            toast.error("Operation failed");
        } finally {
            setIsLoading(false);
        }
    };

    const handleReset = () => {
        reset();
        setSelectedGender("");
        setSearchPhone("");
        setSearchEmail("");
        setSearchMessage("");
        setExistingPatientFound(null);
        setProfilePhoto(null);
        setProfilePhotoPreview("");
        setCurrentProfilePhotoUrl("");
        setDocumentFiles([]);
        setUploadedDocs([]);
        setAge(null);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            {/* Search Section - Compact */}
            {!isEditMode && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-2">
                    <h3 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-1">
                        <Search className="w-4 h-4" /> Search Patient
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                        <input
                            type="tel"
                            value={searchPhone}
                            onChange={(e) => setSearchPhone(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                            placeholder="Phone"
                        />
                        <input
                            type="email"
                            value={searchEmail}
                            onChange={(e) => setSearchEmail(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                            placeholder="Email"
                        />
                        <Button
                            type="button"
                            size="sm"
                            colorScheme="blue"
                            onClick={searchExistingPatient}
                            isLoading={isSearching}
                        >
                            Search
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={clearPatientSearch}>
                            Clear
                        </Button>
                    </div>
                    {searchMessage && (
                        <div className={`mt-2 p-2 rounded text-xs flex items-center gap-1 ${existingPatientFound ? "bg-green-100 text-green-800" :
                            searchMessage.includes("already") ? "bg-yellow-100 text-yellow-800" : "bg-gray-100 text-gray-700"
                            }`}>
                            {existingPatientFound ? <UserCheck className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                            <span>{searchMessage}</span>
                        </div>
                    )}
                </div>
            )}

            {/* Basic Info - Ultra Compact */}
            <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1">
                    <User className="w-4 h-4" /> Basic Info
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                            First Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            {...register("firstName")}
                            type="text"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            placeholder="First name"
                        />
                        {errors.firstName && <p className="mt-0.5 text-xs text-red-600">{errors.firstName.message as string}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                            Last Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            {...register("lastName")}
                            type="text"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            placeholder="Last name"
                        />
                        {errors.lastName && <p className="mt-0.5 text-xs text-red-600">{errors.lastName.message as string}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                        <input
                            {...register("email")}
                            type="email"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            placeholder="Email"
                        />
                        {errors.email && <p className="mt-0.5 text-xs text-red-600">{errors.email.message as string}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                            Phone <span className="text-red-500">*</span>
                        </label>
                        <input
                            {...register("phone")}
                            type="tel"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            placeholder="Phone"
                        />
                        {errors.phone && <p className="mt-0.5 text-xs text-red-600">{errors.phone.message as string}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                            Gender <span className="text-red-500">*</span>
                        </label>
                        <Stack direction="row" spacing={1}>
                            {(["MALE", "FEMALE", "OTHER"] as const).map((gender) => (
                                <Box
                                    key={gender}
                                    as="button"
                                    type="button"
                                    px={2}
                                    py={1}
                                    fontSize="xs"
                                    borderWidth="1px"
                                    borderRadius="md"
                                    borderColor={selectedGender === gender ? "teal.500" : "gray.300"}
                                    bg={selectedGender === gender ? "teal.50" : "white"}
                                    color={selectedGender === gender ? "teal.700" : "gray.700"}
                                    fontWeight={selectedGender === gender ? "semibold" : "normal"}
                                    onClick={() => {
                                        setSelectedGender(gender);
                                        setValue("gender", gender);
                                    }}
                                    flex={1}
                                >
                                    {gender.charAt(0) + gender.slice(1).toLowerCase()}
                                </Box>
                            ))}
                        </Stack>
                        <input type="hidden" {...register("gender")} />
                        {errors.gender && <p className="mt-0.5 text-xs text-red-600">{errors.gender.message as string}</p>}
                    </div>

                    <div className="!max-w-[40%]">
                        <label className="block text-xs font-medium text-gray-700 mb-1 !max-w-[40%]">
                            DOB <span className="text-red-500">*</span>
                        </label>
                        <div className="flex items-center gap-1">
                            <input
                                {...register("dateOfBirth")}
                                type="date"
                                className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            />
                            {age !== null && <span className="text-xs text-gray-600 whitespace-nowrap">{age}y</span>}
                        </div>
                        {errors.dateOfBirth && <p className="mt-0.5 text-xs text-red-600">{errors.dateOfBirth.message as string}</p>}
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                            Address <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            {...register("address")}
                            rows={2}
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            placeholder="Address"
                        />
                        {errors.address && <p className="mt-0.5 text-xs text-red-600">{errors.address.message as string}</p>}
                    </div>
                </div>
            </div>

            {/* Profile Photo - Compact */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-1">
                        <ImageIcon className="w-4 h-4" /> Profile Photo
                    </h3>
                    <div className="flex items-start gap-2">
                        {profilePhotoPreview && (
                            <div className="relative">
                                <img src={profilePhotoPreview} alt="Preview" className="w-16 h-16 rounded-full object-cover border-2 border-gray-300" />
                                {profilePhoto && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setProfilePhoto(null);
                                            setProfilePhotoPreview(currentProfilePhotoUrl || "");
                                        }}
                                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        )}
                        <div className="flex-1">
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/jpg"
                                onChange={handleProfilePhotoChange}
                                className="block w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                            />
                            <p className="mt-1 text-xs text-gray-500">JPEG, PNG, JPG. Max 5MB</p>
                        </div>
                    </div>
                </div>

                {/* Medical Info - Compact */}
                <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">Medical Info</h3>
                    <div className="grid grid-cols-3 gap-2">
                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Blood</label>
                            <select
                                {...register("bloodGroup")}
                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                            >
                                <option value="">Select</option>
                                {BloodGroup.map((bg) => (
                                    <option key={bg} value={bg}>{bg}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Emerg. Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register("emergencyContactName")}
                                type="text"
                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                                placeholder="Name"
                            />
                            {errors.emergencyContactName && <p className="mt-0.5 text-xs text-red-600">{errors.emergencyContactName.message as string}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                                Emerg. Phone <span className="text-red-500">*</span>
                            </label>
                            <input
                                {...register("emergencyContact")}
                                type="tel"
                                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500"
                                placeholder="Phone"
                            />
                            {errors.emergencyContact && <p className="mt-0.5 text-xs text-red-600">{errors.emergencyContact.message as string}</p>}
                        </div>
                    </div>
                </div>
            </div>
            {/* Documents Section - Ultra Compact */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-1">
                        <FileText className="w-4 h-4" /> Documents
                    </h3>
                    <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        colorScheme="blue"
                        onClick={() => setShowDocumentSection(!showDocumentSection)}
                    >
                        {showDocumentSection ? "Hide" : "Show"}
                    </Button>
                </div>

                {showDocumentSection && (
                    <div className="space-y-2">
                        <div className="bg-gray-50 border border-gray-200 rounded p-2">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
                                <select
                                    value={documentType}
                                    onChange={(e) => setDocumentType(e.target.value)}
                                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500"
                                >
                                    {DocumentTypes.map((type) => (
                                        <option key={type.value} value={type.value}>{type.label}</option>
                                    ))}
                                </select>

                                <div className="md:col-span-2">
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/jpeg,image/png,image/jpg,application/pdf"
                                        onChange={handleDocumentFilesChange}
                                        className="block w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                </div>
                            </div>

                            {documentFiles.length > 0 && (
                                <div className="space-y-1">
                                    <p className="text-xs font-medium text-gray-700">To upload ({documentFiles.length}):</p>
                                    {documentFiles.map((file, index) => (
                                        <div key={index} className="flex items-center justify-between p-1 bg-white border border-gray-200 rounded text-xs">
                                            <div className="flex items-center gap-1 flex-1 min-w-0">
                                                <FileText className="w-3 h-3 text-blue-600 flex-shrink-0" />
                                                <span className="truncate">{file.name}</span>
                                                <span className="text-gray-500">({(file.size / 1024).toFixed(1)}KB)</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeDocumentFromQueue(index)}
                                                className="text-red-600 hover:text-red-800 ml-1"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {uploadedDocs.length > 0 && (
                            <div>
                                <p className="text-xs font-medium text-gray-900 mb-1">Uploaded ({uploadedDocs.length})</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                                    {uploadedDocs.map((doc) => (
                                        <div key={doc.id} className="flex items-center justify-between p-1.5 bg-white border border-gray-200 rounded hover:shadow text-xs">
                                            <div className="flex items-center gap-1 flex-1 min-w-0">
                                                <FileText className="w-3 h-3 text-blue-600 flex-shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <Text mb={0} className="font-medium truncate">{doc.filename}</Text>
                                                    <Text mb={0} className="text-xs text-gray-500">{doc.documentType.replace(/_/g, " ")} • {(doc.fileSize / 1024).toFixed(1)}KB</Text>
                                                </div>
                                            </div>
                                            {/* Replace the existing button section with this: */}
                                            <div className="flex items-center gap-0.5 ml-1">
                                                <button
                                                    type="button"
                                                    onClick={() => viewDocument(doc.presignedUrl, doc.filename, doc.mimeType)}
                                                    className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                                    title="View"
                                                >
                                                    <Eye className="w-3 h-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => downloadDocument(doc.presignedUrl, doc.filename)}
                                                    className="p-1 text-green-600 hover:bg-green-50 rounded"
                                                    title="Download"
                                                >
                                                    <Download className="w-3 h-3" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteUploadedDocument(doc.id)}
                                                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ABHA - Compact */}
            <div>
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-gray-900">ABHA Info</h3>
                    <label className="flex items-center gap-1 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={showAbhaForm}
                            onChange={(e) => setShowAbhaForm(e.target.checked)}
                            className="w-3 h-3 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                        />
                        <span className="text-xs font-medium text-gray-700">Enable ABHA</span>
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

            {/* Actions - Compact */}
            <Flex gap={2} pt={3} borderTop="1px" borderColor="gray.200">
                <Button
                    type="submit"
                    size="sm"
                    colorScheme="teal"
                    leftIcon={<Save className="w-4 h-4" />}
                    isLoading={isLoading}
                    loadingText={isEditMode ? "Updating..." : "Creating..."}
                >
                    {isEditMode ? "Update" : "Create"}
                </Button>
                <Button
                    type="button"
                    size="sm"
                    onClick={handleReset}
                    colorScheme="gray"
                    variant="solid"
                    leftIcon={<X className="w-4 h-4" />}
                    isDisabled={isLoading}
                >
                    Reset
                </Button>
                {onCancel && (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onCancel}
                        colorScheme="gray"
                        variant="outline"
                        isDisabled={isLoading}
                    >
                        Cancel
                    </Button>
                )}
            </Flex>
            {/* View Document Modal - Add this before </form> closing tag */}
            {viewModalOpen && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                    onClick={() => setViewModalOpen(false)}
                >
                    <div
                        className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b">
                            <h3 className="text-lg font-semibold text-gray-900 truncate">
                                {viewFileName}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setViewModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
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

                        {/* Modal Footer */}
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
        </form>
    );
};

export default PatientForm;
