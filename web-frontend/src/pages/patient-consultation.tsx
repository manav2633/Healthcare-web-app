import ClinicalDecisionSupport from "@/components/ClinicalDecisionSupport";
import { HistoryConsultLayout } from "@/components/Patient/HistroyConsultNoteLayout";
import { IpdHistoryConsultLayout } from "@/components/Patient/IpdHistroyConsultNoteLayout";
import Profile from "@/components/Patient/Profile";
import { useConsultationStore } from "@/stores/consultation-store";
import { Flex } from "@chakra-ui/react";
import React, { useState } from "react";

export default function PatientConsultationPage() {
  const showCds = useConsultationStore.use.showCds();
  const activeModule = useConsultationStore.use.activeModule();
  const { tabs, activeTabIndex, addTab, closeTab, setActiveTabIndex } =
    useConsultationStore();
  const [showSummaryPanel, setShowSummaryPanel] = useState(true);
  const handleShowSummary = () => {
    setShowSummaryPanel(!showSummaryPanel);
  };

  return (
    <Flex height="100%" width="100%">
      {!showCds && (
        <Profile patientId={1} handleShowSummary={handleShowSummary} />
      )}
      {tabs[activeTabIndex]?.patient?.consultationType === "opd" ? (
        <HistoryConsultLayout />
      ) : (
        <IpdHistoryConsultLayout />
      )}
      {showCds && <ClinicalDecisionSupport />}
    </Flex>
  );
}
