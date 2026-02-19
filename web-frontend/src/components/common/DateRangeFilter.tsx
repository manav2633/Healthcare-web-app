// DateRangeFilter.tsx
import {
  Box,
  Button,
  VStack,
  HStack,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverBody,
  PopoverFooter,
  PopoverCloseButton,
  PopoverHeader,
  useDisclosure,
  Text,
  SimpleGrid,
  useBreakpointValue,
} from "@chakra-ui/react";
import {
  addDays,
  startOfToday,
  startOfMonth,
  endOfToday,
  format,
  subMonths,
  startOfYear,
  subYears,
  endOfYear
} from "date-fns";
import { useState, useEffect } from "react";
import { FiCalendar, FiX } from "react-icons/fi";

export type DateRangeValue = {
  startDate: Date | null;
  endDate: Date | null;
};

const presets = {
  today: {
    label: "Today",
    startDate: startOfToday(),
    endDate: endOfToday(),
  },
  yesterday: {
    label: "Yesterday",
    startDate: addDays(startOfToday(), -1),
    endDate: addDays(endOfToday(), -1),
  },
  last7: {
    label: "Last 7 Days",
    startDate: addDays(startOfToday(), -6),
    endDate: endOfToday(),
  },
  last30: {
    label: "Last 30 Days",
    startDate: addDays(startOfToday(), -29),
    endDate: endOfToday(),
  },
  thisMonth: {
    label: "This Month",
    startDate: startOfMonth(new Date()),
    endDate: endOfToday(),
  },
  last6Months: {
    label: "Last 6 Months",
    startDate: subMonths(startOfToday(), 6),
    endDate: endOfToday(),
  },
  lastYear: {
    label: "Last Year",
    startDate: startOfYear(subYears(new Date(), 1)),
    endDate: endOfYear(subYears(new Date(), 1)),
  },
};

export default function DateRangeFilter({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (v: DateRangeValue) => void;
}) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedPreset, setSelectedPreset] = useState<string | null>('today');

  // Responsive values
  const popoverWidth = useBreakpointValue({ base: "90vw", sm: "400px", md: "450px" });
  const buttonSize = useBreakpointValue({ base: "sm", md: "md" });
  const gridColumns = useBreakpointValue({ base: 2, sm: 3, md: 3 });

  const applyPreset = (presetKey: keyof typeof presets) => {
    const preset = presets[presetKey];
    onChange({
      startDate: preset.startDate,
      endDate: preset.endDate,
    });
    setSelectedPreset(presetKey);
    onClose();
  };

  const handleClear = () => {
    onChange({
      startDate: null,
      endDate: null,
    });
    setSelectedPreset(null);
    onClose();
  };

  const formatDateRange = () => {
    if (!value.startDate && !value.endDate) return "All Dates";

    // Check if current selection matches a preset
    if (selectedPreset && presets[selectedPreset as keyof typeof presets]) {
      return presets[selectedPreset as keyof typeof presets].label;
    }

    if (value.startDate && value.endDate) {
      return `${format(value.startDate, "MMM dd, yyyy")} - ${format(value.endDate, "MMM dd, yyyy")}`;
    }
    if (value.startDate) return `From ${format(value.startDate, "MMM dd, yyyy")}`;
    if (value.endDate) return `Until ${format(value.endDate, "MMM dd, yyyy")}`;
    return "All Dates";
  };
  useEffect(() => {
    if (!value.startDate && !value.endDate) {
      const preset = presets.today;
      onChange({
        startDate: preset.startDate,
        endDate: preset.endDate,
      });
      setSelectedPreset('today');
    }
  }, []);

  const hasFilter = value.startDate || value.endDate;

  return (
    <Popover
      isOpen={isOpen}
      onOpen={onOpen}
      onClose={onClose}
      placement="bottom-start"
      strategy="fixed"
    >
      <PopoverTrigger>
        <Button
          size={buttonSize}
          leftIcon={<FiCalendar />}
          rightIcon={hasFilter ? <FiX /> : undefined}
          variant="outline"
          onClick={(e) => {
            if (hasFilter && e.currentTarget === e.target) {
              e.stopPropagation();
            }
            onOpen();
          }}
          onClickCapture={(e) => {
            // Handle clear when clicking on X icon
            if (hasFilter && (e.target as HTMLElement).closest('svg')) {
              e.stopPropagation();
              handleClear();
            }
          }}
          maxW={{ base: "200px", sm: "250px", md: "300px" }}
          fontSize={{ base: "sm", md: "md" }}
        >
          <Text isTruncated mb={0}>{formatDateRange()}</Text>
        </Button>
      </PopoverTrigger>

      <PopoverContent width={popoverWidth}>
        <PopoverHeader fontWeight="semibold" fontSize={{ base: "sm", md: "md" }}>
          Select Date Range
        </PopoverHeader>
        <PopoverCloseButton />

        <PopoverBody>
          <VStack align="stretch" spacing={3}>
            <Text fontSize="sm" fontWeight="medium" color="gray.600">
              Quick Select
            </Text>

            <SimpleGrid columns={gridColumns} spacing={2}>
              {Object.entries(presets).map(([key, preset]) => (
                <Button
                  key={key}
                  size="sm"
                  variant={selectedPreset === key ? "solid" : "outline"}
                  colorScheme={selectedPreset === key ? "blue" : "gray"}
                  onClick={() => applyPreset(key as keyof typeof presets)}
                  fontSize={{ base: "xs", sm: "sm" }}
                  px={{ base: 2, sm: 3 }}
                >
                  {preset.label}
                </Button>
              ))}
            </SimpleGrid>
          </VStack>
        </PopoverBody>

        <PopoverFooter>
          <HStack spacing={2} justify="flex-end">
            <Button size="sm" variant="ghost" onClick={handleClear}>
              Clear All
            </Button>
          </HStack>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  );
}