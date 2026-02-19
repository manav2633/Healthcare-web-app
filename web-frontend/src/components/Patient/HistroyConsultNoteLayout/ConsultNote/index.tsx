import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  IconButton,
  VStack,
  Card,
  CardBody,
  Text,
  Button,
  Flex,
  Spinner,
  Center,
  Tooltip,
  useDisclosure,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  HStack,
  Input,
  Textarea,
} from "@chakra-ui/react";
import {
  ChevronDown,
  Brain,
  X,
  Save,
  Plus,
} from "lucide-react";
import { fetcher } from "@/services/fetcher";
import { useForm, SubmitHandler, Control, FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useConsultationStore } from "@/stores/consultation-store";
import { toast } from "react-toastify";
import { ROLE, useUserStore } from "@/stores/user-store";
import LanguageSelectModal from "@/components/Modals/LanguageSelectModal";

// Custom Hooks
import { useVitalsConfig } from "@/hooks/useVitalsConfig";
import { usePhysicalExamConfig } from "@/hooks/usePhysicalExamConfig";
import { Investigation, Medication, useTemplates } from "@/hooks/useTemplates";
import { processSpeechData } from "@/utils/speechDataProcessor";
import { AdviceSection } from "./_components/AdviceSection";
import { ChiefComplaintSection } from "./_components/ChiefComplaintSection";
import { ClinicalSummarySection } from "./_components/ClinicalSummarySection";
import { FollowUpPlanSection } from "./_components/FollowUpPlanSection";
import { InvestigationsSection } from "./_components/InvestigationsSection";
import { MedicationsSection } from "./_components/MedicationsSection";
import { PhysicalExaminationSection } from "./_components/PhysicalExaminationSection";
import { SpeechRecordingModal } from "./_components/SpeechRecordingModal";
import { VitalsSection } from "./_components/VitalsSection";
import { useSpeechRecording } from "@/hooks/useSpeechRecording";
import { AsyncSelect } from "chakra-react-select";

// Schema
const consultationNoteSchema = z.object({
  chiefComplaint: z.string().optional(),
  clinicalSummary: z.string().optional(),
  language: z.string().optional().default("en"),
  vitals: z
    .object({
      bloodPressure: z
        .string()
        .refine((val) => !val || /^\d{2,3}\/\d{2,3}$/.test(val), {
          message: "Invalid BP format (e.g., 120/80)",
        })
        .optional(),
      pulseRate: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid pulse rate",
        })
        .optional(),
      bloodSugar: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid blood sugar value",
        })
        .optional(),
      spo2: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid SpO₂ value",
        })
        .optional(),
      temperature: z
        .string()
        .refine((val) => !val || /^\d{2}(\.\d{1,2})?$/.test(val), {
          message: "Invalid temperature (e.g., 98.6)",
        })
        .optional(),
      height: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid height (cm)",
        })
        .optional(),
      weight: z
        .string()
        .refine((val) => !val || /^\d{1,3}(\.\d{1,2})?$/.test(val), {
          message: "Invalid weight (kg)",
        })
        .optional(),
      respiratoryRate: z
        .string()
        .refine((val) => !val || /^\d{1,2}$/.test(val), {
          message: "Invalid respiratory rate",
        })
        .optional(),
      bmi: z.string().optional(),
    })
    .optional(),
  physicalExamination: z
    .record(
      z.object({
        findings: z.record(z.enum(["normal", "abnormal"])),
      })
    )
    .optional(),
  managementPlan: z
    .object({
      investigations: z.array(z.string()),
      medications: z.array(
        z.object({
          medicineName: z.string(),
          dosage: z.string(),
          duration: z.string(),
        })
      ),
      advice: z.array(
        z.object({
          adviceText: z.string(),
        })
      ),
    })
    .optional(),
});

type ConsultationNoteFormData = z.infer<typeof consultationNoteSchema>;

// Interfaces
interface ConsultationData {
  chiefComplaint?: string;
  clinicalSummary?: string;
  bloodPressure?: string;
  pulseRate?: string;
  bloodSugar?: string;
  spo2?: string;
  temperature?: string;
  height?: string;
  weight?: string;
  respiratoryRate?: string;
  bmi?: string;
}


interface Advice {
  id?: number;
  adviceText: string;
  templateId?: number;
}

interface ReferralPlan {
  isUnidocReferral: boolean;
  doctorId?: number;
  doctorName: string;
  reason: string;
}

interface ManagementPlan {
  investigations: Investigation[];
  medications: Medication[];
  advice: Advice[];
  followUpPlan: {
    duration: string;
    customDuration: string;
    durationUnit: string;
    consultationMethod: string;
  };
  referralPlan: ReferralPlan;
}

interface DoctorOption {
  value: number;
  label: string;
}

interface ConsultationNotePanelProps {
  showHistoryPanel: boolean;
  consultData: ConsultationData;
  onDataChange: (field: keyof ConsultationData, value: string) => void;
  panelWidthPercent: number;
  onOpenMedicationPanel?: () => void;
  onOpenMilestonePanel?: () => void;
  medications?: Medication[];
  onMedicationsChange?: (medications: Medication[]) => void;
  onEditMedication: (index: number) => void;
}

