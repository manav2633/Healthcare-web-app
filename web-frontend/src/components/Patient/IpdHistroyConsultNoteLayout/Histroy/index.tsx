import React, { useState, useEffect } from "react";
import {
  Box,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  VStack,
  Card,
  CardBody,
  Text,
  Button,
  HStack,
  Flex,
  Divider,
  Skeleton,
  SkeletonText,
} from "@chakra-ui/react";
import { Sparkles, RefreshCw, AlertCircle } from "lucide-react";
import { NotesLayout } from "./Notes/NotesLayout";
import { VitalsTable } from "./Vitals";
import { InvestigationsTable } from "./Investigations";
import { FollowupsTable } from "./Followups";
import { MedicationsTable } from "./Medications";
import { MARTable } from "./MAR";
import { OrdersTable } from "./Orders";
import { DischargeTable } from "./Discharge";
import { fetcher } from "@/services/fetcher";
import { useConsultationStore } from "@/stores/consultation-store";
import { toast } from "react-toastify";
import ReactMarkdown from "react-markdown";
import HistoryAndPhysical from "../../HistroyConsultNoteLayout/Histroy/HistoryAndPhysical";
import { ConsultationNotesLayout } from "./Consulttions/ConsultationNotesLayout";
import NotePreviewPanel from "../ConsultNote/NotePreviewPanel";

interface IpdPatientHistoryPanelProps {
  isVisible: boolean;
  width: string;
  isResizing: boolean;
  onOpenInvestigationForm?: () => void;
  onOpenVitalsForm?: () => void;
  onOpenMedicationForm?: () => void;
  onOpenOrderForm?: () => void;
  onOpenDischargeForm?: () => void;
  onOpenFollowupForm?: () => void;
  onOpenEmarForm?: () => void;
  onOpenLabReportForm?: () => void;
  onOpenNoteForm?: () => void;
  onOpenNewNotesForm?: () => void;
  formRefreshTrigger?: number;
  notePreviewData?: {
    editor: any;
    selectedTemplateId: string;
    onGeneratePdf: () => void;
    onSave: () => void;
  } | null;
}

