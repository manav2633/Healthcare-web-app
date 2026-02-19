import React from "react";
import {
  VStack,
  FormControl,
  FormLabel,
  HStack,
  Input,
  Text,
  Wrap,
  WrapItem,
  Button,
  Box,
  Icon,
} from "@chakra-ui/react";
import { FaClock, FaCalendarAlt } from "react-icons/fa";

interface InvestigationFormProps {
  frequency: string;
  setFrequency: (value: string) => void;
  duration: string;
  setDuration: (value: string) => void;
  durationUnit: string;
  setDurationUnit: (value: string) => void;
  startDate: string;
  endDate: string;
}

const frequencyOptions = [
  "Once",
  "STAT",
  "AM Draw",
  "Daily",
  "BID",
  "TID",
  "QID",  
  "Pend D/C",
  "Code",
];

const durationUnits = ["times", "hours", "days", "weeks"];

export const InvestigationForm: React.FC<InvestigationFormProps> = ({
  frequency,
  setFrequency,
  duration,
  setDuration,
  durationUnit,
  setDurationUnit,
  startDate,
  endDate,
}) => {
  return (
    <VStack spacing={3} align="stretch"  >
      <Box
        bg="gradient-to-br from-teal.50 to-blue.50"
        p={3}
        borderRadius="md"
        borderWidth="1px"
        borderColor="teal.200"
        shadow="sm"
      >
        <FormControl>
          <FormLabel fontSize="sm" fontWeight="bold" color="teal.700" mb={2}>
            <HStack spacing={2}>
              <Icon as={FaClock} boxSize={4} />
              <Text>Frequency</Text>
            </HStack>
          </FormLabel>
          <Wrap spacing={2}>
            {frequencyOptions.map((freq) => (
              <WrapItem key={freq}>
                <Button
                  size="xs"
                  variant={frequency === freq ? "solid" : "outline"}
                  colorScheme={frequency === freq ? "teal" : "gray"}
                  onClick={() => setFrequency(freq)}
                  fontWeight="semibold"
                  px={3}
                  borderRadius="full"
                  _hover={{
                    transform: "translateY(-1px)",
                    shadow: "md",
                  }}
                  transition="all 0.2s"
                  bg={frequency === freq ? "teal.500" : "white"}
                  color={frequency === freq ? "white" : "gray.700"}
                >
                  {freq}
                </Button>
              </WrapItem>
            ))}
          </Wrap>
        </FormControl>
      </Box>

      <Box
        bg="gradient-to-br from-purple.50 to-pink.50"
        p={3}
        borderRadius="md"
        borderWidth="1px"
        borderColor="purple.200"
        shadow="sm"
      >
        <FormControl>
          <FormLabel fontSize="sm" fontWeight="bold" color="purple.700" mb={2}>
            <HStack spacing={2}>
              <Icon as={FaCalendarAlt} boxSize={4} />
              <Text>Duration</Text>
            </HStack>
          </FormLabel>
          <HStack spacing={3} mb={2} align="center">
            <Text fontSize="sm" fontWeight="semibold" color="purple.700" minW="24px">
              For
            </Text>
            <Input
              type="number"
              min="1"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              size="sm"
              width="100px"
              textAlign="center"
              fontWeight="bold"
              fontSize="md"
              bg="white"
              borderColor="purple.300"
              borderWidth="2px"
              _focus={{
                borderColor: "purple.500",
                shadow: "md",
              }}
              borderRadius="md"
            />
          </HStack>
          <Wrap spacing={2}>
            {durationUnits.map((unit) => (
              <WrapItem key={unit}>
                <Button
                  size="xs"
                  variant={durationUnit === unit ? "solid" : "outline"}
                  colorScheme={durationUnit === unit ? "purple" : "gray"}
                  onClick={() => setDurationUnit(unit)}
                  fontWeight="semibold"
                  px={4}
                  borderRadius="full"
                  _hover={{
                    transform: "translateY(-1px)",
                    shadow: "md",
                  }}
                  transition="all 0.2s"
                  bg={durationUnit === unit ? "purple.500" : "white"}
                  color={durationUnit === unit ? "white" : "gray.700"}
                  textTransform="capitalize"
                >
                  {unit}
                </Button>
              </WrapItem>
            ))}
          </Wrap>
        </FormControl>
      </Box>

      {
        startDate && endDate && (
          <Box
            bg="gradient-to-r from-green.50 via-emerald.50 to-teal.50"
            p={3}
            borderRadius="md"
            borderWidth="1px"
            borderColor="green.300"
            shadow="sm"
          >
            <HStack spacing={4} justify="space-between">
              <VStack align="start" spacing={0} flex={1}>
                <Text fontSize="2xs" fontWeight="medium" color="green.600" textTransform="uppercase">
                  Start Date
                </Text>
                <Text fontSize="sm" fontWeight="bold" color="green.800">
                  {new Date(startDate).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
              </VStack>
              <Box borderLeftWidth="2px" borderColor="green.300" height="35px" />
              <VStack align="end" spacing={0} flex={1}>
                <Text fontSize="2xs" fontWeight="medium" color="green.600" textTransform="uppercase">
                  End Date
                </Text>
                <Text fontSize="sm" fontWeight="bold" color="green.800">
                  {new Date(endDate).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
              </VStack>
            </HStack>
          </Box>
        )
      }
    </VStack >
  );
};