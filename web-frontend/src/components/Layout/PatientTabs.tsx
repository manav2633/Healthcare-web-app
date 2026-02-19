import {
  Flex,
  HStack,
  Tabs,
  TabList,
  Tab,
  IconButton,
  Box,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Button,
  FormControl,
  FormLabel,
  TabPanel,
  TabPanels,
  Text,
  useToast,
} from "@chakra-ui/react";
import { AddIcon, CloseIcon } from "@chakra-ui/icons";
import { useConsultationStore } from "@/stores/consultation-store";
import { toast } from "react-toastify";
import { useRouter } from "next/router";
import { fetcher } from "@/services/fetcher";
import AsyncSelect from "react-select/async";
import { useEffect, useState } from "react";



interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (patient: any) => void;
  existingTabs: any[];
}
const PatientTabs = () => {
  const router = useRouter();
  const { isOpen, onOpen, onClose } = useDisclosure();

  const { tabs, activeTabIndex, addTab, closeTab, setActiveTabIndex } =
    useConsultationStore();

  const handleConfirmAdd = (patient: any) => {
    const existingTabIndex = tabs.findIndex(
      (tab) =>
        tab.patient?.id === patient.value ||
        tab.patient?.patientId === patient.value ||
        (tab.patient?.id === patient.value || tab.patient?.patientId === patient.value)
    );

    if (existingTabIndex !== -1) {
      setActiveTabIndex(existingTabIndex);
      toast.info(`Switched to existing consultation for ${patient.label}`);
      onClose();
      router.push("/patient-consultation");
      return;
    }

    addTab({
      id: patient.value,
      name: patient.label,
      patientId: patient.value,
      consultationType: patient?.patient_type?.toLowerCase(),
      admissionId: patient?.patient_type === 'IPD' ? patient?.admission_id : 0,
    });
    onClose();
    router.push("/patient-consultation");
    toast.success(`Added new consultation for ${patient.label}`);
  };

  const handleCloseTab = (index: number) => {
    const isPatientConsultation = router.pathname === "/patient-consultation";
    closeTab(index);

    if (isPatientConsultation && tabs.length - 1 <= 0) {
      router.back();
    }
    toast.success("Closed consultation tab");
  };

  return (
    <>
      <Flex align="center" justify="space-between" px={3} py={2} zIndex={10}>
        <Tabs
          index={activeTabIndex}
          onChange={setActiveTabIndex}
          variant="unstyled"
        >
          <HStack spacing={1} align="center">
            <TabList
              border="none"
              display="flex"
              alignItems="center"
              overflowX="auto"
              gap={1}
              css={{
                "&::-webkit-scrollbar": { height: "4px" },
                "&::-webkit-scrollbar-thumb": {
                  background: "#d1d5db",
                  borderRadius: "4px",
                },
              }}
            >
              {tabs?.map((tab, index) => (
                <Tab
                  key={tab?.id}
                  px={3}
                  py={2}
                  minH="34px"
                  w="140px"
                  borderWidth="1px"
                  borderColor={
                    activeTabIndex === index ? "teal.400" : "gray.200"
                  }
                  borderRadius="md"
                  bg={activeTabIndex === index ? "teal.50" : "gray.50"}
                  _hover={{
                    bg: activeTabIndex === index ? "teal.100" : "gray.100",
                  }}
                  _selected={{
                    bg: "teal.100",
                    borderColor: "teal.500",
                    fontWeight: "600",
                    color: "teal.700",
                  }}
                  transition="all 0.15s ease"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  mb="0"
                  position="relative"
                >

                  <Box
                    as="span"
                    fontSize="8px"
                    fontWeight="700"
                    w="15px"
                    h="15px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    borderRadius="full"
                    textTransform="uppercase"
                    bg={
                      "green"
                    }
                    color="white"
                    position="absolute"
                    top="0px"
                    left="0px"
                    zIndex="1"

                    border="2px solid white"
                  >
                    {tab?.patient?.consultationType === "ipd" ? "I" : "O"}
                  </Box>

                  <Flex
                    align="center"
                    justify="center"
                    gap={2}
                    w="100%"
                    overflow="hidden"
                  >
                    <Box
                      as="div"
                      fontSize="sm"
                      fontWeight="500"
                      color={activeTabIndex === index ? "teal.700" : "gray.800"}
                      textAlign="center"
                      whiteSpace="nowrap"
                      textOverflow="ellipsis"
                      overflow="hidden"
                      flex="1"
                      lineHeight="1.2"
                      onClick={() => router.push("/patient-consultation")}
                    >
                      {tab?.patient.name}
                    </Box>

                    {tabs?.length > 0 && (
                      <IconButton
                        aria-label="Close tab"
                        icon={<CloseIcon boxSize={2.5} />}
                        size="xs"
                        variant="ghost"
                        color="gray.500"
                        _hover={{ color: "red.500", bg: "transparent" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCloseTab(index);
                        }}
                        h="auto"
                        minW="auto"
                        p="0"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                      />
                    )}
                  </Flex>
                </Tab>
              ))}
            </TabList>

            <Box
              as="button"
              onClick={onOpen}
              w="30px"
              h="30px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              borderRadius="md"
              border="1px solid"
              borderColor="gray.300"
              _hover={{ bg: "gray.100" }}
              transition="all 0.2s ease"
              flexShrink={0}
            >
              <AddIcon boxSize={3} color="gray.600" />
            </Box>
          </HStack>
        </Tabs>
      </Flex>

      <AddPatientModal
        isOpen={isOpen}
        onClose={onClose}
        onConfirm={handleConfirmAdd}
        existingTabs={tabs}
      />
    </>
  );
};

