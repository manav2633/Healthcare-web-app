import React, { useState, useEffect } from "react";
import {
  Box,
  IconButton,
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
  Spinner,
  useToast,
  Divider,
  List,
  ListItem,
  ListIcon,
  Badge,
  Skeleton,
  SkeletonText,
} from "@chakra-ui/react";
import { ChevronLeft, RefreshCw, Sparkles, CheckCircle2, AlertCircle, ExternalLinkIcon } from "lucide-react";
import { NotesLayout } from "./Notes/NotesLayout";
import { VitalsTable } from "./Vitals";
import { InvestigationsTable } from "./Investigations";
import { FollowupsTable } from "./Followups";
import { MedicationsTable } from "./Medications";
import { fetcher } from "@/services/fetcher";
import { useConsultationStore } from "@/stores/consultation-store";
import { toast } from "react-toastify";
import ReactMarkdown from "react-markdown";
import HistoryAndPhysical from "./HistoryAndPhysical";
import WHOGrowthChart from "./GrowthCharts/BoysGrowthChart";
import WHOGrowthChartGirls from "./GrowthCharts/GirlsGrowthChart";
import { useRouter } from "next/navigation";

interface PatientHistoryPanelProps {
  isVisible: boolean;
  width: string;
  isResizing: boolean;
  patientDetails?: any | null;
}

interface GrowthChartData {
  heightData: Array<{ age: number; value: number }>;
  weightData: Array<{ age: number; value: number }>;
}

