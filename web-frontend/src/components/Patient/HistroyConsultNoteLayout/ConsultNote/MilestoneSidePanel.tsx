import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  VStack,
  HStack,
  Wrap,
  WrapItem,
  Text,
  Flex,
  IconButton,
  useToast,
  Badge,
  Divider,
} from '@chakra-ui/react';
import { X, Calendar } from 'lucide-react';
import { fetcher } from '@/services/fetcher';
import { formatLastUpdated } from '@/utils/commonFunctions';

interface MilestoneSidePanelProps {
  isVisible: boolean;
  width: string;
  isResizing: boolean;
  patientDob: number;
  patientId: number;
  onClose: () => void;
}

interface Milestone {
  label: string;
  key: string;
  options: string[];
  minAgeMonths: number;
}

const milestones: Milestone[] = [
  {
    label: "Social Smile",
    key: "socialSmile",
    options: ["Yes (1 month)", "Yes (2 month)", "No", "Delayed"],
    minAgeMonths: 1
  },
  {
    label: "Recognizing Mother",
    key: "recognizingMother",
    options: ["Yes (2 month)", "Yes (3 month)", "No", "Delayed"],
    minAgeMonths: 2
  },
  {
    label: "Head Holding",
    key: "headHolding",
    options: ["Yes (4 month)", "Yes (5 month)", "No", "Delayed"],
    minAgeMonths: 4
  },
  {
    label: "Sat up without help",
    key: "satUpWithoutHelp",
    options: ["Yes (7 month)", "Yes (8 month)", "Yes (9 month)", "No", "Delayed"],
    minAgeMonths: 7
  },
  {
    label: "Spoke First Word",
    key: "spokeFirstWord",
    options: ["Yes (9 month)", "Yes (10 month)", "No", "Delayed"],
    minAgeMonths: 9
  },
  {
    label: "Walk Without help",
    key: "walkWithoutHelp",
    options: ["Yes (12 month)", "Yes (13 month)", "Yes (14 month)", "No", "Delayed"],
    minAgeMonths: 12
  },
  {
    label: "Spoke Sentences",
    key: "spokeSentences",
    options: ["Yes (15 month)", "Yes (16 month)", "Yes (17 month)", "Yes (18 month)", "No", "Delayed"],
    minAgeMonths: 15
  },
  {
    label: "Stayed Dry all night",
    key: "stayedDryAllNight",
    options: ["Yes (After 3 Years)", "No", "Delayed"],
    minAgeMonths: 36
  }
];

const calculateAgeInMonths = (dob: number): number => {
  if (!dob) return 0;
  const birthDate = new Date(dob);
  const today = new Date();

  let months = (today.getFullYear() - birthDate.getFullYear()) * 12;
  months += today.getMonth() - birthDate.getMonth();

  if (today.getDate() < birthDate.getDate()) {
    months--;
  }

  return months;
};

