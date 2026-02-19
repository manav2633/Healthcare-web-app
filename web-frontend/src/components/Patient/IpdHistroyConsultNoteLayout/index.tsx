import { fetcher } from "@/services/fetcher";
import { useConsultationStore } from "@/stores/consultation-store";
import { useRouter } from "next/router";
import { useCallback, useEffect, useState } from "react";
import { useBaseHistoryLayout, BaseLayoutContainer, ResizeHandle } from "../common/BaseHistoryLayout";
import { MedicationSidePanel } from "../HistroyConsultNoteLayout/ConsultNote/MedicationSidePanel";
import { MilestoneSidePanel } from "../HistroyConsultNoteLayout/ConsultNote/MilestoneSidePanel";
import { VaccinationSidePanel } from "../HistroyConsultNoteLayout/ConsultNote/VaccinationSidePanel";
import IpdConsultationNote from "./ConsultNote";
import { IpdPatientHistoryPanel } from "./Histroy";

 
type ActiveForm = "note" | "investigation" | "vitals" | "medication" | "order" | "discharge" | "followup" | "emar" | "labreport" | "newnotes";

export const IpdHistoryConsultLayout: React.FC = () => {
  const router = useRouter();

  const [showHistoryPanel, setShowHistoryPanel] = useState(true);
  const [showMedicationPanel, setShowMedicationPanel] = useState(false);
  const [showMilestonePanel, setShowMilestonePanel] = useState(false);
  const [showVaccinationPanel, setShowVaccinationPanel] = useState(false);
  const [activeForm, setActiveForm] = useState<ActiveForm | null>(null);
  const [formRefreshTrigger, setFormRefreshTrigger] = useState(0);
  const [notePreviewData, setNotePreviewData] = useState<any>(null);

  const [medications, setMedications] = useState<any[]>([]);
  const [patientDetails, setPatientDetails] = useState<any>({});
  const [editingMedication, setEditingMedication] = useState<{ index: number; data: any } | null>(null);
  const [medicationRefreshTrigger, setMedicationRefreshTrigger] = useState(0);

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const minWidthPercent = 20;
  const maxWidthPercent = 80;

  const anySidePanelVisible = showHistoryPanel || showMedicationPanel || showMilestonePanel || showVaccinationPanel;

  const {
    panelWidthPercent,
    setPanelWidthPercent,
    isResizing,
    containerRef,
    handleMouseDown,
    activeSidePanelWidth,
    updateQuery,
  } = useBaseHistoryLayout(anySidePanelVisible, minWidthPercent, maxWidthPercent);



  const updateQueryWithForm = (form?: ActiveForm, tab?: string) => {
    updateQuery(tab, form);
  };

  useEffect(() => {
    const { form, tab, mode } = router.query;
    if (mode !== "sidepanel") return;

    if (tab === "medication") {
      setShowMedicationPanel(true);
      setShowMilestonePanel(false);
      setShowVaccinationPanel(false);
      setShowHistoryPanel(false);
      setPanelWidthPercent(50);
      return;
    }

    if (tab === "milestone") {
      setShowMilestonePanel(true);
      setShowMedicationPanel(false);
      setShowVaccinationPanel(false);
      setShowHistoryPanel(false);
      setPanelWidthPercent(50);
      return;
    }

    if (tab === "vaccination") {
      setShowVaccinationPanel(true);
      setShowMedicationPanel(false);
      setShowMilestonePanel(false);
      setShowHistoryPanel(false);
      setPanelWidthPercent(50);
      return;
    }

    if (form) {
      setActiveForm(form as ActiveForm);
      setPanelWidthPercent(50);
    }
  }, [router.query.form, router.query.tab, router.query.mode, setPanelWidthPercent]);

  const openForm = (form: ActiveForm) => {
    setActiveForm(form);
    setPanelWidthPercent(50);
    updateQueryWithForm(form);
  };

  const closeForm = () => {
    setActiveForm(null);
    updateQueryWithForm();
  };

  const handleFormSave = () => {
    setFormRefreshTrigger((prev) => prev + 1);
  };

  useEffect(() => {
    const fetchPatientDetails = async () => {
      if (!activePatient?.patientId) return;

      try {
        const response = await fetcher(
          { path: `/user/patient-info` },
          { json: { id: activePatient.patientId } }
        );

        if (response?.success) {
          const data = response.data;
          if (typeof data.latestVitals === "string") {
            try {
              data.latestVitals = JSON.parse(data.latestVitals);
            } catch {
              data.latestVitals = null;
            }
          }
          setPatientDetails(data);
        }
      } catch (error) {
        console.error("Error fetching patient details:", error);
      }
    };

    fetchPatientDetails();
  }, [activePatient?.patientId]);

  const handleOpenMedicationPanel = () => {
    setEditingMedication(null);
    setShowMedicationPanel(true);
    setShowHistoryPanel(false);
    setShowMilestonePanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQueryWithForm(undefined, "medication");
  };

  const handleCloseMedicationPanel = () => {
    setEditingMedication(null);
    setShowMedicationPanel(false);
    setShowHistoryPanel(true);
    setShowMilestonePanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQueryWithForm();

    if (medications && medications.length > 0) {
      setMedicationRefreshTrigger(prev => prev + 1);
    }
  };

  const handleOpenMilestonePanel = () => {
    setShowMilestonePanel(true);
    setShowHistoryPanel(false);
    setShowMedicationPanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQueryWithForm(undefined, "milestone");
  };

  const handleCloseMilestonePanel = () => {
    setShowMilestonePanel(false);
    setShowHistoryPanel(true);
    setShowMedicationPanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQueryWithForm();
  };

  const handleOpenVaccinationPanel = () => {
    setShowVaccinationPanel(true);
    setShowHistoryPanel(false);
    setShowMedicationPanel(false);
    setShowMilestonePanel(false);
    setPanelWidthPercent(50);
    updateQueryWithForm(undefined, "vaccination");
  };

  const handleCloseVaccinationPanel = () => {
    setShowVaccinationPanel(false);
    setShowHistoryPanel(true);
    setShowMedicationPanel(false);
    setShowMilestonePanel(false);
    setPanelWidthPercent(50);
    updateQueryWithForm();
  };

  const handleMedicationsChange = (newMedications: any[]) => {
    setMedications(newMedications);

    // NEW: Every time medication is added/edited → trigger refresh in discharge form
    setMedicationRefreshTrigger(prev => prev + 1);
  };

  const handleEditMedication = useCallback(
    (index: number, medicationData?: any) => {
      const med = medicationData || medications[index];
      setEditingMedication({ index, data: med });
      setShowMedicationPanel(true);
      setShowHistoryPanel(false);
      setShowMilestonePanel(false);
      setShowVaccinationPanel(false);
      setPanelWidthPercent(50);
      updateQueryWithForm(undefined, "medication");
    },
    [medications, setPanelWidthPercent]
  );

  return (
    <BaseLayoutContainer containerRef={containerRef}>
      <IpdPatientHistoryPanel
        isVisible={showHistoryPanel}
        width={activeSidePanelWidth}
        isResizing={isResizing}
        onOpenInvestigationForm={() => openForm("investigation")}
        onOpenVitalsForm={() => openForm("vitals")}
        onOpenMedicationForm={() => openForm("medication")}
        onOpenOrderForm={() => openForm("order")}
        onOpenDischargeForm={() => openForm("discharge")}
        onOpenFollowupForm={() => openForm("followup")}
        onOpenEmarForm={() => openForm("emar")}
        onOpenLabReportForm={() => openForm("labreport")}
        onOpenNoteForm={() => openForm("note")}
        onOpenNewNotesForm={() => openForm("newnotes")}
        formRefreshTrigger={formRefreshTrigger}
        notePreviewData={notePreviewData}
      />

      <MedicationSidePanel
        isVisible={showMedicationPanel}
        width={activeSidePanelWidth}
        isResizing={isResizing}
        medications={medications}
        onMedicationsChange={handleMedicationsChange}
        onClose={handleCloseMedicationPanel}
        editingMedication={editingMedication}
      />

      <MilestoneSidePanel
        isVisible={showMilestonePanel}
        width={activeSidePanelWidth}
        isResizing={isResizing}
        patientDob={patientDetails?.patientDob || 0}
        patientId={activePatient?.patientId || 0}
        onClose={handleCloseMilestonePanel}
      />

      <VaccinationSidePanel
        isVisible={showVaccinationPanel}
        width={activeSidePanelWidth}
        isResizing={isResizing}
        onClose={handleCloseVaccinationPanel}
      />

      {anySidePanelVisible && (
        <ResizeHandle
          isResizing={isResizing}
          handleMouseDown={handleMouseDown}
          setPanelWidthPercent={setPanelWidthPercent}
          minWidthPercent={minWidthPercent}
          maxWidthPercent={maxWidthPercent}
        />
      )}

      <IpdConsultationNote
        showHistoryPanel={showHistoryPanel}
        panelWidthPercent={panelWidthPercent}
        activeForm={activeForm}
        onCloseForm={closeForm}
        onFormSave={handleFormSave}
        patientId={activePatient?.patientId}
        admissionId={activePatient?.admissionId}
        onOpenMedicationPanel={handleOpenMedicationPanel}
        medications={medications}
        onMedicationsChange={handleMedicationsChange}
        onEditMedication={handleEditMedication}
        medicationRefreshTrigger={medicationRefreshTrigger}
        onOpenMilestonePanel={handleOpenMilestonePanel}
        onOpenVaccinationPanel={handleOpenVaccinationPanel}
        onNoteDataChange={setNotePreviewData}
      />
    </BaseLayoutContainer>
  );
};