import { AddIcon, CloseIcon } from "@chakra-ui/icons";
import {
  Badge,
  Box,
  Flex,
  HStack,
  IconButton,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Tab,
  TabList,
  Tabs,
  Text,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { HistoryConsultLayout } from "../Patient/HistroyConsultNoteLayout";
import Profile from "../Patient/Profile";

const PATIENT_TYPE = {
  OPD: "OPD",
  IPD: "IPD",
};

export const samplePatients = [
  {
    id: 1,
    name: "John Doe",
    age: 45,
    gender: "Male",
    contact: "+1234567890",
    type: PATIENT_TYPE.OPD,
    dob: "1979-01-15",
    bed: null,
  },
  {
    id: 2,
    name: "Jane Smith",
    age: 32,
    gender: "Female",
    contact: "+1234567891",
    type: PATIENT_TYPE.IPD,
    dob: "1992-05-20",
    bed: "Ward A - Bed 12",
  },
  {
    id: 3,
    name: "Bob Johnson",
    age: 58,
    gender: "Male",
    contact: "+1234567892",
    type: PATIENT_TYPE.OPD,
    dob: "1966-08-10",
    bed: null,
  },
  {
    id: 4,
    name: "Alice Brown",
    age: 28,
    gender: "Female",
    contact: "+1234567893",
    type: PATIENT_TYPE.IPD,
    dob: "1996-12-25",
    bed: "Ward B - Bed 5",
  },
];

const WriteConsultNote = ({ isOpen, onClose, initialPatient = null }: any) => {
  const toast = useToast();
  const [tabs, setTabs] = useState(
    initialPatient ? [{ id: Date.now(), patient: initialPatient }] : []
  );
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [showPatientSelector, setShowPatientSelector] = useState(
    !initialPatient
  );
  const [showSummaryPanel, setShowSummaryPanel] = useState(true);

  const [consultData, setConsultData] = useState({});

  const handleAddTab = () => {
    setShowPatientSelector(true);
  };

  const handlePatientSelect = (patientId) => {
    const patient = samplePatients.find((p) => p.id === parseInt(patientId));
    if (patient) {
      const newTab = { id: Date.now(), patient };
      setTabs([...tabs, newTab]);
      setActiveTabIndex(tabs.length);
      setShowPatientSelector(false);
    }
  };

  const handleCloseTab = (index) => {
    const newTabs = tabs.filter((_, i) => i !== index);
    setTabs(newTabs);
    if (activeTabIndex >= newTabs.length) {
      setActiveTabIndex(Math.max(0, newTabs.length - 1));
    }
  };

  const handleSave = () => {
    const activeTab = tabs[activeTabIndex];
    const data = consultData[activeTab.id];

    console.log("Saving consultation note:", {
      patient: activeTab.patient,
      data,
    });

    toast({
      title: "Consultation note saved",
      status: "success",
      duration: 3000,
      isClosable: true,
    });
  };
 

  const activeTab = tabs[activeTabIndex];
  const activePatient = activeTab?.patient;
  const activeConsultData = activeTab ? consultData[activeTab.id] || {} : {};

  const handleShowSummary = () => {
    setShowSummaryPanel(!showSummaryPanel);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="full">
      <ModalOverlay />
      <ModalContent height="100vh" margin={0} borderRadius={0}>
        <ModalHeader
          position="sticky"
          top={0}
          bg="white"
          zIndex={10}
          borderBottomWidth={1}
          p={0}
        >
          <Flex align="center" justify="space-between" px={4} py={2}>
            {tabs.length > 0 && (
              <Tabs index={activeTabIndex} onChange={setActiveTabIndex}>
                <HStack spacing={0} align="center">
                  <TabList border="none" flex={1}>
                    {tabs.map((tab, index) => (
                      <Tab
                        key={tab.id}
                        position="relative"
                        borderWidth={1}
                        borderRadius="md"
                        mr={1}
                        _selected={{ bg: "blue.50", borderColor: "blue.500" }}
                      >
                        <HStack spacing={2}>
                          <Text>{tab.patient.name}</Text>
                          {tabs.length > 1 && (
                            <IconButton
                              aria-label="Close tab"
                              icon={<CloseIcon />}
                              size="xs"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCloseTab(index);
                              }}
                            />
                          )}
                        </HStack>
                      </Tab>
                    ))}
                  </TabList>
                  <Box
                    as="button"
                    onClick={handleAddTab}
                    w="32px"
                    h="32px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    borderRadius="md"
                    ml={1}
                    _hover={{ bg: "gray.100" }}
                    transition="background 0.2s"
                  >
                    <AddIcon boxSize={3} color="gray.600" />
                  </Box>
                </HStack>
              </Tabs>
            )}
            <ModalCloseButton position="relative" top={0} right={0} />
          </Flex>
        </ModalHeader>

        <Modal
          isOpen={showPatientSelector}
          onClose={() => setShowPatientSelector(false)}
          size="md"
          isCentered
        >
          <ModalOverlay bg="blackAlpha.300" backdropFilter="blur(4px)" />
          <ModalContent>
            <ModalHeader>Select Patient</ModalHeader>
            <ModalCloseButton />
            <ModalBody pb={6}>
              <VStack spacing={3} align="stretch">
                {samplePatients
                  .filter((p) => !tabs.some((t) => t.patient.id === p.id))
                  .map((patient) => (
                    <Box
                      key={patient.id}
                      p={4}
                      borderWidth={1}
                      borderRadius="md"
                      cursor="pointer"
                      _hover={{ bg: "blue.50", borderColor: "blue.500" }}
                      onClick={() => handlePatientSelect(patient.id.toString())}
                      transition="all 0.2s"
                    >
                      <VStack align="start" spacing={1}>
                        <Text fontWeight="semibold" fontSize="lg">
                          {patient.name}
                        </Text>
                        <HStack spacing={4} fontSize="sm" color="gray.600">
                          <Text>{patient.age} years</Text>
                          <Badge
                            colorScheme={
                              patient.gender === "Male" ? "blue" : "pink"
                            }
                          >
                            {patient.gender}
                          </Badge>
                          <Badge
                            colorScheme={
                              patient.type === PATIENT_TYPE.IPD
                                ? "purple"
                                : "green"
                            }
                          >
                            {patient.type}
                          </Badge>
                          <Text>{patient.contact}</Text>
                        </HStack>
                      </VStack>
                    </Box>
                  ))}
                {samplePatients.filter(
                  (p) => !tabs.some((t) => t.patient.id === p.id)
                ).length === 0 && (
                  <Text color="gray.500" textAlign="center" py={4}>
                    All patients already have open consultation tabs
                  </Text>
                )}
              </VStack>
            </ModalBody>
          </ModalContent>
        </Modal>

        {activePatient && !showPatientSelector && (
          <ModalBody p={0} overflow="hidden" flex={1}>
            <Flex height="100%">
              <Profile patientId={1} handleShowSummary={handleShowSummary} />
              <HistoryConsultLayout />
            </Flex>
          </ModalBody>
        )}
      </ModalContent>
    </Modal>
  );
};

export default WriteConsultNote;
