// HistoryConsultLayout.tsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Flex, Box } from "@chakra-ui/react";
import { useRouter } from "next/router";
import { PatientHistoryPanel } from "./Histroy";
import { ConsultationNote } from "./ConsultNote";
import { fetcher } from "@/services/fetcher";
import { MedicationSidePanel } from "./ConsultNote/MedicationSidePanel";
import { MilestoneSidePanel } from "./ConsultNote/MilestoneSidePanel";
import { useConsultationStore } from "@/stores/consultation-store";
import { VaccinationSidePanel } from "./ConsultNote/VaccinationSidePanel";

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
}

export const HistoryConsultLayout: React.FC = () => {
  const router = useRouter();

  const [showHistoryPanel, setShowHistoryPanel] = useState(true);
  const [showMedicationPanel, setShowMedicationPanel] = useState(false);
  const [showMilestonePanel, setShowMilestonePanel] = useState(false);
  const [showVaccinationPanel, setShowVaccinationPanel] = useState(false);

  // ✅ Default 50% for all panels
  const [panelWidthPercent, setPanelWidthPercent] = useState(50);
  const [isResizing, setIsResizing] = useState(false);

  const [consultData, setConsultData] = useState<ConsultationData>({});
  const [medications, setMedications] = useState<any[]>([]);
  const [patientDetails, setPatientDetails] = useState<any>({});
  const [editingMedication, setEditingMedication] =
    useState<{ index: number; data: any } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  // ✅ give a little safety so the note never becomes unusable
  const minWidthPercent = 20; // side panel minimum
  const maxWidthPercent = 80; // side panel maximum

  const anySidePanelVisible =
    showHistoryPanel ||
    showMedicationPanel ||
    showMilestonePanel ||
    showVaccinationPanel;

  // ✅ One width source of truth for ALL side panels
  const activeSidePanelWidth = useMemo(() => {
    if (!anySidePanelVisible) return "0%";
    return `${panelWidthPercent}%`;
  }, [anySidePanelVisible, panelWidthPercent]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !containerRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const containerWidth = containerRect.width;
      const mouseX = e.clientX - containerRect.left;

      const newWidthPercent = (mouseX / containerWidth) * 100;

      if (newWidthPercent >= minWidthPercent && newWidthPercent <= maxWidthPercent) {
        setPanelWidthPercent(newWidthPercent);
      }
    };

    const handleMouseUp = () => setIsResizing(false);

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  const handleDataChange = (field: keyof ConsultationData, value: string) => {
    setConsultData((prev) => ({ ...prev, [field]: value }));
  };

  const updateQuery = (tab?: string) => {
    router.replace(
      {
        pathname: router.pathname,
        query: tab ? { tab, mode: "sidepanel" } : {},
      },
      undefined,
      { shallow: true }
    );
  };

  // ✅ URL query -> open correct sidepanel, default still 50%
  useEffect(() => {
    const { tab, mode } = router.query;
    if (mode !== "sidepanel") return;

    if (tab === "medication") {
      setShowMedicationPanel(true);
      setShowMilestonePanel(false);
      setShowVaccinationPanel(false);
      setShowHistoryPanel(false);
      setPanelWidthPercent(50);
    }

    if (tab === "milestone") {
      setShowMilestonePanel(true);
      setShowMedicationPanel(false);
      setShowVaccinationPanel(false);
      setShowHistoryPanel(false);
      setPanelWidthPercent(50);
    }

    if (tab === "vaccination") {
      setShowVaccinationPanel(true);
      setShowMedicationPanel(false);
      setShowMilestonePanel(false);
      setShowHistoryPanel(false);
      setPanelWidthPercent(50);
    }
  }, [router.query.tab, router.query.mode]);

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
    updateQuery("medication");
  };

  const handleCloseMedicationPanel = () => {
    setEditingMedication(null);
    setShowMedicationPanel(false);
    setShowHistoryPanel(true);
    setShowMilestonePanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQuery();
  };

  const handleOpenMilestonePanel = () => {
    setShowMilestonePanel(true);
    setShowHistoryPanel(false);
    setShowMedicationPanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQuery("milestone");
  };

  const handleCloseMilestonePanel = () => {
    setShowMilestonePanel(false);
    setShowHistoryPanel(true);
    setShowMedicationPanel(false);
    setShowVaccinationPanel(false);
    setPanelWidthPercent(50);
    updateQuery();
  };

  const handleOpenVaccinationPanel = () => {
    setShowVaccinationPanel(true);
    setShowHistoryPanel(false);
    setShowMedicationPanel(false);
    setShowMilestonePanel(false);
    setPanelWidthPercent(50);
    updateQuery("vaccination");
  };

  const handleCloseVaccinationPanel = () => {
    setShowVaccinationPanel(false);
    setShowHistoryPanel(true);
    setShowMedicationPanel(false);
    setShowMilestonePanel(false);
    setPanelWidthPercent(50);
    updateQuery();
  };

  const handleMedicationsChange = (newMedications: any[]) => {
    setMedications(newMedications);
  };

  const handleEditMedication = useCallback(
    (index: number) => {
      const med = medications[index];
      setEditingMedication({ index, data: med });
      setShowMedicationPanel(true);
      setShowHistoryPanel(false);
      setShowMilestonePanel(false);
      setShowVaccinationPanel(false);
      setPanelWidthPercent(50);
      updateQuery("medication");
    },
    [medications]
  );

  return (
    <Flex
      height="100%"
      width="85%"
      border="1px solid #e2e8f0"
      borderRadius="md"
      ref={containerRef}
      position="relative"
      margin="0 auto"
      overflow="hidden"
    >
      {/* ✅ All side panels use SAME width prop now */}
      <PatientHistoryPanel
        isVisible={showHistoryPanel}
        width={activeSidePanelWidth}
        isResizing={isResizing}
        patientDetails={patientDetails || null}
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
        <Box
          width="6px"
          cursor="col-resize"
          bg={isResizing ? "teal.500" : "transparent"}
          _hover={{ bg: "teal.200" }}
          transition="background-color 0.2s"
          onMouseDown={handleMouseDown}
          onDoubleClick={() => setPanelWidthPercent(50)}
          position="relative"
          flexShrink={0}
          userSelect="none"
          sx={{
            "&:hover .arrow-button": {
              opacity: 1,
              visibility: "visible",
            },
          }}
        >
          <Box
            className="arrow-button"
            position="absolute"
            top="50%"
            left="-20px"
            transform="translateY(-50%)"
            width="18px"
            height="32px"
            bg="gray.400"
            borderRadius="md"
            _hover={{ bg: "teal.500", transform: "translateY(-50%) scale(1.1)" }}
            transition="all 0.2s"
            display="flex"
            alignItems="center"
            justifyContent="center"
            cursor="pointer"
            onClick={(e) => {
              e.stopPropagation();
              setPanelWidthPercent(minWidthPercent);
            }}
            color="white"
            fontSize="14px"
            fontWeight="bold"
            opacity={0}
            visibility="hidden"
            zIndex={10}
          >
            &lt;
          </Box>

          <Box
            position="absolute"
            top="50%"
            left="50%"
            transform="translate(-50%, -50%)"
            width="12px"
            height="50px"
            bg={isResizing ? "teal.500" : "gray.300"}
            borderRadius="full"
            _hover={{ bg: "teal.500" }}
            transition="background-color 0.2s"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <Box width="2px" height="24px" bg="white" borderRadius="full" mr="2px" />
            <Box width="2px" height="24px" bg="white" borderRadius="full" />
          </Box>

          <Box
            className="arrow-button"
            position="absolute"
            top="50%"
            right="-20px"
            transform="translateY(-50%)"
            width="18px"
            height="32px"
            bg="gray.400"
            borderRadius="md"
            _hover={{ bg: "teal.500", transform: "translateY(-50%) scale(1.1)" }}
            transition="all 0.2s"
            display="flex"
            alignItems="center"
            justifyContent="center"
            cursor="pointer"
            onClick={(e) => {
              e.stopPropagation();
              setPanelWidthPercent(maxWidthPercent);
            }}
            color="white"
            fontSize="14px"
            fontWeight="bold"
            opacity={0}
            visibility="hidden"
            zIndex={10}
          >
            &gt;
          </Box>
        </Box>
      )}

      {/* ✅ Note takes remaining space (it can still use panelWidthPercent if needed) */}
      <ConsultationNote
        showHistoryPanel={showHistoryPanel}
        consultData={consultData}
        onDataChange={handleDataChange}
        panelWidthPercent={panelWidthPercent}
        onOpenMedicationPanel={handleOpenMedicationPanel}
        onOpenMilestonePanel={handleOpenMilestonePanel}
        medications={medications}
        onMedicationsChange={handleMedicationsChange}
        onEditMedication={handleEditMedication}
        onOpenVaccinationPanel={handleOpenVaccinationPanel} // if your note triggers it
      />
    </Flex>
  );
};