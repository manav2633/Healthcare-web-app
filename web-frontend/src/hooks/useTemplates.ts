import { useState, useEffect, useCallback } from "react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

export interface Investigation {
  id?: number;  // from template view API
  value?: number;  // from /user/investigations API
  investigationName: string;
  templateId?: number;
}
export interface Medication {
  id?: string;
  medicineName: string;
  form?: string;
  strength?: string;
  dosage: string;
  duration: string;
  medication_varient_id: number;  // Primary field for comparison
  medication_varient_key: string;
  composition_display?: string;
  form_id: number;
  strength_id: number;
  medicine_id: number;
  when?: string;
  remark?: string;
  templateId?: number;
  // Support for template API format (camelCase) - these will be converted
  medicationVarientId?: number;
  medicationVarientKey?: string;
}

interface Advice {
  id?: number;
  adviceText: string;
  templateId?: number;
}

interface Template {
  id: number;
  name: string;
  type: string;
  description: string;
  investigations?: Investigation[];
  medications?: Medication[];
  advice?: Advice[];
}

interface SuperTemplate {
  id: number;
  name: string;
  description: string;
  investigations?: Template[];
  medications?: Template[];
  advice?: Template[];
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

export const useTemplates = () => {
  const [superTemplates, setSuperTemplates] = useState<SuperTemplate[]>([]);
  const [investigationTemplates, setInvestigationTemplates] = useState<Template[]>([]);
  const [medicationTemplates, setMedicationTemplates] = useState<Template[]>([]);
  const [adviceTemplates, setAdviceTemplates] = useState<Template[]>([]);
  const [selectedSuperTemplate, setSelectedSuperTemplate] = useState<SuperTemplate | null>(null);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [appliedTemplates, setAppliedTemplates] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadAllTemplates();
  }, []);

  const loadAllTemplates = async () => {
    setIsLoadingTemplates(true);
    try {
      const [superRes, invRes, medRes, advRes] = await Promise.all([
        fetcher({ path: "/super-templates/list" }),
        fetcher({ path: "/templates/get-by-type" }, { json: { type: "INVESTIGATION" } }),
        fetcher({ path: "/templates/get-by-type" }, { json: { type: "MEDICATION" } }),
        fetcher({ path: "/templates/get-by-type" }, { json: { type: "ADVICE" } }),
      ]);

      if (superRes) setSuperTemplates(superRes);
      if (invRes) setInvestigationTemplates(invRes);
      if (medRes) setMedicationTemplates(medRes);
      if (advRes) setAdviceTemplates(advRes);
    } catch (err) {
      console.error("Error loading templates:", err);
      toast.error("Failed to load templates");
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  // Helper function to check if medication already exists
  // Helper function to check if medication already exists
  const isMedicationDuplicate = useCallback(
    (
      newMed: Medication,
      existingMedications: Medication[]
    ): boolean => {
      // Check by medication_varient_id (from manual add) or medicationVarientId (from templates)
      const variantId = newMed.medication_varient_id || (newMed as any).medicationVarientId;

      return existingMedications.some((med) => {
        const existingVariantId = med.medication_varient_id || (med as any).medicationVarientId;
        return existingVariantId === variantId;
      });
    },
    []
  );

  // Helper function to check if investigation already exists
  // Helper function to check if investigation already exists
  const isInvestigationDuplicate = useCallback(
    (
      newInv: Investigation,
      existingInvestigations: Investigation[]
    ): boolean => {
      // Check by id first (from template view API - field name: "id")
      if (newInv.id) {
        const existsById = existingInvestigations.some((inv) => inv.id === newInv.id);
        if (existsById) return true;
      }

      // Check by investigationName (exact match, case-insensitive)
      const normalizedName = newInv.investigationName.toLowerCase().trim();
      return existingInvestigations.some(
        (inv) => inv.investigationName.toLowerCase().trim() === normalizedName
      );
    },
    []
  );
  // Helper function to check if advice already exists
  // Helper function to check if advice already exists
  const isAdviceDuplicate = useCallback(
    (
      newAdv: Advice,
      existingAdvice: Advice[]
    ): boolean => {
      // Check by id first (from template view API - field name: "id")
      if (newAdv.id) {
        const existsById = existingAdvice.some((adv) => adv.id === newAdv.id);
        if (existsById) return true;
      }

      // Fallback to text comparison (exact match, case-insensitive)
      const normalizedText = newAdv.adviceText.toLowerCase().trim();
      return existingAdvice.some(
        (adv) => adv.adviceText.toLowerCase().trim() === normalizedText
      );
    },
    []
  );

  const handleSuperTemplateSelect = useCallback(
    async (templateId: number, currentPlan: ManagementPlan): Promise<ManagementPlan> => {
      if (appliedTemplates.has(templateId)) {
        toast.warning("This template is already applied");
        return currentPlan;
      }

      try {
        const response = await fetcher(
          { path: "/super-templates/detail" },
          { json: { id: templateId } }
        );

        if (response) {
          let addedCount = 0;
          let skippedCount = 0;

          // Process investigations
          const newInvestigations: Investigation[] = [];
          const invTemplates = response.investigations || [];

          invTemplates.forEach((t: Template) => {
            (t.investigations || []).forEach((inv: Investigation) => {
              const invWithTemplate = { ...inv, templateId };
              if (!isInvestigationDuplicate(invWithTemplate, [...currentPlan.investigations, ...newInvestigations])) {
                newInvestigations.push(invWithTemplate);
                addedCount++;
              } else {
                skippedCount++;
              }
            });
          });

          // Process medications
          // Process medications in handleSuperTemplateSelect
          const newMedications: Medication[] = [];
          const medTemplates = response.medications || [];

          medTemplates.forEach((t: Template) => {
            (t.medications || []).forEach((med: any) => {
              const medWithTemplate: Medication = {
                medicineName: med.medicineName,
                form: med.form,
                strength: med.strength,
                dosage: med.dosage,
                duration: med.duration,
                // Handle both formats
                medication_varient_id: med.medicationVarientId || med.medication_varient_id,
                medication_varient_key: med.medicationVarientKey || med.medication_varient_key,
                composition_display: med.compositionDisplay || med.composition_display,
                form_id: med.formId || med.form_id,
                strength_id: med.strengthId || med.strength_id,
                medicine_id: med.medicineId || med.medicine_id,
                when: med.when || "",
                remark: med.remark || "",
                templateId,
              };

              if (!isMedicationDuplicate(medWithTemplate, [...currentPlan.medications, ...newMedications])) {
                newMedications.push(medWithTemplate);
                addedCount++;
              } else {
                skippedCount++;
                console.log(`Skipping duplicate medication: ${med.medicineName} (variant: ${medWithTemplate.medication_varient_id})`);
              }
            });
          });

          // Process advice
          const newAdvice: Advice[] = [];
          const advTemplates = response.advice || [];

          advTemplates.forEach((t: Template) => {
            (t.advice || []).forEach((adv: Advice) => {
              const advWithTemplate = { ...adv, templateId };
              if (!isAdviceDuplicate(advWithTemplate, [...currentPlan.advice, ...newAdvice])) {
                newAdvice.push(advWithTemplate);
                addedCount++;
              } else {
                skippedCount++;
              }
            });
          });

          setSelectedSuperTemplate(response);
          setAppliedTemplates((prev) => new Set(prev).add(templateId));

          if (skippedCount > 0) {
            toast.info(`Template applied: ${addedCount} items added, ${skippedCount} duplicates skipped`);
          } else if (addedCount > 0) {
            toast.success(`Template applied: ${addedCount} items added`);
          }

          return {
            ...currentPlan,
            investigations: [...currentPlan.investigations, ...newInvestigations],
            medications: [...currentPlan.medications, ...newMedications],
            advice: [...currentPlan.advice, ...newAdvice],
          };
        }
        return currentPlan;
      } catch (error) {
        console.error("Error loading super template details:", error);
        toast.error("Failed to load template details");
        return currentPlan;
      }
    },
    [appliedTemplates, isInvestigationDuplicate, isMedicationDuplicate, isAdviceDuplicate]
  );

  const handleTemplateSelect = useCallback(
    async (
      templateId: number,
      type: string,
      currentPlan: ManagementPlan
    ): Promise<ManagementPlan> => {
      if (appliedTemplates.has(templateId)) {
        toast.warning("This template is already applied");
        return currentPlan;
      }

      try {
        const response = await fetcher(
          { path: "/templates/view" },
          { json: { id: templateId } }
        );

        if (response) {
          setAppliedTemplates((prev) => new Set(prev).add(templateId));

          const newPlan = { ...currentPlan };
          let addedCount = 0;
          let skippedCount = 0;

          if (type === "INVESTIGATION") {
            const newInvestigations: Investigation[] = [];

            (response.investigations || []).forEach((inv: Investigation) => {
              const invWithTemplate = { ...inv, templateId };
              console.log("response.investigations", response.investigations)
              console.log("currentPlan.investigations", currentPlan.investigations)
              if (!isInvestigationDuplicate(invWithTemplate, [...currentPlan.investigations, ...newInvestigations])) {
                newInvestigations.push(invWithTemplate);
                addedCount++;
              } else {
                skippedCount++;
              }
            });

            newPlan.investigations = [...currentPlan.investigations, ...newInvestigations];
            console.log("newPlan.investigations", newPlan.investigations)

          } else if (type === "MEDICATION") {
            const newMedications: Medication[] = [];

            // Transform medications from camelCase to snake_case format
            (response.medications || []).forEach((med: any) => {
              const transformedMed: Medication = {
                medicineName: med.medicineName,
                form: med.form,
                strength: med.strength,
                dosage: med.dosage,
                duration: med.duration,
                // Handle both formats: medicationVarientId (template) and medication_varient_id (manual)
                medication_varient_id: med.medicationVarientId || med.medication_varient_id,
                medication_varient_key: med.medicationVarientKey || med.medication_varient_key,
                composition_display: med.compositionDisplay || med.composition_display,
                form_id: med.formId || med.form_id,
                strength_id: med.strengthId || med.strength_id,
                medicine_id: med.medicineId || med.medicine_id,
                when: med.when || "",
                remark: med.remark || "",
                templateId,
              };

              if (!isMedicationDuplicate(transformedMed, [...currentPlan.medications, ...newMedications])) {
                newMedications.push(transformedMed);
                addedCount++;
              } else {
                skippedCount++;
                console.log(`Skipping duplicate medication: ${med.medicineName} (variant: ${transformedMed.medication_varient_id})`);
              }
            });

            newPlan.medications = [...currentPlan.medications, ...newMedications];
          } else if (type === "ADVICE") {
            const newAdvice: Advice[] = [];

            (response.advice || []).forEach((adv: Advice) => {
              const advWithTemplate = { ...adv, templateId };
              if (!isAdviceDuplicate(advWithTemplate, [...currentPlan.advice, ...newAdvice])) {
                newAdvice.push(advWithTemplate);
                addedCount++;
              } else {
                skippedCount++;
              }
            });

            newPlan.advice = [...currentPlan.advice, ...newAdvice];
          }

          if (skippedCount > 0) {
            toast.info(`Template applied: ${addedCount} items added, ${skippedCount} duplicates skipped`);
          } else if (addedCount > 0) {
            toast.success(`Template applied: ${addedCount} items added`);
          }

          return newPlan;
        }
        return currentPlan;
      } catch (error) {
        console.error("Error loading template details:", error);
        toast.error("Failed to load template details");
        return currentPlan;
      }
    },
    [appliedTemplates, isInvestigationDuplicate, isMedicationDuplicate, isAdviceDuplicate]
  );

  const removeTemplate = useCallback(
    (templateId: number, currentPlan: ManagementPlan): ManagementPlan => {
      setAppliedTemplates((prev) => {
        const newSet = new Set(prev);
        newSet.delete(templateId);
        return newSet;
      });

      toast.success("Template removed successfully");

      return {
        ...currentPlan,
        investigations: currentPlan.investigations.filter(
          (inv) => inv.templateId !== templateId
        ),
        medications: currentPlan.medications.filter((med) => med.templateId !== templateId),
        advice: currentPlan.advice.filter((adv) => adv.templateId !== templateId),
      };
    },
    []
  );

  const isTemplateApplied = useCallback(
    (templateId: number) => appliedTemplates.has(templateId),
    [appliedTemplates]
  );

  return {
    superTemplates,
    investigationTemplates,
    medicationTemplates,
    adviceTemplates,
    selectedSuperTemplate,
    isLoadingTemplates,
    appliedTemplates,
    handleSuperTemplateSelect,
    handleTemplateSelect,
    removeTemplate,
    isTemplateApplied,
    isMedicationDuplicate,
    isInvestigationDuplicate,
    isAdviceDuplicate,
  };
};