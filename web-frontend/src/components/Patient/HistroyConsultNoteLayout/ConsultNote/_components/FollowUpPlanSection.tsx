import React from "react";
import {
  Box,
  Card,
  CardBody,
  Text,
  Button,
  VStack,
  HStack,
  Input,
  Select,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";

interface FollowUpPlan {
  duration: string;
  customDuration: string;
  durationUnit: string;
  consultationMethod: string;
}

interface FollowUpPlanSectionProps {
  followUpPlan: FollowUpPlan;
  onFollowUpPlanChange: (plan: FollowUpPlan) => void;
  isWideLayout?: boolean;
}

export const FollowUpPlanSection: React.FC<FollowUpPlanSectionProps> = ({
  followUpPlan,
  onFollowUpPlanChange,
  isWideLayout = false,
}) => {
  const handleDurationChange = (duration: string) => {
    onFollowUpPlanChange({ ...followUpPlan, duration });
  };

  const handleCustomDurationChange = (customDuration: string) => {
    onFollowUpPlanChange({ ...followUpPlan, customDuration });
  };

  const handleDurationUnitChange = (durationUnit: string) => {
    onFollowUpPlanChange({ ...followUpPlan, durationUnit });
  };

  const handleConsultationMethodChange = (consultationMethod: string) => {
    onFollowUpPlanChange({ ...followUpPlan, consultationMethod });
  };

  return (
    <Box padding={isWideLayout ? 0 : '12px'} borderWidth={isWideLayout ? 0 : 1} borderRadius="md" bg={isWideLayout ? "transparent" : "gray.50"}>
      {isWideLayout ? (
        <Card boxShadow="sm">
          <CardBody>
            <Text fontWeight="bold" color="gray.700" fontSize="sm" mb={3}>
              Follow-up Plan
            </Text>

            <VStack spacing={3} align="stretch">
              <Box>
                <Text fontSize="xs" fontWeight="medium" mb={2} color="gray.600">
                  Follow-up Duration
                </Text>
                <Wrap spacing={2}>
                  {["5 Days", "1 Week", "1 Year"].map((dur) => (
                    <WrapItem key={dur}>
                      <Button
                        size="sm"
                        variant={followUpPlan.duration === dur ? "solid" : "outline"}
                        colorScheme={followUpPlan.duration === dur ? "teal" : "gray"}
                        onClick={() => handleDurationChange(dur)}
                      >
                        {dur}
                      </Button>
                    </WrapItem>
                  ))}
                  <WrapItem>
                    <Button
                      size="sm"
                      variant={followUpPlan.duration === "Custom" ? "solid" : "outline"}
                      colorScheme={followUpPlan.duration === "Custom" ? "teal" : "gray"}
                      onClick={() => handleDurationChange("Custom")}
                    >
                      Custom
                    </Button>
                  </WrapItem>
                </Wrap>
              </Box>

              {followUpPlan.duration === "Custom" && (
                <Box>
                  <Text fontSize="xs" fontWeight="medium" mb={1} color="gray.600">
                    Duration
                  </Text>
                  <HStack spacing={2}>
                    <Input
                      size="sm"
                      placeholder="Enter duration"
                      value={followUpPlan.customDuration}
                      onChange={(e) => handleCustomDurationChange(e.target.value)}
                    />
                    <Select
                      size="sm"
                      value={followUpPlan.durationUnit}
                      onChange={(e) => handleDurationUnitChange(e.target.value)}
                      width="120px"
                    >
                      <option value="Days">Days</option>
                      <option value="Weeks">Weeks</option>
                      <option value="Months">Months</option>
                      <option value="Years">Years</option>
                    </Select>
                  </HStack>
                </Box>
              )}

              <Box>
                <Text fontSize="xs" fontWeight="medium" mb={2} color="gray.600">
                  Consultation Method
                </Text>
                <Wrap spacing={2}>
                  {["In Person", "Telehealth"].map((method) => (
                    <WrapItem key={method}>
                      <Button
                        size="sm"
                        variant={followUpPlan.consultationMethod === method ? "solid" : "outline"}
                        colorScheme={followUpPlan.consultationMethod === method ? "teal" : "gray"}
                        onClick={() => handleConsultationMethodChange(method)}
                      >
                        {method}
                      </Button>
                    </WrapItem>
                  ))}
                </Wrap>
              </Box>
            </VStack>
          </CardBody>
        </Card>
      ) : (
        <>
          <Text fontWeight="bold" fontSize="sm" color="teal.600" mb={3}>
            Follow-up Plan
          </Text>

          <VStack spacing={1} align="stretch">
            <Box>
              <Text fontSize="xs" fontWeight="medium" mb={1} color="gray.600">
                Follow-up Duration
              </Text>
              <Wrap spacing={2} marginBottom="0px">
                {["5 Days", "1 Week", "1 Year"].map((dur) => (
                  <WrapItem key={dur} marginBottom="0px">
                    <Button
                      size="sm"
                      variant={followUpPlan.duration === dur ? "solid" : "outline"}
                      colorScheme={followUpPlan.duration === dur ? "teal" : "gray"}
                      onClick={() => handleDurationChange(dur)}
                    >
                      {dur}
                    </Button>
                  </WrapItem>
                ))}
                <WrapItem>
                  <Button
                    size="sm"
                    variant={followUpPlan.duration === "Custom" ? "solid" : "outline"}
                    colorScheme={followUpPlan.duration === "Custom" ? "teal" : "gray"}
                    onClick={() => handleDurationChange("Custom")}
                  >
                    Custom
                  </Button>
                </WrapItem>
              </Wrap>
            </Box>

            {followUpPlan.duration === "Custom" && (
              <Box>
                <Text fontSize="xs" fontWeight="medium" mb={1} color="gray.600">
                  Duration
                </Text>
                <HStack spacing={2}>
                  <Input
                    size="sm"
                    placeholder="Enter duration"
                    value={followUpPlan.customDuration}
                    onChange={(e) => handleCustomDurationChange(e.target.value)}
                  />
                  <Select
                    size="sm"
                    value={followUpPlan.durationUnit}
                    onChange={(e) => handleDurationUnitChange(e.target.value)}
                    width="120px"
                  >
                    <option value="Days">Days</option>
                    <option value="Weeks">Weeks</option>
                    <option value="Months">Months</option>
                    <option value="Years">Years</option>
                  </Select>
                </HStack>
              </Box>
            )}

            <Box>
              <Text fontSize="xs" fontWeight="medium" mb={1} color="gray.600">
                Consultation Method
              </Text>
              <Wrap spacing={2}>
                {["In Person", "Telehealth"].map((method) => (
                  <WrapItem key={method}>
                    <Button
                      size="sm"
                      variant={followUpPlan.consultationMethod === method ? "solid" : "outline"}
                      colorScheme={followUpPlan.consultationMethod === method ? "teal" : "gray"}
                      onClick={() => handleConsultationMethodChange(method)}
                    >
                      {method}
                    </Button>
                  </WrapItem>
                ))}
              </Wrap>
            </Box>
          </VStack>
        </>
      )}
    </Box>
  );
};