export const ConsultationNote: React.FC<ConsultationNotePanelProps> = ({
  showHistoryPanel,
  consultData,
  onDataChange,
  panelWidthPercent,
  onOpenMedicationPanel,
  onOpenMilestonePanel,
  onEditMedication,
  medications = [],
  onMedicationsChange,
}) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const {
    isOpen: isConfirmOpen,
    onOpen: onConfirmOpen,
    onClose: onConfirmClose
  } = useDisclosure();

  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  const user = useUserStore?.use?.user();
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const showCds = useConsultationStore.use.showCds();
  const setShowCds = useConsultationStore.use.setShowCds();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;
  const [selectedReferralDoctor, setSelectedReferralDoctor] = useState<DoctorOption | null>(null);

  // Custom Hooks
  const { getActiveVitals, isLoading: vitalsLoading } = useVitalsConfig();
  const { getActivePhysicalExams, isLoading: physicalLoading } = usePhysicalExamConfig();
  const {
    superTemplates,
    investigationTemplates,
    medicationTemplates,
    adviceTemplates,
    isLoadingTemplates,
    handleSuperTemplateSelect: handleSuperTemplateSelectHook,
    handleTemplateSelect: handleTemplateSelectHook,
    removeTemplate,
    isTemplateApplied,
    isMedicationDuplicate,
    isInvestigationDuplicate,
    isAdviceDuplicate,
  } = useTemplates();

  const {
    isRecording,
    isProcessingSpeech,
    transcribedText,
    showSpeechModal,
    startRecording,
    stopRecording,
    resetSpeech,
    setTranscribedText,
    setShowSpeechModal,
    setIsProcessingSpeech,
  } = useSpeechRecording();

  // Local State
  const [examFindings, setExamFindings] = useState<Record<string, "normal" | "abnormal">>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [managementPlan, setManagementPlan] = useState<ManagementPlan>({
    investigations: [],
    medications: [],
    advice: [],
    followUpPlan: {
      duration: "",
      customDuration: "",
      durationUnit: "Days",
      consultationMethod: "",
    },
    referralPlan: {
      isUnidocReferral: false,
      doctorName: "",
      reason: "",
    },
  });
  const [newInvestigation, setNewInvestigation] = useState<any>(null);
  const [newAdvice, setNewAdvice] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const isWideLayout = panelWidthPercent < 40;
  const isLoading = vitalsLoading || physicalLoading;
  const activeVitals = getActiveVitals;
  const activePhysicalExams = getActivePhysicalExams;

  // Form
  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isDirty },
  } = useForm<ConsultationNoteFormData>({
    resolver: zodResolver(consultationNoteSchema),
    defaultValues: {
      chiefComplaint: "",
      language: "en",
      clinicalSummary: "",
      vitals: {
        bloodPressure: "",
        pulseRate: "",
        bloodSugar: "",
        spo2: "",
        temperature: "",
        height: "",
        weight: "",
        respiratoryRate: "",
        bmi: "",
      },
      physicalExamination: {},
    },
    mode: "onChange",
  });

  useEffect(() => {
    setHasUnsavedChanges(isDirty);
  }, [isDirty]);

  // Warning when trying to leave / refresh / close tab
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
      return "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  // Sync consultData to form
  useEffect(() => {
    const vitalFields: Array<{ key: keyof ConsultationData; formKey: string }> = [
      { key: "chiefComplaint", formKey: "chiefComplaint" },
      { key: "clinicalSummary", formKey: "clinicalSummary" },
      { key: "bloodPressure", formKey: "vitals.bloodPressure" },
      { key: "pulseRate", formKey: "vitals.pulseRate" },
      { key: "bloodSugar", formKey: "vitals.bloodSugar" },
      { key: "spo2", formKey: "vitals.spo2" },
      { key: "temperature", formKey: "vitals.temperature" },
      { key: "height", formKey: "vitals.height" },
      { key: "weight", formKey: "vitals.weight" },
      { key: "respiratoryRate", formKey: "vitals.respiratoryRate" },
      { key: "bmi", formKey: "vitals.bmi" },
    ];

    vitalFields.forEach(({ key, formKey }) => {
      setValue(formKey as any, consultData[key] || "");
    });
  }, [consultData, setValue]);

  // Sync medications from parent
  useEffect(() => {
    if (medications && medications.length > 0) {
      const currentMeds = managementPlan.medications;
      const isSame = currentMeds.length === medications.length &&
        currentMeds.every((med, idx) =>
          med.medication_varient_id === medications[idx]?.medication_varient_id &&
          med.dosage === medications[idx]?.dosage
        );

      if (!isSame) {
        setManagementPlan((prev) => ({
          ...prev,
          medications: [...medications],
        }));
      }
    } else if (medications && medications.length === 0 && managementPlan.medications.length > 0) {
      setManagementPlan((prev) => ({
        ...prev,
        medications: [],
      }));
    }
  }, [medications, managementPlan.medications]);

  // API Functions
  const loadInvestigations = useCallback(async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: `/user/investigations` },
        { json: { keywords: inputText } }
      );
      return res?.success && res.data?.length > 0 ? res.data : [];
    } catch (error) {
      console.error("Error fetching investigations:", error);
      return [];
    }
  }, []);

  const findDoctors = useCallback(async (inputText: string): Promise<DoctorOption[]> => {
    try {
      const res = await fetcher(
        { path: `/user/doctors` },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data.map((doc: any) => ({
          value: doc.id,
          label: `${doc.first_name} ${doc.last_name}`,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching doctors:", error);
      return [];
    }
  }, []);
  // Template Handlers with Duplicate Prevention
  const handleSuperTemplateSelect = useCallback(
    async (templateId: number) => {
      const newPlan = await handleSuperTemplateSelectHook(templateId, managementPlan);
      setManagementPlan(newPlan);

      // Sync medications to parent
      if (onMedicationsChange) {
        onMedicationsChange(newPlan.medications);
      }
    },
    [handleSuperTemplateSelectHook, managementPlan, onMedicationsChange]
  );

  const handleTemplateSelect = useCallback(
    async (templateId: number, type: string) => {
      const newPlan = await handleTemplateSelectHook(templateId, type, managementPlan);
      setManagementPlan(newPlan);

      // Sync medications to parent after template selection
      if (type === "MEDICATION" && onMedicationsChange) {
        onMedicationsChange(newPlan.medications);
      }
    },
    [handleTemplateSelectHook, managementPlan, onMedicationsChange]
  );

  const handleTemplateDeselect = useCallback(
    (templateId: number) => {
      const newPlan = removeTemplate(templateId, managementPlan);
      setManagementPlan(newPlan);

      // Sync medications to parent after template removal
      if (onMedicationsChange) {
        onMedicationsChange(newPlan.medications);
      }
    },
    [removeTemplate, managementPlan, onMedicationsChange]
  );

  const handleSuperTemplateDeselect = useCallback(
    (templateId: number) => {
      const newPlan = removeTemplate(templateId, managementPlan);
      setManagementPlan(newPlan);

      // Sync medications to parent
      if (onMedicationsChange && newPlan.medications) {
        onMedicationsChange(newPlan.medications);
      }
    },
    [removeTemplate, managementPlan, onMedicationsChange]
  );

  // Physical Examination Handlers
  const toggleExamFinding = useCallback((sectionId: string, finding: string) => {
    setExamFindings((prev) => {
      const findingKey = `${sectionId}-${finding}`;
      const currentStatus = prev[findingKey];
      let newStatus: "normal" | "abnormal" | undefined;

      if (!currentStatus) newStatus = "normal";
      else if (currentStatus === "normal") newStatus = "abnormal";
      else newStatus = undefined;

      const newFindings = { ...prev };
      if (newStatus) newFindings[findingKey] = newStatus;
      else delete newFindings[findingKey];

      return newFindings;
    });
  }, []);

  const setExamFindingStatus = useCallback(
    (sectionId: string, finding: string, status: "normal" | "abnormal") => {
      setExamFindings((prev) => ({
        ...prev,
        [`${sectionId}-${finding}`]: status,
      }));
    },
    []
  );

  // Investigation Handlers with Duplicate Prevention
  const handleInvestigationChange = useCallback((selectedOption: any) => {
    if (selectedOption?.label) {
      const newInv: Investigation = {
        id: Number(selectedOption?.value),  // Store value from search API
        value: selectedOption.value,  // Store value from search API
        investigationName: selectedOption.label,
      };

      // Check for duplicates - will check both id and investigationName
      if (isInvestigationDuplicate(newInv, managementPlan.investigations)) {
        toast.info(`Investigation "${selectedOption.label}" is already added`);
        setNewInvestigation(null);
        return;
      }

      setManagementPlan((prev) => ({
        ...prev,
        investigations: [...prev.investigations, newInv],
      }));
      setNewInvestigation(null);
      toast.success("Investigation added successfully");
    }
  }, [managementPlan.investigations, isInvestigationDuplicate]);

  const handleAsyncCreateInvestigation = async (name: string) => {
    try {
      const res = await fetcher(
        { path: `/user/invetigation-create` },
        {
          json: {
            name: name,
            isActive: true
          }
        }
      );

      if (res?.success) {
        return res.data;
      }
    } catch (error) {
      console.error("Error creating investigation:", error);
      throw error;
    }
  };

  const handleRemoveInvestigation = useCallback((index: number) => {
    setManagementPlan((prev) => ({
      ...prev,
      investigations: prev.investigations.filter((_, i) => i !== index),
    }));
    toast.success("Investigation removed");
  }, []);

  // Medication Handlers with Duplicate Prevention
  const handleRemoveMedication = useCallback((index: number) => {
    setManagementPlan((prev) => {
      const updated = prev.medications.filter((_, i) => i !== index);
      return {
        ...prev,
        medications: updated,
      };
    });

    if (onMedicationsChange) {
      const updated = medications.filter((_, i) => i !== index);
      onMedicationsChange(updated);
    }
    toast.success("Medication removed");
  }, [medications, onMedicationsChange]);

  // Advice Handlers with Duplicate Prevention
  const handleAddAdvice = useCallback(() => {
    if (!newAdvice.trim()) {
      toast.warning("Please enter advice text");
      return;
    }

    const newAdv: Advice = {
      adviceText: newAdvice.trim(),
    };

    if (isAdviceDuplicate(newAdv, managementPlan.advice)) {
      toast.info("This advice is already added");
      return;
    }

    setManagementPlan((prev) => ({
      ...prev,
      advice: [...prev.advice, newAdv],
    }));
    setNewAdvice("");
    toast.success("Advice added successfully");
  }, [newAdvice, managementPlan.advice, isAdviceDuplicate]);

  const handleRemoveAdvice = useCallback((index: number) => {
    setManagementPlan((prev) => ({
      ...prev,
      advice: prev.advice.filter((_, i) => i !== index),
    }));
    toast.success("Advice removed");
  }, []);

  // Follow-up Plan Handler
  const handleFollowUpPlanChange = useCallback((plan: ManagementPlan["followUpPlan"]) => {
    setManagementPlan((prev) => ({ ...prev, followUpPlan: plan }));
  }, []);

  // Speech Processing Handler
  const handleUseSpeech = useCallback(async () => {
    if (!transcribedText.trim()) {
      toast.error("No transcription available");
      return;
    }

    try {
      setIsProcessingSpeech(true);
      const res = await fetcher(
        { path: "/user/transcription-bifurcate" },
        { json: { transcriptionText: transcribedText } }
      );

      if (res.success && res.data) {
        await processSpeechData(
          res.data,
          setValue,
          onDataChange,
          setManagementPlan,
          handleSuperTemplateSelect,
          handleTemplateSelect
        );
        setShowSpeechModal(false);
        setTranscribedText("");
        toast.success("Speech data processed successfully");
      } else {
        toast.error("Failed to process transcription");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to process speech");
      console.error(err);
    } finally {
      setIsProcessingSpeech(false);
    }
  }, [
    transcribedText,
    setValue,
    onDataChange,
    handleSuperTemplateSelect,
    handleTemplateSelect,
    setIsProcessingSpeech,
    setShowSpeechModal,
    setTranscribedText,
  ]);

  // Cancel Changes Handler
  const handleCancelChanges = useCallback(() => {
    setHasUnsavedChanges(false);

    // Reset all states
    setManagementPlan({
      investigations: [],
      medications: [],
      advice: [],
      followUpPlan: {
        duration: "",
        customDuration: "",
        durationUnit: "Days",
        consultationMethod: "",
      },
      referralPlan: {
        isUnidocReferral: false,
        doctorName: "",
        reason: "",
      },
    });
    setExamFindings({});
    setSelectedReferralDoctor(null);

    if (onMedicationsChange) {
      onMedicationsChange([]);
    }

    onConfirmClose();
    toast.info("Changes discarded");
  }, [onConfirmClose, onMedicationsChange]);

  // Check if Edit Mode (Load Existing Note)
  const checkIfEditMode = useCallback(async () => {
    if (!activePatient?.id) return;

    try {
      const response = await fetcher(
        { path: "/user/get-notes-by-appointment" },
        { json: { appointmentId: activePatient.id } }
      );

      if (response?.success && response?.data && response.data.length > 0) {
        setIsEditMode(true);
        const existingNote = response.data[0];
        const noteContent = existingNote.noteContent;

        if (!noteContent) return;

        // Populate Chief Complaint and Clinical Summary
        if (noteContent.chiefComplaint) {
          setValue("chiefComplaint", noteContent.chiefComplaint);
          onDataChange("chiefComplaint", noteContent.chiefComplaint);
        }
        if (noteContent.clinicalSummary) {
          setValue("clinicalSummary", noteContent.clinicalSummary);
          onDataChange("clinicalSummary", noteContent.clinicalSummary);
        }

        // Get the latest vitals from history
        if (noteContent.vitalsHistory && noteContent.vitalsHistory.length > 0) {
          const latestVitals = noteContent.vitalsHistory[noteContent.vitalsHistory.length - 1];
          const vitalMappings: Array<{ key: string; dataKey: keyof ConsultationData }> = [
            { key: "bloodPressure", dataKey: "bloodPressure" },
            { key: "pulseRate", dataKey: "pulseRate" },
            { key: "bloodSugar", dataKey: "bloodSugar" },
            { key: "spo2", dataKey: "spo2" },
            { key: "temperature", dataKey: "temperature" },
            { key: "height", dataKey: "height" },
            { key: "weight", dataKey: "weight" },
            { key: "respiratoryRate", dataKey: "respiratoryRate" },
          ];

          vitalMappings.forEach(({ key, dataKey }) => {
            if (latestVitals[key]) {
              setValue(`vitals.${key}` as any, latestVitals[key]);
              onDataChange(dataKey, latestVitals[key]);
            }
          });
        }

        // Populate Physical Examination findings
        if (noteContent.physicalExaminationHistory && noteContent.physicalExaminationHistory.length > 0) {
          const latestPhysicalExam = noteContent.physicalExaminationHistory[noteContent.physicalExaminationHistory.length - 1];
          if (latestPhysicalExam.physicalExamination) {
            const newFindings: Record<string, "normal" | "abnormal"> = {};
            Object.entries(latestPhysicalExam.physicalExamination).forEach(([sectionId, sectionData]: [string, any]) => {
              if (sectionData.findings) {
                Object.entries(sectionData.findings).forEach(([finding, status]: [string, any]) => {
                  newFindings[`${sectionId}-${finding}`] = status;
                });
              }
            });
            setExamFindings(newFindings);
          }
        }

        // Populate Management Plan
        const latestInvestigations: Investigation[] = noteContent.investigationsHistory?.[noteContent.investigationsHistory.length - 1]?.investigations || [];
        const latestMedications: Medication[] = noteContent.medicationsHistory?.[noteContent.medicationsHistory.length - 1]?.medications || [];
        const latestAdvice: Advice[] = noteContent.adviceHistory?.[noteContent.adviceHistory.length - 1]?.advice || [];
        const latestFollowUp = noteContent.followUpPlanHistory?.[noteContent.followUpPlanHistory.length - 1]?.followUpPlan || {};
        const latestReferral: ReferralPlan = noteContent.referralPlanHistory?.[noteContent.referralPlanHistory.length - 1]?.referralPlan || {
          isUnidocReferral: false,
          doctorName: "",
          reason: "",
        };

        if (latestMedications && latestMedications.length > 0 && onMedicationsChange) {
          onMedicationsChange(latestMedications);
        }

        setManagementPlan({
          investigations: latestInvestigations,
          medications: latestMedications,
          advice: latestAdvice,
          followUpPlan: latestFollowUp.duration ? latestFollowUp : {
            duration: "",
            customDuration: "",
            durationUnit: "Days",
            consultationMethod: "",
          },
          referralPlan: latestReferral.doctorName || latestReferral.reason ? latestReferral : {
            isUnidocReferral: false,
            doctorName: "",
            reason: "",
          },
        });

        // If referral is populated and it's a Unidoc referral with doctorId, set the selected doctor
        if (latestReferral.isUnidocReferral && latestReferral.doctorId && latestReferral.doctorName) {
          setSelectedReferralDoctor({
            value: latestReferral.doctorId,
            label: latestReferral.doctorName,
          });
        }
      }
    } catch (error) {
      console.error("Error checking edit mode:", error);
    }
  }, [activePatient?.id, setValue, onDataChange, onMedicationsChange]);

  useEffect(() => {
    checkIfEditMode();
  }, [checkIfEditMode]);
  // Form Submission
  const onSubmit: SubmitHandler<ConsultationNoteFormData> = async (data) => {
    setIsSubmitting(true);

    const physicalExaminationData: Record<
      string,
      { findings: Record<string, "normal" | "abnormal"> }
    > = {};

    activePhysicalExams.forEach((section: any) => {
      const sectionFindings: Record<string, "normal" | "abnormal"> = {};
      section.findings.forEach((finding: string) => {
        const findingKey = `${section.id}-${finding}`;
        const status = examFindings[findingKey];
        if (status) sectionFindings[finding] = status;
      });
      if (Object.keys(sectionFindings).length > 0) {
        physicalExaminationData[section.id] = { findings: sectionFindings };
      }
    });

    const submissionData = {
      chiefComplaint: data.chiefComplaint,
      clinicalSummary: data.clinicalSummary,
      language: data.language,
      timestamp: new Date().toISOString(),
      vitals: data.vitals,
      physicalExamination:
        Object.keys(physicalExaminationData).length > 0
          ? physicalExaminationData
          : undefined,
      managementPlan: {
        investigations:
          managementPlan.investigations.length > 0
            ? managementPlan.investigations
            : undefined,
        medications:
          managementPlan.medications.length > 0
            ? managementPlan.medications
            : undefined,
        advice:
          managementPlan.advice.length > 0 ? managementPlan.advice : undefined,
        followUpPlan: managementPlan.followUpPlan.duration
          ? managementPlan.followUpPlan
          : undefined,
        referralPlan: (managementPlan?.referralPlan?.doctorName || managementPlan?.referralPlan?.reason)
          ? managementPlan?.referralPlan
          : undefined,
      },
    };

    try {
      const response = await fetcher(
        { path: "/user/create-note" },
        {
          json: {
            patientId: activePatient.patientId,
            appointmentId: activePatient.id,
            noteContent: submissionData,
          },
        }
      );

      if (response && response.pdfBase64) {
        toast.success(response.message || "Consultation note created successfully!");

        // Download PDF
        const byteCharacters = atob(response.pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "application/pdf" });

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = response.fileName || `consultation_note_${activePatient.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setHasUnsavedChanges(false);

        // Close current tab + handle navigation
        const currentTabIndex = activeTabIndex;
        const currentTabs = useConsultationStore.getState().tabs;

        // Remove the current tab
        const updatedTabs = currentTabs.filter((_, idx) => idx !== currentTabIndex);

        // Update tabs in store
        useConsultationStore.setState({ tabs: updatedTabs });

        if (updatedTabs.length === 0) {
          window.location.href = "/visits";
        } else {
          let newActiveIndex = currentTabIndex;
          if (newActiveIndex >= updatedTabs.length) {
            newActiveIndex = updatedTabs.length - 1;
          }
          useConsultationStore.setState({ activeTabIndex: newActiveIndex });
        }

        // Reset form / local states
        setManagementPlan({
          investigations: [],
          medications: [],
          advice: [],
          followUpPlan: {
            duration: "",
            customDuration: "",
            durationUnit: "Days",
            consultationMethod: "",
          },
          referralPlan: {
            isUnidocReferral: false,
            doctorName: "",
            reason: "",
          },
        });
        setExamFindings({});
        setSelectedReferralDoctor(null);
      } else {
        toast.warn("Note saved but PDF was not generated.");
      }
    } catch (error) {
      console.error("Error saving consultation note:", error);
      toast.error("Failed to save consultation note. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };
  console.log("managementPlan", managementPlan)
  // Rendering
  if (isLoading) {
    return (
      <Box flex={1} overflowY="auto" bg="gray.50">
        <Center h="400px">
          <Spinner size="xl" color="teal.500" />
        </Center>
      </Box>
    );
  }

  return (
    <Box flex={1} overflowX="hidden" overflowY="auto" bg="gray.50" position="relative">
      <Box p={3}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack spacing={2} align="stretch">
            {/* Header */}
            <Flex justify="space-between" align="center">
              <Text fontSize="xl" fontWeight="bold" color="gray.800">
                Write Consultation Note
              </Text>
              <Flex gap={2}>
                <Tooltip
                  label={isRecording ? "Stop Recording" : "Start Voice Recording"}
                  placement="bottom"
                >
                  <IconButton
                    icon={
                      isRecording ? (
                        <Box display="flex" alignItems="center" gap={1}>
                          <Box
                            as="span"
                            display="inline-block"
                            w="8px"
                            h="8px"
                            borderRadius="50%"
                            bg="red.500"
                            animation="pulse 1.5s ease-in-out infinite"
                          />
                        </Box>
                      ) : (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" x2="12" y1="19" y2="22" />
                        </svg>
                      )
                    }
                    colorScheme={isRecording ? "red" : "purple"}
                    variant={isRecording ? "solid" : "outline"}
                    size="sm"
                    aria-label={isRecording ? "Stop Recording" : "Start Voice Recording"}
                    onClick={() => {
                      if (isRecording) stopRecording();
                      else startRecording();
                    }}
                  />
                </Tooltip>
                <Tooltip
                  label={
                    showCds
                      ? "Close Clinical Decision Support"
                      : "Show Clinical Decision Support"
                  }
                  placement="bottom"
                >
                  <IconButton
                    icon={showCds ? <X size={16} /> : <Brain size={16} />}
                    colorScheme={showCds ? "red" : "blue"}
                    variant={showCds ? "solid" : "outline"}
                    size="sm"
                    aria-label={
                      showCds
                        ? "Close Clinical Decision Support"
                        : "Show Clinical Decision Support"
                    }
                    onClick={() => setShowCds(!showCds)}
                  />
                </Tooltip>
              </Flex>
            </Flex>

            {/* Layout - Wide or Normal */}
            {isWideLayout ? (
              <Box display="flex" flexDirection="column" gap={4} height="100%">
                <Box display="grid" gridTemplateColumns="1fr 1fr 1fr" gap={4} minHeight="300px" mb={4}>
                  <Card display="flex" flexDirection="column" gap={3} p={1}>
                    <ChiefComplaintSection
                      control={control}
                      errors={errors}
                      onDataChange={onDataChange}
                      isWideLayout={isWideLayout}
                    />
                    <ClinicalSummarySection
                      control={control}
                      errors={errors}
                      onDataChange={onDataChange}
                      isWideLayout={isWideLayout}
                    />
                  </Card>

                  {(user.roles === ROLE.PEDIATRIC_DOCTOR || user.roles === ROLE.DOCTOR) && (
                    <Card boxShadow="sm" width="100%">
                      <CardBody
                        role="button"
                        tabIndex={0}
                        onClick={onOpenMilestonePanel}
                        cursor="pointer"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        backgroundColor="white"
                        borderWidth={2}
                        borderStyle="dashed"
                        borderColor="gray.300"
                        p={1}
                        _hover={{ bg: "gray.50" }}
                        _active={{ bg: "gray.100" }}
                        _focusVisible={{ outline: "2px solid", outlineColor: "teal.400" }}
                      >
                        <Plus size={14} />
                        <span style={{ fontSize: "18px", fontWeight: 600 }}>Add Milestone</span>
                      </CardBody>
                    </Card>
                  )}

                  <VitalsSection
                    errors={errors}
                    control={control}
                    activeVitals={activeVitals}
                    onDataChange={onDataChange}
                    isWideLayout={isWideLayout}
                  />
                  <PhysicalExaminationSection
                    activePhysicalExams={activePhysicalExams}
                    examFindings={examFindings}
                    onToggleFinding={toggleExamFinding}
                    onSetFindingStatus={setExamFindingStatus}
                    isWideLayout={isWideLayout}
                  />
                </Box>

                <Box display="flex" flexDirection="column" gap={4} flex="1">
                  <Flex justify="space-between" align="center" mb={2}>
                    <Text fontSize="lg" fontWeight="bold" color="gray.700">Management & Plan</Text>
                    <Menu>
                      <MenuButton
                        as={Button}
                        rightIcon={<ChevronDown size={14} />}
                        colorScheme="teal"
                        size="sm"
                        isLoading={isLoadingTemplates}
                      >
                        Super Templates
                      </MenuButton>
                      <MenuList maxH="300px" overflowY="auto">
                        {superTemplates.map((template) => {
                          const isApplied = isTemplateApplied(template.id);
                          return (
                            <MenuItem
                              key={template.id}
                              onClick={() => {
                                if (isApplied) {
                                  handleSuperTemplateDeselect(template.id);
                                } else {
                                  handleSuperTemplateSelect(template.id);
                                }
                              }}
                              icon={isApplied ? (
                                <Box
                                  as="span"
                                  display="inline-flex"
                                  alignItems="center"
                                  justifyContent="center"
                                  w="16px"
                                  h="16px"
                                  borderRadius="sm"
                                  bg="teal.500"
                                  color="white"
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                </Box>
                              ) : undefined}
                              bg={isApplied ? "teal.50" : undefined}
                              fontWeight={isApplied ? "bold" : "normal"}
                            >
                              {template.name}
                            </MenuItem>
                          );
                        })}
                      </MenuList>
                    </Menu>
                  </Flex>

                  <Box display="grid" gridTemplateColumns="1fr 1fr" gap={4}>
                    <InvestigationsSection
                      investigations={managementPlan.investigations}
                      templates={investigationTemplates}
                      newInvestigation={newInvestigation}
                      onTemplateSelect={(id) => handleTemplateSelect(id, "INVESTIGATION")}
                      onTemplateDeselect={handleTemplateDeselect}
                      isTemplateApplied={isTemplateApplied}
                      onInvestigationChange={handleInvestigationChange}
                      onRemoveInvestigation={handleRemoveInvestigation}
                      loadInvestigations={loadInvestigations}
                      isWideLayout={isWideLayout}
                      onCreateInvestigation={handleAsyncCreateInvestigation}
                    />
                    <MedicationsSection
                      medications={managementPlan.medications}
                      templates={medicationTemplates}
                      onTemplateSelect={(id) => handleTemplateSelect(id, "MEDICATION")}
                      onTemplateDeselect={handleTemplateDeselect}
                      isTemplateApplied={isTemplateApplied}
                      onEditMedication={onEditMedication}
                      onAddMedication={onOpenMedicationPanel || (() => { })}
                      onRemoveMedication={handleRemoveMedication}
                      isWideLayout={isWideLayout}
                    />
                  </Box>

                  <Box display="grid" gridTemplateColumns="1fr 1fr" gap={4}>
                    <AdviceSection
                      advice={managementPlan.advice}
                      templates={adviceTemplates}
                      newAdvice={newAdvice}
                      onNewAdviceChange={setNewAdvice}
                      onTemplateSelect={(id) => handleTemplateSelect(id, "ADVICE")}
                      onTemplateDeselect={handleTemplateDeselect}
                      isTemplateApplied={isTemplateApplied}
                      onAddAdvice={handleAddAdvice}
                      onRemoveAdvice={handleRemoveAdvice}
                      isWideLayout={isWideLayout}
                    />
                    <FollowUpPlanSection
                      followUpPlan={managementPlan.followUpPlan}
                      onFollowUpPlanChange={handleFollowUpPlanChange}
                      isWideLayout={isWideLayout}
                    />
                  </Box>
                </Box>
              </Box>
            ) : (
              <>
                <ChiefComplaintSection
                  control={control}
                  errors={errors}
                  onDataChange={onDataChange}
                  isWideLayout={isWideLayout}
                />
                <ClinicalSummarySection
                  control={control}
                  errors={errors}
                  onDataChange={onDataChange}
                  isWideLayout={isWideLayout}
                />
                {(user.roles === ROLE.PEDIATRIC_DOCTOR || user.roles === ROLE.DOCTOR) && (
                  <Card boxShadow="sm" width="100%">
                    <CardBody
                      role="button"
                      tabIndex={0}
                      onClick={onOpenMilestonePanel}
                      cursor="pointer"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      backgroundColor="white"
                      borderWidth={2}
                      borderStyle="dashed"
                      borderColor="gray.300"
                      p={1}
                      _hover={{ bg: "gray.50" }}
                      _active={{ bg: "gray.100" }}
                      _focusVisible={{ outline: "2px solid", outlineColor: "teal.400" }}
                    >
                      <Plus size={14} />
                      <span style={{ fontSize: "18px", fontWeight: 600 }}>Add Milestone</span>
                    </CardBody>
                  </Card>
                )}
                <VitalsSection
                  errors={errors}
                  control={control}
                  activeVitals={activeVitals}
                  onDataChange={onDataChange}
                  isWideLayout={isWideLayout}
                />
                <PhysicalExaminationSection
                  activePhysicalExams={activePhysicalExams}
                  examFindings={examFindings}
                  onToggleFinding={toggleExamFinding}
                  onSetFindingStatus={setExamFindingStatus}
                  isWideLayout={isWideLayout}
                />
                <Card boxShadow="sm">
                  <CardBody padding="12px">
                    <Flex justify="space-between" align="center" mb={2}>
                      <Text fontWeight="bold" color="gray.700">Management & Plan</Text>
                      <Menu>
                        <MenuButton
                          as={Button}
                          rightIcon={<ChevronDown size={14} />}
                          colorScheme="teal"
                          size="sm"
                          isLoading={isLoadingTemplates}
                        >
                          Super Templates
                        </MenuButton>
                        <MenuList maxH="300px" overflowY="auto">
                          {superTemplates.map((template) => {
                            const isApplied = isTemplateApplied(template.id);
                            return (
                              <MenuItem
                                key={template.id}
                                onClick={() => {
                                  if (isApplied) {
                                    handleSuperTemplateDeselect(template.id);
                                  } else {
                                    handleSuperTemplateSelect(template.id);
                                  }
                                }}
                                icon={isApplied ? (
                                  <Box
                                    as="span"
                                    display="inline-flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    w="16px"
                                    h="16px"
                                    borderRadius="sm"
                                    bg="teal.500"
                                    color="white"
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  </Box>
                                ) : undefined}
                                bg={isApplied ? "teal.50" : undefined}
                                fontWeight={isApplied ? "bold" : "normal"}
                              >
                                {template.name}
                              </MenuItem>
                            );
                          })}
                        </MenuList>
                      </Menu>
                    </Flex>
                    <VStack spacing={4} align="stretch">
                      <InvestigationsSection
                        investigations={managementPlan.investigations}
                        templates={investigationTemplates}
                        newInvestigation={newInvestigation}
                        onTemplateSelect={(id) => handleTemplateSelect(id, "INVESTIGATION")}
                        onTemplateDeselect={handleTemplateDeselect}
                        isTemplateApplied={isTemplateApplied}
                        onInvestigationChange={handleInvestigationChange}
                        onRemoveInvestigation={handleRemoveInvestigation}
                        loadInvestigations={loadInvestigations}
                        isWideLayout={isWideLayout}
                        onCreateInvestigation={handleAsyncCreateInvestigation}
                      />
                      <MedicationsSection
                        medications={managementPlan.medications}
                        templates={medicationTemplates}
                        onTemplateSelect={(id) => handleTemplateSelect(id, "MEDICATION")}
                        onTemplateDeselect={handleTemplateDeselect}
                        isTemplateApplied={isTemplateApplied}
                        onAddMedication={onOpenMedicationPanel || (() => { })}
                        onRemoveMedication={handleRemoveMedication}
                        onEditMedication={onEditMedication}
                        isWideLayout={isWideLayout}
                      />
                      <AdviceSection
                        advice={managementPlan.advice}
                        templates={adviceTemplates}
                        newAdvice={newAdvice}
                        onNewAdviceChange={setNewAdvice}
                        onTemplateSelect={(id) => handleTemplateSelect(id, "ADVICE")}
                        onTemplateDeselect={handleTemplateDeselect}
                        isTemplateApplied={isTemplateApplied}
                        onAddAdvice={handleAddAdvice}
                        onRemoveAdvice={handleRemoveAdvice}
                        isWideLayout={isWideLayout}
                      />
                      <FollowUpPlanSection
                        followUpPlan={managementPlan.followUpPlan}
                        onFollowUpPlanChange={handleFollowUpPlanChange}
                        isWideLayout={isWideLayout}
                      />
                    </VStack>
                  </CardBody>
                </Card>

                {/* Referral Management Section */}
                <Box p={4} borderWidth={1} borderRadius="md" bg="gray.50">
                  <Text fontWeight="bold" fontSize="sm" color="orange.600" mb={3}>
                    Referral Management
                  </Text>

                  <VStack spacing={3} align="stretch">
                    <Box>
                      <HStack spacing={3}>
                        <Button
                          size="sm"
                          variant={managementPlan?.referralPlan?.isUnidocReferral ? "solid" : "outline"}
                          colorScheme={managementPlan?.referralPlan?.isUnidocReferral ? "orange" : "gray"}
                          onClick={() => {
                            setManagementPlan((prev) => ({
                              ...prev,
                              referralPlan: {
                                ...prev.referralPlan,
                                isUnidocReferral: true,
                                doctorName: "",
                              }
                            }));
                            setSelectedReferralDoctor(null);
                          }}
                        >
                          Unidoc Referral
                        </Button>
                        <Button
                          size="sm"
                          variant={!managementPlan?.referralPlan?.isUnidocReferral ? "solid" : "outline"}
                          colorScheme={!managementPlan?.referralPlan?.isUnidocReferral ? "orange" : "gray"}
                          onClick={() => {
                            setManagementPlan((prev) => ({
                              ...prev,
                              referralPlan: {
                                ...prev.referralPlan,
                                isUnidocReferral: false,
                                doctorId: undefined,
                              }
                            }));
                            setSelectedReferralDoctor(null);
                          }}
                        >
                          External Referral
                        </Button>
                      </HStack>
                    </Box>

                    <Box>
                      <Text fontSize="xs" fontWeight="medium" mb={2} color="gray.600">
                        {managementPlan?.referralPlan?.isUnidocReferral ? "Select Doctor" : "Doctor Name"}
                      </Text>
                      {managementPlan?.referralPlan?.isUnidocReferral ? (
                        <AsyncSelect
                          placeholder="Search doctor by name"
                          isClearable
                          loadOptions={findDoctors}
                          onChange={(doctor) => {
                            setSelectedReferralDoctor(doctor);
                            setManagementPlan((prev) => ({
                              ...prev,
                              referralPlan: {
                                ...prev.referralPlan,
                                doctorId: doctor?.value,
                                doctorName: doctor?.label || "",
                              }
                            }));
                          }}
                          value={selectedReferralDoctor}
                          cacheOptions
                          defaultOptions
                        />
                      ) : (
                        <Input
                          size="sm"
                          placeholder="Enter doctor name"
                          value={managementPlan?.referralPlan?.doctorName}
                          onChange={(e) =>
                            setManagementPlan((prev) => ({
                              ...prev,
                              referralPlan: {
                                ...prev.referralPlan,
                                doctorName: e.target.value,
                              }
                            }))
                          }
                        />
                      )}
                    </Box>

                    <Box>
                      <Text fontSize="xs" fontWeight="medium" mb={2} color="gray.600">
                        Reason for Referral
                      </Text>
                      <Textarea
                        size="sm"
                        placeholder="Enter reason for referral..."
                        value={managementPlan?.referralPlan?.reason}
                        onChange={(e) =>
                          setManagementPlan((prev) => ({
                            ...prev,
                            referralPlan: {
                              ...prev.referralPlan,
                              reason: e.target.value,
                            }
                          }))
                        }
                        rows={3}
                      />
                    </Box>
                  </VStack>
                </Box>
              </>
            )}

            {/* Submit & Cancel Buttons */}
            <Flex justify="flex-end" mt={6} gap={3}>
              {hasUnsavedChanges && (
                <Button
                  colorScheme="red"
                  variant="outline"
                  size="md"
                  onClick={onConfirmOpen}
                  px={8}
                >
                  Discard Changes
                </Button>
              )}
              <Button
                leftIcon={<Save size={16} />}
                colorScheme="teal"
                type="button"
                size="md"
                isLoading={isSubmitting}
                onClick={onOpen}
                loadingText="Submitting..."
                px={8}
              >
                E-Sign and Submit
              </Button>
            </Flex>
          </VStack>

          {/* Language Selection Modal */}
          <LanguageSelectModal
            isOpen={isOpen}
            onClose={onClose}
            defaultValue={selectedLanguage}
            title="Select document language"
            subtitle="This will be used for the e-sign + final submission."
            confirmText="Proceed"
            onSelected={(lang) => {
              setValue("language", lang, { shouldDirty: true, shouldValidate: true });
              onClose();
              handleSubmit(onSubmit)();
            }}
            closeOnOverlayClick={false}
          />

          {/* Confirm Discard Modal */}
          <Modal isOpen={isConfirmOpen} onClose={onConfirmClose} isCentered>
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Discard Changes?</ModalHeader>
              <ModalCloseButton />
              <ModalBody>
                Are you sure you want to discard all unsaved changes? This action cannot be undone.
              </ModalBody>
              <ModalFooter gap={3}>
                <Button variant="ghost" onClick={onConfirmClose}>Cancel</Button>
                <Button colorScheme="red" onClick={handleCancelChanges}>Discard</Button>
              </ModalFooter>
            </ModalContent>
          </Modal>
        </form>
      </Box>

      {/* Speech Recording Modal */}
      <SpeechRecordingModal
        isOpen={showSpeechModal}
        onClose={resetSpeech}
        isProcessing={isProcessingSpeech}
        transcribedText={transcribedText}
        onTranscribedTextChange={setTranscribedText}
        onApply={handleUseSpeech}
      />
    </Box>
  );
};

export default ConsultationNote;