const getDefaultSelection = (milestone: Milestone, ageInMonths: number): string => {
  if (ageInMonths < milestone.minAgeMonths) {
    return '';
  }

  // Find the option that matches the current age
  const matchingOption = milestone.options.find(option => {
    const match = option.match(/\((\d+)\s*month/i);
    if (match) {
      const optionMonth = parseInt(match[1]);
      return optionMonth === ageInMonths;
    }
    return false;
  });

  if (matchingOption) {
    return matchingOption;
  }

  // Find the closest lower age option
  const numericOptions = milestone.options
    .map(option => {
      const match = option.match(/\((\d+)\s*month/i);
      return match ? { option, month: parseInt(match[1]) } : null;
    })
    .filter(item => item !== null && item.month <= ageInMonths)
    .sort((a, b) => b!.month - a!.month);

  if (numericOptions.length > 0 && numericOptions[0]) {
    return numericOptions[0].option;
  }

  // For "After 3 Years" type options
  if (ageInMonths >= 36) {
    const afterYearsOption = milestone.options.find(opt =>
      opt.toLowerCase().includes('after') || opt.toLowerCase().includes('year')
    );
    if (afterYearsOption) {
      return afterYearsOption;
    }
  }

  return '';
};


export const MilestoneSidePanel: React.FC<MilestoneSidePanelProps> = ({
  isVisible,
  width,
  isResizing,
  patientDob,
  patientId,
  onClose,
}) => {
  const toast = useToast();
  const [milestoneHistory, setMilestoneHistory] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ageInMonths, setAgeInMonths] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [savedData, setSavedData] = useState<Record<string, string>>({});

  // Calculate age and set defaults
  useEffect(() => {
    if (patientDob) {
      const months = calculateAgeInMonths(patientDob);
      setAgeInMonths(months);

      // Set default selections based on age
      const defaults: Record<string, string> = {};
      milestones.forEach(milestone => {
        defaults[milestone.key] = getDefaultSelection(milestone, months);
      });
      setMilestoneHistory(defaults);
    }
  }, [patientDob]);

  // Fetch existing milestone data
  useEffect(() => {
    const fetchMilestoneHistory = async () => {
      if (!patientId) return;

      setIsLoading(true);
      try {
        const response = await fetcher(
          {
            path: `/user/get-milestone-history`,
          },
          {
            json: {
              patientId: patientId
            }
          }
        );

        if (response?.success && response.data) {
          const milestones_data = response.data.milestones || {};
          const updateHistory = response.data.update_date_history || [];

          // Get latest update date
          if (updateHistory.length > 0) {
            setLastUpdated(updateHistory[0].updated_at);
          }
          setSavedData(milestones_data);

          // Merge fetched data with defaults
          const completeHistory: Record<string, string> = {};
          milestones.forEach(milestone => {
            completeHistory[milestone.key] = milestones_data[milestone.key] ||
              getDefaultSelection(milestone, ageInMonths);
          });

          setMilestoneHistory(completeHistory);
        }
      } catch (error) {
        console.error("Error fetching milestone history:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (isVisible) {
      fetchMilestoneHistory();
    }
  }, [patientId, isVisible, ageInMonths]);

  const handleMilestoneChange = (key: string, value: string) => {
    setMilestoneHistory(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const completeHistory: Record<string, string> = {};
      milestones.forEach(milestone => {
        completeHistory[milestone.key] = milestoneHistory[milestone.key] || "";
      });

      const response = await fetcher(
        {
          path: `/user/save-milestone-history`,
        },
        {
          json: {
            patientId: patientId,
            appointmentId: null,
            milestoneHistory: completeHistory,
            consultationType: "opd",
            admissionId: null
          }
        }
      );

      if (response?.success) {
        toast({
          title: "Success",
          description: "Milestone history saved successfully",
          status: "success",
          duration: 3000,
          isClosable: true,
        });

        // Update last updated time
        setLastUpdated(new Date().toISOString());
        setSavedData(completeHistory);
        onClose();
      } else {
        throw new Error(response?.message || "Failed to save");
      }
    } catch (error) {
      console.error("Error saving milestone history:", error);
      toast({
        title: "Error",
        description: "Failed to save milestone history",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const isMilestoneEnabled = (milestone: Milestone): boolean => {
    return ageInMonths >= milestone.minAgeMonths;
  };

  const isDataFromDB = (key: string): any => {
    return savedData[key] && savedData[key].trim() !== '';
  };
  const getFilledCount = (): number => {
    return Object.values(milestoneHistory).filter(value => value && value.trim() !== '').length;
  };

  if (!isVisible) return null;

  return (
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
        borderBottom="1px solid"
        borderColor="gray.200"
        bg="white"
        justify="space-between"
        align="center"
      >
        <VStack align="start" spacing={0}>
          <HStack spacing={1}>
            <Text fontSize="lg" mb={0} fontWeight="semibold" color="gray.800">
              Milestone History
            </Text>
            <Badge
              colorScheme={getFilledCount() === 8 ? "green" : "orange"}
              fontSize="xs"
              px={1}
              py={0.5}
              mb={0}
              mt={1}
              borderRadius="lg"
            >
              {getFilledCount()}/8
            </Badge>
          </HStack>
        </VStack>
        <HStack spacing={1}>
          {lastUpdated && (
            <HStack spacing={1}  >
              <Text fontSize="xs" mb={0} color="gray.700">
                Last updated: <span className='font-semibold from-neutral-950'>{formatLastUpdated(lastUpdated)}</span>
              </Text>
            </HStack>
          )}
          <IconButton
            icon={<X size={20} />}
            aria-label="Close panel"
            size="sm"
            variant="ghost"
            onClick={onClose}
            ml={4}
            backgroundColor={'gray.100' }
          />
        </HStack>
      </Flex>

      {/* Main Content */}
      <Box flex="1" overflowY="auto" pl={2} pr={2} pt={1} pb={0}>
        {isLoading ? (
          <Box textAlign="center" py={8}>
            <Text color="gray.500">Loading milestone history...</Text>
          </Box>
        ) : (
          <VStack spacing={1} align="stretch">
            {milestones.map((milestone) => {
              const isEnabled = isMilestoneEnabled(milestone);
              const hasDBData = isDataFromDB(milestone.key);
              return (
                <Box key={milestone.key}>
                  <HStack mb={1} justify="space-between">
                    <Text
                      fontSize="sm"
                      fontWeight="medium"
                      mb={0}
                      color={isEnabled ? "gray.700" : "gray.400"}
                    >
                      {milestone.label}

                      {!hasDBData && (
                        <Badge ml={3} colorScheme="gray" mb={0} fontSize="9px" px={2} py={0.5}>
                          Not Saved
                        </Badge>)}
                    </Text>

                    {!isEnabled && (
                      <Badge colorScheme="gray" mb={0} fontSize="9px" px={2} py={0.5}>
                        {milestone.minAgeMonths}+ months
                      </Badge>
                    )}
                  </HStack>
                  <HStack spacing={1} className='flex'>
                    {milestone.options.map((option) => (
                      <Button
                        size="sm"
                        variant={milestoneHistory[milestone.key] === option ? 'solid' : 'outline'}
                        colorScheme={milestoneHistory[milestone.key] === option ? 'teal' : 'gray'}
                        onClick={() => isEnabled && handleMilestoneChange(milestone.key, option)}
                        isDisabled={!isEnabled}
                        cursor={isEnabled ? 'pointer' : 'not-allowed'}
                        opacity={isEnabled ? 1 : 0.5}
                        _hover={isEnabled ? { transform: 'scale(1.02)', transition: 'transform 0.2s' } : {}}
                      >
                        {option}
                      </Button>
                    ))}
                  </HStack>
                  <Divider mt={2} mb={0} />
                </Box>
              );
            })}
          </VStack>
        )}
      </Box>

      {/* Footer */}
      <Box p={4} borderTop="1px solid" borderColor="gray.200" bg="gray.50">
        <HStack spacing={3} justify="flex-end">
          <Button variant="ghost" onClick={onClose} size="md">
            Cancel
          </Button>
          <Button
            colorScheme="green"
            onClick={handleSave}
            size="md"
            px={8}
            isLoading={isSaving}
            isDisabled={isLoading}
          >
            Save
          </Button>
        </HStack>
      </Box>
    </Box>
  );
};