export const IpdPatientHistoryPanel: React.FC<IpdPatientHistoryPanelProps> = ({
  isVisible,
  width,
  isResizing,
  onOpenInvestigationForm,
  onOpenVitalsForm,
  onOpenMedicationForm,
  onOpenOrderForm,
  onOpenDischargeForm,
  onOpenFollowupForm,
  onOpenEmarForm,
  onOpenLabReportForm,
  onOpenNoteForm,
  onOpenNewNotesForm,
  formRefreshTrigger,
  notePreviewData,
}) => {
  const [aiSummary, setAiSummary] = useState<string>("");
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<string>("");

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const fetchAiSummary = async () => {
    if (!activePatient?.patientId) {
      toast.error("No patient selected");
      return;
    }

    setIsLoadingSummary(true);
    setSummaryError("");

    try {
      const data = await fetcher(
        { path: "/user/get-ai-summary" },
        {
          json: {
            patientUserId: activePatient.patientId,
          },
        }
      );

      if (data?.success) {
        setAiSummary(data.summary || "No summary available");
      } else {
        setSummaryError(data?.message || "Failed to load summary");
      }
    } catch (err: any) {
      console.error("Error fetching AI summary:", err);
      setSummaryError(err.message || "Failed to load AI summary");
      toast.error("Failed to load AI summary");
    } finally {
      setIsLoadingSummary(false);
    }
  };

  useEffect(() => {
    if (isVisible && activePatient?.patientId) {
      fetchAiSummary();
    }
  }, [activePatient?.patientId]);

  const formatSummaryContent = (content: string) => {
    if (!content) return null;

    return content.split("\n").map((line, index) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return <Box key={index} h={2} />;

      const color = line.includes("AI tuning configuration needed")
        ? "orange.600"
        : "gray.700";

      return (
        <Text fontSize="sm" color={color} key={index}>
          <ReactMarkdown>{trimmedLine}</ReactMarkdown>
        </Text>
      );
    });
  };

  return (
    <Box
      width={isVisible ? width : "0"}
      bg="white"
      borderRightWidth={isVisible ? 1 : 0}
      borderColor="gray.200"
      overflowY="auto"
      overflowX="hidden"
      transition={isResizing ? "none" : "all 0.3s ease-in-out"}
      position="relative"
      flexShrink={0}
    >
      {isVisible && (
        <Tabs colorScheme="teal" h="100%" isLazy>
          <TabList display="flex"
            flexWrap="nowrap"
            overflow="hidden"
            overflowX="auto"
            css={{
              scrollbarWidth: "thin",
              scrollbarColor: "transparent transparent",
              "&:hover": {
                scrollbarColor: "#b0b0b0 transparent",
              },
              "&::-webkit-scrollbar": {
                height: "1px",
              },
              "&::-webkit-scrollbar-thumb": {
                backgroundColor: "transparent",
              },
              "&:hover::-webkit-scrollbar-thumb": {
                backgroundColor: "#b0b0b0",
              },
            }}>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Summary</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Vitals</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Results</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Notes</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Medications</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Orders</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Discharge</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Followups</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">H&P</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">Consultation</Tab>
            <Tab fontWeight="semibold" pb={0} fontSize="sm">New Notes</Tab>

          </TabList>

          <TabPanels h="calc(100% - 48px)" overflowY="auto">
            <TabPanel p={0} h="100%">
              <VStack align="stretch" spacing={4}>
                <Card>
                  <CardBody>
                    <Flex justify="space-between" align="center" mb={3}>
                      <HStack spacing={2}>
                        <Sparkles size={20} color="teal" />
                        <Text fontWeight="bold" fontSize="md" color="teal.700">
                          AI Clinical Summary
                        </Text>
                      </HStack>
                      <Button
                        size="sm"
                        leftIcon={<RefreshCw size={16} />}
                        colorScheme="teal"
                        variant="ghost"
                        onClick={fetchAiSummary}
                        isLoading={isLoadingSummary}
                      >
                        Refresh
                      </Button>
                    </Flex>

                    <Divider mb={4} />

                    {isLoadingSummary ? (
                      <Box>
                        <Skeleton height="20px" mb={3} />
                        <SkeletonText mt={2} noOfLines={6} spacing={3} />
                      </Box>
                    ) : summaryError ? (
                      <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        p={8}
                        bg="red.50"
                        borderRadius="md"
                        borderWidth={1}
                        borderColor="red.200"
                      >
                        <AlertCircle size={40} color="#E53E3E" />
                        <Text fontSize="sm" color="red.600" mt={3} fontWeight="semibold">
                          {summaryError}
                        </Text>
                        <Button
                          size="sm"
                          colorScheme="red"
                          variant="outline"
                          mt={3}
                          onClick={fetchAiSummary}
                        >
                          Try Again
                        </Button>
                      </Flex>
                    ) : aiSummary ? (
                      <Box
                        p={4}
                        bg="gradient-to-br from-teal-50 to-blue-50"
                        borderRadius="lg"
                        borderLeftWidth={4}
                        borderLeftColor="teal.500"
                        maxH="600px"
                        overflowY="auto"
                      >
                        {formatSummaryContent(aiSummary)}
                      </Box>
                    ) : (
                      <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        p={8}
                        bg="gray.50"
                        borderRadius="md"
                        borderWidth={1}
                        borderStyle="dashed"
                        borderColor="gray.300"
                      >
                        <Sparkles size={40} color="#718096" />
                        <Text fontSize="sm" color="gray.600" mt={3} fontWeight="semibold">
                          No AI summary available
                        </Text>
                      </Flex>
                    )}
                  </CardBody>
                </Card>
              </VStack>
            </TabPanel>

            <TabPanel p={0} h="100%">
              <VitalsTable
                onOpenAddForm={onOpenVitalsForm}
                refreshTrigger={formRefreshTrigger}
              />
            </TabPanel>

            <TabPanel p={0} h="100%">
              <InvestigationsTable
                onOpenAddForm={onOpenInvestigationForm}
                onOpenLabReportForm={onOpenLabReportForm}
                refreshTrigger={formRefreshTrigger}
              />
            </TabPanel>

            <TabPanel p={0} h="100%">
              <NotesLayout onOpenAddForm={onOpenNoteForm} />
            </TabPanel>

            <TabPanel p={0} h="100%">
              <Tabs colorScheme="teal" h="100%" isLazy variant="enclosed">
                <TabList px={4} pt={2} bg="gray.50">
                  <Tab fontSize="sm" fontWeight="medium">Medications</Tab>
                  <Tab fontSize="sm" fontWeight="medium">MAR</Tab>
                </TabList>
                <TabPanels h="calc(100% - 48px)" overflowY="auto">
                  <TabPanel p={0} h="100%">
                    <MedicationsTable
                      onOpenAddForm={onOpenMedicationForm}
                      onOpenEmarForm={onOpenEmarForm}
                      refreshTrigger={formRefreshTrigger}
                    />
                  </TabPanel>
                  <TabPanel p={0} h="100%">
                    <MARTable />
                  </TabPanel>
                </TabPanels>
              </Tabs>
            </TabPanel>

            <TabPanel p={0} h="100%">
              <Tabs colorScheme="teal" h="100%" isLazy variant="enclosed">
                <TabList px={4} pt={2} bg="gray.50">
                  <Tab fontSize="sm" fontWeight="medium">All</Tab>
                  <Tab fontSize="sm" fontWeight="medium">Active</Tab>
                  <Tab fontSize="sm" fontWeight="medium">Discontinued</Tab>
                </TabList>
                <TabPanels h="calc(100% - 48px)" overflowY="auto">
                  <TabPanel p={0} h="100%">
                    <OrdersTable
                      onOpenAddForm={onOpenOrderForm}
                      refreshTrigger={formRefreshTrigger}
                      filterStatus="all"
                    />
                  </TabPanel>
                  <TabPanel p={0} h="100%">
                    <OrdersTable
                      onOpenAddForm={onOpenOrderForm}
                      refreshTrigger={formRefreshTrigger}
                      filterStatus="active"
                    />
                  </TabPanel>
                  <TabPanel p={0} h="100%">
                    <OrdersTable
                      onOpenAddForm={onOpenOrderForm}
                      refreshTrigger={formRefreshTrigger}
                      filterStatus="discontinued"
                    />
                  </TabPanel>
                </TabPanels>
              </Tabs>
            </TabPanel>

            <TabPanel p={0} h="100%">
              <DischargeTable
                onOpenAddForm={onOpenDischargeForm}
                refreshTrigger={formRefreshTrigger}
              />
            </TabPanel>

            <TabPanel p={0} h="100%">
              <FollowupsTable
                onOpenAddForm={onOpenFollowupForm}
                refreshTrigger={formRefreshTrigger}
              />
            </TabPanel>
            <TabPanel padding={0}><HistoryAndPhysical consultation_type="ipd" /></TabPanel>
            <TabPanel padding={0}>
              <ConsultationNotesLayout onOpenAddForm={onOpenNoteForm} />
            </TabPanel>
            <TabPanel padding={0}>
              <Box p={4} h="full">
                {notePreviewData && notePreviewData.selectedTemplateId ? (
                  <NotePreviewPanel
                    editor={notePreviewData.editor}
                    selectedTemplateId={notePreviewData.selectedTemplateId}
                    onGeneratePdf={notePreviewData.onGeneratePdf}
                    onSave={notePreviewData.onSave}
                  />
                ) : (
                  <Flex align="center" justify="center" h="full" direction="column" gap={4}>
                    <Text color="gray.500">Select a template from the right panel to begin</Text>
                    <Button colorScheme="blue" onClick={onOpenNewNotesForm}>
                      Open Template Form
                    </Button>
                  </Flex>
                )}
              </Box>
            </TabPanel>
          </TabPanels>
        </Tabs>
      )}
    </Box>
  );
};