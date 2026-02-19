import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  VStack,
  HStack,
  Text,
  Flex,
  IconButton,
  useToast,
  Badge,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Progress,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  useDisclosure,
  Spinner,
  Center,
  Grid,
  GridItem,
} from '@chakra-ui/react';
import { X, Calendar, Plus, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import Select from 'react-select';
import { fetcher } from '@/services/fetcher';
import { formatLastUpdated } from '@/utils/commonFunctions';
import { useConsultationStore } from '@/stores/consultation-store';

interface VaccinationScheduleItem {
  vaccinationId: number;
  categoryId: number;
  categoryName: string;
  vaccineName: string;
  gender: string;
  defaultTotalDoses: number;
  doseGapDays: number | null;
  minAgeMonths: number;
  maxAgeMonths: number;
  isMandatory: boolean;
  status: 'GIVEN' | 'OVERDUE' | 'UPCOMING';
  dosesGiven: number;
  lastGivenDate: string | null;
  lastVaccinationId: number | null;
  notes: string | null;
}

interface PatientInfo {
  patientId: number;
  patientName: string;
  gender: string;
  dateOfBirth: string;
  ageMonths: number;
  ageYears: number;
}

interface GroupedVaccination {
  categoryId: number;
  categoryName: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  vaccinations: VaccinationScheduleItem[];
  completedCount: number;
  totalCount: number;
}

interface VaccinationCategory {
  id: number;
  categoryname: string;
  categorycode: string;
  minAgeMonths: number;
  maxAgeMonths: number;
}

interface VaccinationSidePanelProps {
  isVisible: boolean;
  width: string;
  isResizing: boolean;
  onClose: () => void;
}

// Helper function to transform backend response (lowercase) to camelCase
const transformScheduleItem = (item: any): VaccinationScheduleItem => ({
  vaccinationId: item.vaccinationid,
  categoryId: item.categoryid,
  categoryName: item.categoryname,
  vaccineName: item.vaccinename,
  gender: item.gender,
  defaultTotalDoses: item.defaulttotaldoses,
  doseGapDays: item.dosegapdays,
  minAgeMonths: item.minagemonths,
  maxAgeMonths: item.maxagemonths,
  isMandatory: item.ismandatory,
  status: item.status,
  dosesGiven: item.dosesgiven,
  lastGivenDate: item.lastgivendate,
  lastVaccinationId: item.lastvaccinationid,
  notes: item.notes,
});

export const VaccinationSidePanel: React.FC<VaccinationSidePanelProps> = ({
  isVisible,
  width,
  isResizing,
  onClose,
}) => {
  const toast = useToast();
  const { isOpen, onOpen, onClose: onModalClose } = useDisclosure();

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatientData = tabs[activeTabIndex]?.patient;
  const activePatientId = activePatientData?.patientId;

  const [activeTab, setActiveTab] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null);
  const [schedule, setSchedule] = useState<VaccinationScheduleItem[]>([]);
  const [categories, setCategories] = useState<VaccinationCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<{ value: number; label: string } | null>(null);

  const [overdueData, setOverdueData] = useState<GroupedVaccination[]>([]);
  const [givenData, setGivenData] = useState<GroupedVaccination[]>([]);
  const [upcomingData, setUpcomingData] = useState<GroupedVaccination[]>([]);

  // Form state for adding vaccination
  const [selectedVaccination, setSelectedVaccination] = useState<VaccinationScheduleItem | null>(null);
  const [formData, setFormData] = useState({
    vaccinationId: '',
    doseNumber: 1,
    vaccinationDate: new Date().toISOString().split('T')[0],
    batchNumber: '',
    adverseEvent: '',
  });

  // Fetch categories on mount
  useEffect(() => {
    if (isVisible) {
      fetchCategories();
    }
  }, [isVisible]);

  // Fetch vaccination schedule
  useEffect(() => {
    if (isVisible && activePatientId) {
      fetchVaccinationSchedule();
    }
  }, [isVisible, activePatientId]);

  const fetchCategories = async () => {
    try {
      const response = await fetcher(
        { path: "/vaccination/category/list" },
        {
          json: {
            search: '',
            custom: { isActive: true },
            pageable: { pageNumber: 0, pageSize: 100 }
          }
        },
      );
      if (response.content) {
        setCategories(response.content);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchVaccinationSchedule = async () => {
    if (!activePatientId) return;

    setIsLoading(true);
    try {
      const response = await fetcher(
        { path: "/patient-vaccination/list" },
        {
          json: {
            search: '',
            custom: {
              patientId: activePatientId.toString(),
              isActive: true,
            },
            pageable: { pageNumber: 0, pageSize: 1000 }
          }
        },
      );

      if (response.success && response.schedule) {
        const transformedSchedule = response.schedule.map(transformScheduleItem);
        setSchedule(transformedSchedule);
        setPatientInfo(response.patientInfo);

        const givenVaccinations = transformedSchedule.filter(
          (v: VaccinationScheduleItem) =>
            v.lastGivenDate !== null &&
            v.lastGivenDate !== undefined &&
            v.lastGivenDate !== ''
        );

        if (givenVaccinations.length > 0) {
          const validDates = givenVaccinations
            .map((v: VaccinationScheduleItem) => {
              try {
                const date = new Date(v.lastGivenDate!);
                return !isNaN(date.getTime()) ? date : null;
              } catch {
                return null;
              }
            })
            .filter((date: Date | null): date is Date => date !== null)
            .sort((a: Date, b: Date) => b.getTime() - a.getTime());

          if (validDates.length > 0) {
            setLastUpdated(validDates[0].toISOString());
          }
        }
      }
    } catch (error) {
      console.error('Error fetching vaccination schedule:', error);
      toast({
        title: 'Error loading vaccination data',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Process and group vaccinations by category and status
  useEffect(() => {
    if (schedule.length > 0) {
      processGroupedData();
    }
  }, [schedule, selectedCategory]);

  const processGroupedData = () => {
    const categoryMap = new Map<number, GroupedVaccination>();

    // Filter by selected category first
    const filteredSchedule = selectedCategory
      ? schedule.filter(item => item.categoryId === selectedCategory.value)
      : schedule;

    filteredSchedule.forEach(item => {
      if (!categoryMap.has(item.categoryId)) {
        categoryMap.set(item.categoryId, {
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          minAgeMonths: item.minAgeMonths,
          maxAgeMonths: item.maxAgeMonths,
          vaccinations: [],
          completedCount: 0,
          totalCount: 0,
        });
      }

      const group = categoryMap.get(item.categoryId)!;
      group.vaccinations.push(item);
      group.completedCount += item.dosesGiven;
      group.totalCount += item.defaultTotalDoses;
    });

    const allGroups = Array.from(categoryMap.values());

    const overdue: GroupedVaccination[] = [];
    const given: GroupedVaccination[] = [];
    const upcoming: GroupedVaccination[] = [];



    allGroups.forEach(group => {
      const hasOverdue = group.vaccinations.some(v => v.status === 'OVERDUE');
      const hasGiven = group.vaccinations.some(v => v.status === 'GIVEN');
      const hasUpcoming = group.vaccinations.some(v => v.status === 'UPCOMING');

      if (hasOverdue) {
        overdue.push({
          ...group,
          vaccinations: group.vaccinations.filter(v => v.status === 'OVERDUE' || v.status === 'GIVEN')
        });
      }

      if (hasGiven) {
        given.push({
          ...group,
          vaccinations: group.vaccinations.filter(v => v.status === 'GIVEN')
        });
      }

      if (hasUpcoming) {
        upcoming.push({
          ...group,
          vaccinations: group.vaccinations.filter(v => v.status === 'UPCOMING')
        });
      }
    });

    setOverdueData(overdue);
    setGivenData(given);
    setUpcomingData(upcoming);
  };

  const handleTabChange = (index: number) => {
    setActiveTab(index);
  };

  const handleCategoryChange = (option: any) => {
    setSelectedCategory(option);
  };

  const calculateDefaultDate = (dob: string, categoryName: string): string => {
    if (!dob) return new Date().toISOString().split('T')[0];

    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return new Date().toISOString().split('T')[0];

    const lowerCategory = categoryName.toLowerCase();

    if (lowerCategory.includes('birth')) {
      return dob;
    }

    const weeksMatch = lowerCategory.match(/(\d+)\s*week/);
    if (weeksMatch) {
      const weeks = parseInt(weeksMatch[1]);
      const targetDate = new Date(birthDate);
      targetDate.setDate(birthDate.getDate() + (weeks * 7));
      return targetDate.toISOString().split('T')[0];
    }

    const monthsMatch = lowerCategory.match(/(\d+)\s*month/);
    if (monthsMatch) {
      const months = parseInt(monthsMatch[1]);
      const targetDate = new Date(birthDate);
      targetDate.setMonth(birthDate.getMonth() + months);
      return targetDate.toISOString().split('T')[0];
    }

    const yearsMatch = lowerCategory.match(/(\d+)\s*year/);
    if (yearsMatch) {
      const years = parseInt(yearsMatch[1]);
      const targetDate = new Date(birthDate);
      targetDate.setFullYear(birthDate.getFullYear() + years);
      return targetDate.toISOString().split('T')[0];
    }

    // Default to current date if no specific pattern matches
    return new Date().toISOString().split('T')[0];
  };

  const openAddModal = (vaccination: VaccinationScheduleItem) => {
    setSelectedVaccination(vaccination);
    const nextDoseNumber = vaccination.dosesGiven + 1;

    // Calculate default date based on DOB and category
    // Use patientInfo state which is populated from the API response
    const dob = patientInfo?.dateOfBirth;
    const defaultDate = (dob && vaccination.categoryName)
      ? calculateDefaultDate(dob, vaccination.categoryName)
      : new Date().toISOString().split('T')[0];

    setFormData({
      vaccinationId: vaccination.vaccinationId.toString(),
      doseNumber: nextDoseNumber,
      vaccinationDate: defaultDate,
      batchNumber: '',
      adverseEvent: '',
    });
    onOpen();
  };

  const handleAddVaccination = async () => {
    if (!formData.vaccinationId || !formData.vaccinationDate || !formData.batchNumber || !activePatientId) {
      toast({
        title: 'Please fill all required fields',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        patientId: activePatientId,
        vaccinationId: parseInt(formData.vaccinationId),
        doseNumber: formData.doseNumber,
        vaccinationDate: formData.vaccinationDate,
        batchNumber: formData.batchNumber,
        administeredBy: null,
        facilityId: null,
        adverseEvent: formData.adverseEvent || null,
        isActive: true,
      };

      const res = await fetcher({ path: '/patient-vaccination/create' }, { json: payload });

      if (res?.success) {
        toast({
          title: 'Vaccination added successfully',
          status: 'success',
          duration: 3000,
        });
        onModalClose();
        await fetchVaccinationSchedule();
      } else if (res?.message) {
        toast({
          title: res.message,
          status: 'error',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Error adding vaccination:', error);
      toast({
        title: 'Error adding vaccination',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const renderVaccinationCard = (group: GroupedVaccination) => {
    const percentage = group.totalCount > 0
      ? (group.completedCount / group.totalCount) * 100
      : 0;

    return (
      <AccordionItem
        key={group.categoryId}
        border="1px solid"
        borderColor="gray.200"
        borderRadius="md"
        mb={2}
      >
        <AccordionButton
          _expanded={{ bg: 'gray.50' }}
          borderRadius="md"
          py={2}
          px={3}
        >
          <Box flex="1" textAlign="left">
            <HStack justify="space-between" width="100%">
              <VStack align="start" spacing={0}>
                <Text fontWeight="semibold" fontSize="sm" mb={0}>
                  {group.categoryName}
                </Text>
                <Text fontSize="xs" color="gray.600" mb={0}>
                  {group.minAgeMonths}-{group.maxAgeMonths} months
                </Text>
              </VStack>
              <HStack spacing={2}>
                <Badge
                  colorScheme={
                    percentage === 100 ? 'green' :
                      percentage > 50 ? 'yellow' :
                        'red'
                  }
                  fontSize="xs"
                  px={2}
                  py={0.5}
                >
                  {group.completedCount}/{group.totalCount}
                </Badge>
                <AccordionIcon />
              </HStack>
            </HStack>
            <Progress
              value={percentage}
              size="sm"
              colorScheme={
                percentage === 100 ? 'green' :
                  percentage > 50 ? 'yellow' :
                    'red'
              }
              mt={1}
              borderRadius="full"
            />
          </Box>
        </AccordionButton>

        <AccordionPanel pb={2} pt={2} px={3}>
          <VStack align="stretch" spacing={2}>
            {group.vaccinations.map(vaccine => {
              const isCompleted = vaccine.dosesGiven >= vaccine.defaultTotalDoses;
              const isPartiallyGiven = vaccine.dosesGiven > 0 && vaccine.dosesGiven < vaccine.defaultTotalDoses;

              return (
                <Box
                  key={vaccine.vaccinationId}
                  p={2}
                  bg={isCompleted ? 'green.50' : isPartiallyGiven ? 'yellow.50' : 'white'}
                  border="1px solid"
                  borderColor={isCompleted ? 'green.200' : isPartiallyGiven ? 'yellow.200' : 'gray.200'}
                  borderRadius="md"
                >
                  <HStack justify="space-between">
                    <HStack spacing={2} flex={1}>
                      {isCompleted ? (
                        <CheckCircle size={16} color="green" />
                      ) : vaccine.status === 'OVERDUE' ? (
                        <AlertCircle size={16} color="red" />
                      ) : (
                        <Clock size={16} color="gray" />
                      )}
                      <VStack align="start" spacing={0} flex={1}>
                        <Text fontWeight="medium" fontSize="sm" mb={0}>
                          {vaccine.vaccineName}
                        </Text>
                        <HStack spacing={2}>
                          <Text fontSize="xs" color="gray.600" mb={0}>
                            {vaccine.dosesGiven}/{vaccine.defaultTotalDoses} doses
                          </Text>
                          <Badge
                            size="sm"
                            colorScheme={
                              vaccine.status === 'GIVEN' ? 'green' :
                                vaccine.status === 'OVERDUE' ? 'red' :
                                  'blue'
                            }
                            fontSize="xs"
                          >
                            {vaccine.status}
                          </Badge>
                        </HStack>
                      </VStack>
                    </HStack>
                    {!isCompleted && (
                      <IconButton
                        icon={<Plus size={14} />}
                        size="xs"
                        colorScheme={vaccine.status === 'OVERDUE' ? 'red' : 'green'}
                        aria-label="Add vaccination"
                        onClick={() => openAddModal(vaccine)}
                        backgroundColor={'gray.100'}
                      />
                    )}
                  </HStack>

                  {vaccine.lastGivenDate && (
                    <Text fontSize="xs" color="gray.600" mt={1} mb={0}>
                      <strong>Last:</strong> {new Date(vaccine.lastGivenDate).toLocaleDateString()}
                    </Text>
                  )}
                </Box>
              );
            })}
          </VStack>
        </AccordionPanel>
      </AccordionItem>
    );
  };


  const categoryOptions = [
    { value: 0, label: 'All Categories' },
    ...categories.map(cat => ({
      value: cat.id,
      label: cat.categoryname
    }))
  ];

  if (!isVisible) return null;

  return (
    <>
      <Box
        width={width}
        bg="white"
        borderRight="1px solid"
        borderColor="gray.200"
        display="flex"
        flexDirection="column"
        height="100%"
        transition={isResizing ? 'none' : 'width 0.2s'}
        overflow="hidden"
      >
        {/* Header */}
        <Flex
          pl={2}
          pr={2}
          py={2}
          borderBottom="1px solid"
          borderColor="gray.200"
          bg="white"
          justify="space-between"
          align="center"
        >
          <VStack align="start" spacing={0}>
            <Text fontSize="md" mb={0} fontWeight="semibold" color="gray.800">
              Vaccination
            </Text>
            {patientInfo && (
              <Text fontSize="xs" mb={0} color="gray.600">
                {patientInfo.patientName} ({patientInfo.ageYears}y {patientInfo.ageMonths % 12}m)
              </Text>
            )}
            {lastUpdated && (
              <Text fontSize="xs" mb={0} color="gray.600">
                Last: {formatLastUpdated(lastUpdated)}
              </Text>
            )}
          </VStack>
          <IconButton
            icon={<X size={18} />}
            aria-label="Close panel"
            size="sm"
            variant="ghost"
            onClick={onClose}
            backgroundColor={'gray.100'}
          />
        </Flex>

        {/* Tabs with Category Filter */}
        <Box flex="1" overflow="hidden">
          <Tabs
            colorScheme="teal"
            h="100%"
            isLazy
            variant="enclosed"
            index={activeTab}
            onChange={handleTabChange}
          >
            <Flex px={3} pt={2} bg="gray.50" align="center" justify="space-between" gap={2}>
              <TabList border="none" flex={1}>
                <Tab fontSize="xs" fontWeight="medium" py={1.5} px={2}>
                  <HStack spacing={1}>
                    <AlertCircle size={14} />
                    <Text mb={0}>Overdue</Text>
                    {overdueData.length > 0 && (
                      <Badge colorScheme="red" borderRadius="full" fontSize="xs">
                        {overdueData.length}
                      </Badge>
                    )}
                  </HStack>
                </Tab>
                <Tab fontSize="xs" fontWeight="medium" py={1.5} px={2}>
                  <HStack spacing={1}>
                    <CheckCircle size={14} />
                    <Text mb={0}>Given</Text>
                    {givenData.length > 0 && (
                      <Badge colorScheme="green" borderRadius="full" fontSize="xs">
                        {givenData.length}
                      </Badge>
                    )}
                  </HStack>
                </Tab>
                <Tab fontSize="xs" fontWeight="medium" py={1.5} px={2}>
                  <HStack spacing={1}>
                    <Clock size={14} />
                    <Text mb={0}>Upcoming</Text>
                    {upcomingData.length > 0 && (
                      <Badge colorScheme="blue" borderRadius="full" fontSize="xs">
                        {upcomingData.length}
                      </Badge>
                    )}
                  </HStack>
                </Tab>
              </TabList>

              <Box minW="140px" maxW="180px">
                <Select
                  options={categoryOptions}
                  value={selectedCategory || categoryOptions[0]}
                  onChange={handleCategoryChange}
                  placeholder="Filter..."
                  isClearable
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: '28px',
                      fontSize: '12px',
                      borderColor: '#E2E8F0',
                    }),
                    option: (base) => ({
                      ...base,
                      fontSize: '12px',
                      padding: '4px 8px',
                    }),
                    placeholder: (base) => ({
                      ...base,
                      fontSize: '12px',
                    }),
                  }}
                />
              </Box>
            </Flex>

            <TabPanels h="calc(100% - 48px)" overflowY="auto">
              {/* OVERDUE TAB */}
              <TabPanel p={3} h="100%">
                {isLoading ? (
                  <Center h="200px">
                    <Spinner size="lg" color="teal.500" />
                  </Center>
                ) : overdueData.length === 0 ? (
                  <Center h="200px">
                    <VStack spacing={2}>
                      <CheckCircle size={40} color="green" />
                      <Text color="gray.500" fontSize="sm" mb={0}>No overdue vaccinations</Text>
                    </VStack>
                  </Center>
                ) : (
                  <Accordion allowMultiple>
                    {overdueData.map(group => renderVaccinationCard(group))}
                  </Accordion>
                )}
              </TabPanel>

              {/* GIVEN TAB */}
              <TabPanel p={3} h="100%">
                {isLoading ? (
                  <Center h="200px">
                    <Spinner size="lg" color="teal.500" />
                  </Center>
                ) : givenData.length === 0 ? (
                  <Center h="200px">
                    <VStack spacing={2}>
                      <Calendar size={40} color="gray" />
                      <Text color="gray.500" fontSize="sm" mb={0}>No vaccinations given yet</Text>
                    </VStack>
                  </Center>
                ) : (
                  <Accordion allowMultiple>
                    {givenData.map(group => renderVaccinationCard(group))}
                  </Accordion>
                )}
              </TabPanel>

              {/* UPCOMING TAB */}
              <TabPanel p={3} h="100%">
                {isLoading ? (
                  <Center h="200px">
                    <Spinner size="lg" color="teal.500" />
                  </Center>
                ) : upcomingData.length === 0 ? (
                  <Center h="200px">
                    <VStack spacing={2}>
                      <Clock size={40} color="gray" />
                      <Text color="gray.500" fontSize="sm" mb={0}>No upcoming vaccinations</Text>
                    </VStack>
                  </Center>
                ) : (
                  <Accordion allowMultiple>
                    {upcomingData.map(group => renderVaccinationCard(group))}
                  </Accordion>
                )}
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Box>

      {/* Add Vaccination Modal - Compact Version */}
      <Modal isOpen={isOpen} onClose={onModalClose} size="md">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader py={3}>
            <Text fontSize="md" mb={0}>Add Vaccination</Text>
            {selectedVaccination && (
              <Text fontSize="xs" fontWeight="normal" color="gray.600" mt={0.5} mb={0}>
                {selectedVaccination.vaccineName} - Dose {formData.doseNumber}/{selectedVaccination.defaultTotalDoses}
              </Text>
            )}
          </ModalHeader>
          <ModalCloseButton />

          <ModalBody py={3}>
            <VStack spacing={3}>
              <Grid templateColumns="repeat(2, 1fr)" gap={3} width="100%">
                <GridItem>
                  <FormControl isRequired>
                    <FormLabel fontSize="xs" mb={1}>Dose Number</FormLabel>
                    <Input
                      type="number"
                      size="sm"
                      value={formData.doseNumber}
                      onChange={(e) => setFormData({ ...formData, doseNumber: parseInt(e.target.value) || 1 })}
                      min={1}
                      max={selectedVaccination?.defaultTotalDoses}
                    />
                  </FormControl>
                </GridItem>

                <GridItem>
                  <FormControl isRequired>
                    <FormLabel fontSize="xs" mb={1}>Date</FormLabel>
                    <Input
                      type="date"
                      size="sm"
                      value={formData.vaccinationDate}
                      onChange={(e) => setFormData({ ...formData, vaccinationDate: e.target.value })}
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </FormControl>
                </GridItem>
              </Grid>

              <FormControl isRequired>
                <FormLabel fontSize="xs" mb={1}>Batch Number</FormLabel>
                <Input
                  size="sm"
                  value={formData.batchNumber}
                  onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                  placeholder="Enter batch number"
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="xs" mb={1}>Adverse Event (Optional)</FormLabel>
                <Textarea
                  size="sm"
                  value={formData.adverseEvent}
                  onChange={(e) => setFormData({ ...formData, adverseEvent: e.target.value })}
                  placeholder="Describe any adverse reactions"
                  rows={2}
                />
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter py={3}>
            <HStack spacing={2}>
              <Button size="sm" variant="ghost" onClick={onModalClose} isDisabled={isSaving}>
                Cancel
              </Button>
              <Button
                size="sm"
                colorScheme="green"
                onClick={handleAddVaccination}
                isLoading={isSaving}
                loadingText="Adding..."
              >
                Add Vaccination
              </Button>
            </HStack>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};  