import { UseFormSetValue } from "react-hook-form";
import { toast } from "react-toastify";

interface ManagementPlan {
  investigations: Array<{
    investigationName: string;
    templateId?: number;
  }>;
  medications: Array<{
    medicineName: string;
    dosage: string;
    duration: string;
    when?: string;
    remark?: string;
    templateId?: number;
  }>;
  advice: Array<{
    adviceText: string;
    templateId?: number;
  }>;
  followUpPlan: {
    duration: string;
    customDuration: string;
    durationUnit: string;
    consultationMethod: string;
  };
}

export const processSpeechData = async (
  data: any,
  setValue: UseFormSetValue<any>,
  onDataChange: (field: string, value: string) => void,
  setManagementPlan: React.Dispatch<React.SetStateAction<ManagementPlan>>,
  handleSuperTemplateSelect?: (templateId: number) => Promise<void>,
  handleTemplateSelect?: (templateId: number, type: string) => Promise<void>
) => {
  // Chief Complaint
  if (data.chief_complaint) {
    setValue("chiefComplaint", data.chief_complaint);
    onDataChange("chiefComplaint", data.chief_complaint);
  }

  // Clinical Summary
  if (data.clinical_summary) {
    setValue("clinicalSummary", data.clinical_summary);
    onDataChange("clinicalSummary", data.clinical_summary);
  }

  // Vitals
  if (data.vitals_examination) {
    const vitals = data.vitals_examination;
    const vitalMappings = [
      { key: "bp", field: "bloodPressure", formField: "vitals.bloodPressure" },
      { key: "pr", field: "pulseRate", formField: "vitals.pulseRate" },
      { key: "rbs", field: "bloodSugar", formField: "vitals.bloodSugar" },
      { key: "spo2", field: "spo2", formField: "vitals.spo2" },
      { key: "temperature", field: "temperature", formField: "vitals.temperature" },
      { key: "rr", field: "respiratoryRate", formField: "vitals.respiratoryRate" },
      { key: "height", field: "height", formField: "vitals.height" },
      { key: "weight", field: "weight", formField: "vitals.weight" },
      { key: "bmi", field: "bmi", formField: "vitals.bmi" },
    ];

    vitalMappings.forEach(({ key, field, formField }) => {
      if (vitals[key]) {
        setValue(formField, vitals[key]);
        onDataChange(field, vitals[key]);
      }
    });
  }

  // Investigations
  if (data.investigations && Array.isArray(data.investigations) && data.investigations.length > 0) {
    setManagementPlan((prev) => ({
      ...prev,
      investigations: [
        ...prev.investigations,
        ...data.investigations.map((inv: any) => ({
          investigationName: inv.investigation || "",
        })),
      ],
    }));
  }

  // Medications
  const medicationSource = data.medication_data && data.medication_data.length > 0
    ? data.medication_data
    : data.medications;

  if (medicationSource && Array.isArray(medicationSource) && medicationSource.length > 0) {
    setManagementPlan((prev) => ({
      ...prev,
      medications: [
        ...prev.medications,
        ...medicationSource.map((med: any) => ({
          medicineName: med.medication || "",
          dosage: med.dose || med.dosage || "",
          duration: med.duration || "",
          when: med.medication_when || "",
          remark: med.medication_when || med.remarks || "",
        })),
      ],
    }));
  }

  // Super Templates
  if (data.super_templates && Array.isArray(data.super_templates) && data.super_templates.length > 0 && handleSuperTemplateSelect) {
    const suggestedTemplate = data.super_templates[0];
    const templateId = parseInt(suggestedTemplate.super_template_id);
    if (!isNaN(templateId)) {
      toast.info(`AI suggested template: ${suggestedTemplate.template_name}`);
      await handleSuperTemplateSelect(templateId);
    }
  }

  // Investigation Templates
  if (data.investigations && data.investigations.length > 0 && handleTemplateSelect) {
    for (let i = 0; i < data.investigations.length; i++) {
      if (parseInt(data.investigations[i]?.investigation_id) > 0) {
        await handleTemplateSelect(
          data.investigations[i]?.investigation_id,
          "INVESTIGATION"
        );
      }
    }
  }

  // Medicine Templates
  if (data.medicine_templates && data.medicine_templates.length > 0 && handleTemplateSelect) {
    for (let i = 0; i < data.medicine_templates.length; i++) {
      await handleTemplateSelect(
        data.medicine_templates[i]?.id,
        "MEDICATION"
      );
    }
  }

  // Advice
  if (data.advice) {
    const adviceText = typeof data.advice === "string" ? data.advice : "";
    if (adviceText.trim()) {
      setManagementPlan((prev) => ({
        ...prev,
        advice: [...prev.advice, { adviceText }],
      }));
    }
  }

  // Follow-up Plan
  if (data.follow_up) {
    if (data.follow_up?.direct_follow_up) {
      setManagementPlan((prev) => ({
        ...prev,
        followUpPlan: {
          ...prev.followUpPlan,
          duration: data.follow_up.direct_follow_up,
        },
      }));
    }
    if (data.follow_up?.is_custome) {
      setManagementPlan((prev) => ({
        ...prev,
        followUpPlan: {
          ...prev.followUpPlan,
          durationUnit: data.follow_up.duration_period,
          customDuration: data.follow_up.duration,
        },
      }));
    }
  }

  // Visit Type
  if (data.visit_type && data.visit_type.trim()) {
    setManagementPlan((prev) => ({
      ...prev,
      followUpPlan: {
        ...prev.followUpPlan,
        consultationMethod: data.visit_type,
      },
    }));
  }

  toast.success("Speech data applied successfully");
};