export const PatientHistoryPanel: React.FC<PatientHistoryPanelProps> = ({
  isVisible,
  width,
  isResizing,
  patientDetails,
}) => {
  const [aiSummary, setAiSummary] = useState<string>("");
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [summaryError, setSummaryError] = useState<string>("");

  // Growth Chart state
  const [growthChartData, setGrowthChartData] = useState<GrowthChartData | null>(null);
  const [isLoadingGrowthChart, setIsLoadingGrowthChart] = useState(false);
  const [growthChartError, setGrowthChartError] = useState<string>("");

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;
  const router = useRouter();

  const onViewGrowthChart = () => {
    const payload = {
      growthChartData,
      patientDetails: patientDetails
        ? { ...patientDetails, patientDob: formatDob(patientDetails.patientDob) }
        : null,
    };

    sessionStorage.setItem("growthChartPayload", JSON.stringify(payload));
    router.push("/growth-chart");
  };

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

      if (data && data.success) {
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
  // Fetch Growth Chart Data
  const fetchGrowthChartData = async () => {
    if (!activePatient?.patientId) {
      toast.error("No patient selected");
      return;
    }

    setIsLoadingGrowthChart(true);
    setGrowthChartError("");

    try {
      const data = await fetcher(
        { path: "/user/get-patient-growth-chart" },
        {
          json: {
            patientId: activePatient.patientId,
          },
        }
      );

      if (data && data.success) {
        setGrowthChartData(data.data || { heightData: [], weightData: [] });
      } else {
        setGrowthChartError(data?.message || "Failed to load growth chart data");
        toast.error("Failed to load growth chart data");
      }
    } catch (err: any) {
      console.error("Error fetching growth chart data:", err);
      setGrowthChartError(err.message || "Failed to load growth chart data");
      toast.error("Failed to load growth chart data");
    } finally {
      setIsLoadingGrowthChart(false);
    }
  };

  useEffect(() => {
    if (isVisible && activePatient?.patientId) {
      //TODO
      // fetchAiSummary();
    }
  }, [activePatient?.patientId]);

  const handleAIConfig = (line: string) => {
    if (line.includes("AI tuning configuration needed")) {
      const content = `${line} (AI fine-tuning configuration needed)`;
      return (
        <Text fontSize="sm" color="orange.600" key={line}>
          <ReactMarkdown>{content}</ReactMarkdown>
        </Text>
      );
    }
    return (
      <Text fontSize="sm" color="gray.700" key={line}>
        <ReactMarkdown>{line}</ReactMarkdown>
      </Text>
    );
  };

  const formatSummaryContent = (content: string) => {
    if (!content) return null;

    const lines = content.split("\n");

    return lines.map((line, index) => {
      const trimmedLine = line.trim();

      if (!trimmedLine) {
        return <Box key={index} h={2} />;
      }

      return handleAIConfig(trimmedLine);
    });
  };
  const formatDob = (dobEpoch?: number | string): string => {
    if (!dobEpoch) return "";

    let epoch = Number(dobEpoch);

    // 🔑 if epoch is in seconds (10 digits), convert to ms
    if (epoch < 1e12) {
      epoch = epoch * 1000;
    }

    const date = new Date(epoch);

    if (isNaN(date.getTime())) return "";

    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };
  console.log('patientDetails', patientDetails)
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
        <>
          <Tabs
            colorScheme="teal"
            h="100%"
            isLazy
            onChange={(index) => {
              // Fetch growth chart data when Growth Chart tab is selected (index 9)
              if (index === 9) {
                fetchGrowthChartData();
              }
            }}
          >
            <TabList
              display="flex"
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
              }}
            >
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Summary</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Vitals</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Investigations</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Notes</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Meds</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Orders</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Discharge</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">Consults</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm">H&P</Tab>
              <Tab fontWeight="semibold" pb={0} fontSize="sm" minWidth={120}>Growth Chart</Tab>
            </TabList>

            <TabPanels h="calc(100% - 48px)" overflowY="auto">
              {/* Summary Tab */}
              <TabPanel p={0} h="100%">
                <VStack align="stretch" spacing={4}>
                  <Card>
                    <CardBody>
                      <Flex justify="space-between" align="center" mb={3}>
                        <HStack spacing={2} align={"center"} justify={"center"}>
                          <Box>
                            <Sparkles size={20} color="teal" />
                          </Box>
                          <Box>
                            <Text fontWeight="bold" fontSize="md" color="teal.700">
                              AI Clinical Summary
                            </Text>
                          </Box>
                        </HStack>
                        <Button
                          size="sm"
                          leftIcon={<RefreshCw size={16} />}
                          colorScheme="teal"
                          variant="ghost"
                          onClick={fetchAiSummary}
                          isLoading={isLoadingSummary}
                          loadingText="Loading..."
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
                          sx={{
                            "&::-webkit-scrollbar": { width: "8px" },
                            "&::-webkit-scrollbar-track": {
                              background: "#f1f1f1",
                              borderRadius: "10px",
                            },
                            "&::-webkit-scrollbar-thumb": {
                              background: "#888",
                              borderRadius: "10px",
                            },
                            "&::-webkit-scrollbar-thumb:hover": {
                              background: "#555",
                            },
                          }}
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
                          <Text fontSize="xs" color="gray.500" mt={1}>
                            Click refresh to generate summary
                          </Text>
                        </Flex>
                      )}
                    </CardBody>
                  </Card>
                </VStack>
              </TabPanel>

              <TabPanel p={0} h="100%"><VitalsTable /></TabPanel>
              <TabPanel p={0} h="100%"><InvestigationsTable /></TabPanel>
              <TabPanel p={0} h="100%"><NotesLayout /></TabPanel>
              <TabPanel p={0} h="100%"><MedicationsTable /></TabPanel>
              <TabPanel><Text fontSize="sm" color="gray.500">No orders available</Text></TabPanel>
              <TabPanel><Text fontSize="sm" color="gray.500">No discharge summary available</Text></TabPanel>
              <TabPanel><Text fontSize="sm" color="gray.500">No consults recorded</Text></TabPanel>
              <TabPanel padding={0}><HistoryAndPhysical /></TabPanel>
              <TabPanel padding={0} h="100%">
                <Flex justify="flex-end" p={2}>
                  <Button
                    size="sm"
                    colorScheme="teal"
                    variant="outline"
                    rightIcon={<ExternalLinkIcon />}
                    onClick={onViewGrowthChart}
                    isDisabled={!growthChartData || !patientDetails}
                  >
                    View
                  </Button>
                </Flex>
                {isLoadingGrowthChart ? (
                  <Flex justify="center" align="center" h="100%" p={8}>
                    <VStack spacing={4}>
                      <Spinner size="xl" color="teal.500" thickness="4px" />
                      <Text fontSize="sm" color="gray.600">Loading growth chart...</Text>
                    </VStack>
                  </Flex>
                ) : growthChartError ? (
                  <Flex
                    direction="column"
                    align="center"
                    justify="center"
                    p={8}
                    m={4}
                    bg="red.50"
                    borderRadius="md"
                    borderWidth={1}
                    borderColor="red.200"
                  >
                    <AlertCircle size={40} color="#E53E3E" />
                    <Text fontSize="sm" color="red.600" mt={3} fontWeight="semibold">
                      {growthChartError}
                    </Text>
                    <Button
                      size="sm"
                      colorScheme="red"
                      variant="outline"
                      mt={3}
                      onClick={fetchGrowthChartData}
                    >
                      Try Again
                    </Button>
                  </Flex>
                ) : growthChartData ? (
                  <>
                    {patientDetails?.patientGender === "MALE" ? (
                      <WHOGrowthChart
                        data={growthChartData}
                        patientDetails={{
                          ...patientDetails,
                          patientDob: formatDob(patientDetails?.patientDob),
                        }}
                      />) : patientDetails?.patientGender === "FEMALE" ? (
                        <WHOGrowthChartGirls
                          data={growthChartData}
                          patientDetails={{
                            ...patientDetails,
                            patientDob: formatDob(patientDetails?.patientDob),
                          }}
                        />) : (
                      <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        p={8}
                        m={4}
                        bg="yellow.50"
                        borderRadius="md"
                        borderWidth={1}
                        borderColor="yellow.200"
                      >
                        <AlertCircle size={40} color="#D69E2E" />
                        <Text fontSize="sm" color="yellow.700" mt={3} fontWeight="semibold">
                          Patient gender not specified
                        </Text>
                      </Flex>
                    )}
                  </>
                ) : (
                  <Flex
                    direction="column"
                    align="center"
                    justify="center"
                    p={8}
                    m={4}
                    bg="gray.50"
                    borderRadius="md"
                    borderWidth={1}
                    borderStyle="dashed"
                    borderColor="gray.300"
                  >
                    <Text fontSize="sm" color="gray.600" fontWeight="semibold">
                      No growth chart data available
                    </Text>
                    <Text fontSize="xs" color="gray.500" mt={1}>
                      Growth data will appear once vitals are recorded
                    </Text>
                  </Flex>
                )}
              </TabPanel>
            </TabPanels>
          </Tabs>
        </>
      )}
    </Box>
  );
};