const AddPatientModal = ({
  isOpen,
  onClose,
  onConfirm,
  existingTabs,
}: Props) => {
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [patientsOPD, setPatientsOPD] = useState<any[]>([]);
  const [patientsIPD, setPatientsIPD] = useState<any[]>([]);
  const [activeModule, setActiveModule] = useState<'opd' | 'ipd'>('opd');

  const toast = useToast();

  const patientType = activeModule === 'opd' ? 'OPD' : 'IPD';

  const findPatients = async (inputText: string): Promise<any[]> => {
    try {
      const res = await fetcher(
        { path: `/user/patients-with-appointments` },
        {
          json: {
            keywords: inputText || '',
            patient_type: patientType,
          },
        }
      );

      if (res?.success && Array.isArray(res.data)) {
        const formatted = res.data.map((patient: any) => {
          const isAlreadyOpen = existingTabs.some(
            (tab) =>
              tab.patient?.id === patient.id ||
              tab.patient?.patientId === patient.id
          );

          return {
            ...patient,
            value: patient.id,
            label: `${patient.full_name} | ${patient.gender?.charAt(0) || '?'}`,
            isAlreadyOpen,
            patient_type: patient.patient_type,
          };
        });

        // Save to corresponding list
        if (activeModule === 'opd') {
          setPatientsOPD(formatted);
        } else {
          setPatientsIPD(formatted);
        }

        return formatted;
      }
      return [];
    } catch (error) {
      console.error('Error fetching patients:', error);
      return [];
    }
  };

  // Load patients when modal opens or module changes
  useEffect(() => {
    if (isOpen) {
      findPatients(''); // initial load for current active module
    }
  }, [isOpen, activeModule]);

  const handleConfirm = () => {
    if (!selectedPatient) {
      toast({
        title: 'Please select a patient',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    onConfirm({
      ...selectedPatient,
      patient_type: patientType,
    });

    setSelectedPatient(null);
  };

  const formatOptionLabel = (option: any) => (
    <Flex align="center" gap={2}>
      <span>{option.label}</span>
      {option.isAlreadyOpen && (
        <span
          style={{
            fontSize: '11px',
            color: '#38B2AC',
            fontWeight: '500',
            backgroundColor: '#E6FFFA',
            padding: '2px 8px',
            borderRadius: '4px',
          }}
        >
          Open
        </span>
      )}
    </Flex>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <Flex align="center" justify="space-between">
            <HStack>
              <Text fontSize="lg" mb={0} fontWeight="semibold">
                Select Patient
              </Text>

              {/* Compact OPD / IPD toggle */}
              <Flex
                borderWidth="1px"
                borderRadius="md"
                overflow="hidden"
                height="32px"
              >
                <Box
                  as="button"
                  px={4}
                  fontSize="sm"
                  fontWeight="medium"
                  bg={activeModule === 'opd' ? 'teal.500' : 'gray.100'}
                  color={activeModule === 'opd' ? 'white' : 'gray.700'}
                  _hover={{
                    bg: activeModule === 'opd' ? 'teal.600' : 'gray.200',
                  }}
                  transition="all 0.2s"
                  onClick={() => setActiveModule('opd')}
                >
                  OPD
                </Box>

                <Box
                  as="button"
                  px={4}
                  fontSize="sm"
                  fontWeight="medium"
                  bg={activeModule === 'ipd' ? 'teal.500' : 'gray.100'}
                  color={activeModule === 'ipd' ? 'white' : 'gray.700'}
                  _hover={{
                    bg: activeModule === 'ipd' ? 'teal.600' : 'gray.200',
                  }}
                  transition="all 0.2s"
                  onClick={() => setActiveModule('ipd')}
                >
                  IPD
                </Box>
              </Flex>
            </HStack>
            <ModalCloseButton mt={1} />
          </Flex>
        </ModalHeader>

        <ModalBody pb={6}>

          {/* Search field - changes label according to active module */}
          <FormControl>
            <FormLabel>
              Search {activeModule.toUpperCase()} Patient
            </FormLabel>
            <AsyncSelect<any>
              placeholder={`Type ${activeModule.toUpperCase()} patient name...`}
              isClearable
              defaultOptions={activeModule === 'opd' ? patientsOPD : patientsIPD}
              loadOptions={findPatients}
              onChange={(val) => { setSelectedPatient(val) }}
              value={selectedPatient}
              formatOptionLabel={formatOptionLabel}
              cacheOptions
            />
          </FormControl>

          <Flex mt={8} gap={3} justify="flex-end">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              colorScheme="teal"
              onClick={handleConfirm}
              isDisabled={!selectedPatient}
            >
              {selectedPatient?.isAlreadyOpen ? 'Switch to Tab' : 'Add Patient'}
            </Button>
          </Flex>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};


export default PatientTabs;