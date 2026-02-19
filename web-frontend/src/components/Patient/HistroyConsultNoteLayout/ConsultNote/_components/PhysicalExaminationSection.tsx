import React from "react";
import {
  Box,
  Card,
  CardBody,
  Text,
  Button,
  Wrap,
  WrapItem,
  VStack,
  Spinner,
  Center,
  HStack,
} from "@chakra-ui/react";
import { Eye } from "lucide-react";

interface PhysicalExamSection {
  id: string;
  label: string;
  findings: string[];
}

interface PhysicalExaminationSectionProps {
  activePhysicalExams: PhysicalExamSection[];
  examFindings: Record<string, "normal" | "abnormal">;
  onToggleFinding: (sectionId: string, finding: string) => void;
  onSetFindingStatus: (
    sectionId: string,
    finding: string,
    status: "normal" | "abnormal"
  ) => void;
  isLoading?: boolean;
  isWideLayout?: boolean;
}

export const PhysicalExaminationSection: React.FC<
  PhysicalExaminationSectionProps
> = ({
  activePhysicalExams,
  examFindings,
  onToggleFinding,
  onSetFindingStatus,
  isLoading = false,
  isWideLayout = false,
}) => {
    if (isLoading) {
      return (
        <Card boxShadow="sm">
          <CardBody>
            <Center h="200px">
              <Spinner size="lg" color="teal.500" />
            </Center>
          </CardBody>
        </Card>
      );
    }

    return (
      <Card boxShadow="sm">
        <CardBody
          display="flex"
          flexDirection="column"
          padding={isWideLayout ? 2 : '12px'}
        >
          <HStack>
            <Text
              fontWeight="bold"
              color="gray.700"
              fontSize={isWideLayout ? "sm" : "md"}
              mb={isWideLayout ? 1 : 2}
            >
              Physical Examination
            </Text>
            {!isWideLayout && (
              <Text fontSize="xs" color="gray.600" mb={2}>
                (Click finding to cycle states, or hover and click ✓ (normal) or ✗
                (abnormal))
              </Text>
            )}
          </HStack>

          <Box
            flex="1"
            overflowY={activePhysicalExams.length > 4 ? "auto" : "visible"}
            pr={1}
          >
            {activePhysicalExams.length > 0 ? (
              <Box
                display="grid"
                gridTemplateColumns={isWideLayout ? "repeat(2, 1fr)" : "1fr"}
                gap={isWideLayout ? 3 : 2}
              >
                {activePhysicalExams.map((section) => (
                  <Box
                    key={section.id}
                    bg={isWideLayout ? "white" : "gray.50"}
                    p={isWideLayout ? 3 : 2}
                    borderRadius="md"
                    borderWidth={1}
                    borderColor="gray.200"
                  >
                    <Text
                      fontWeight="semibold"
                      fontSize={isWideLayout ? "xs" : "sm"}
                      color="teal.600"
                      mb={isWideLayout ? 2 : 1}
                    >
                      {section.label}
                    </Text>
                    <Wrap spacing={1.5} mb={isWideLayout ? 0 : 1}>
                      {section.findings.map((finding) => {
                        const findingKey = `${section.id}-${finding}`;
                        const status = examFindings[findingKey];

                        let colorScheme = "gray";
                        let variant = "outline";
                        let bgColor = "white";

                        if (status === "normal") {
                          colorScheme = "green";
                          variant = "outline";
                          bgColor = "green.50";
                        } else if (status === "abnormal") {
                          colorScheme = "red";
                          variant = "outline";
                          bgColor = "red.50";
                        }

                        return (
                          <WrapItem key={finding}>
                            <Box position="relative" role="group">
                              <Button
                                size={isWideLayout ? "xs" : "sm"}
                                fontSize={isWideLayout ? "9px" : "sm"}
                                colorScheme={colorScheme}
                                variant={variant}
                                bg={status ? bgColor : "white"}
                                onClick={() =>
                                  onToggleFinding(section.id, finding)
                                }
                                px={isWideLayout ? 1 : 2}
                                minW={isWideLayout ? "50px" : "70px"}
                                position="relative"
                              >
                                {finding}
                              </Button>

                              {isWideLayout && (
                                <Box
                                  position="absolute"
                                  top="0"
                                  left="0"
                                  width="100%"
                                  height="100%"
                                  opacity={0}
                                  _groupHover={{ opacity: 0.5 }}
                                  transition="opacity 0.2s"
                                  zIndex={2}
                                  display="flex"
                                  borderRadius="md"
                                  overflow="hidden"
                                >
                                  <Box
                                    flex="1"
                                    bg="green.400"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSetFindingStatus(
                                        section.id,
                                        finding,
                                        "normal"
                                      );
                                    }}
                                    _hover={{ bg: "green.500" }}
                                    transition="background 0.2s"
                                  />
                                  <Box
                                    flex="1"
                                    bg="red.400"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSetFindingStatus(
                                        section.id,
                                        finding,
                                        "abnormal"
                                      );
                                    }}
                                    _hover={{ bg: "red.500" }}
                                    transition="background 0.2s"
                                  />
                                </Box>
                              )}

                              {!isWideLayout && (
                                <Box
                                  position="absolute"
                                  top="0"
                                  left="0"
                                  width="100%"
                                  height="100%"
                                  opacity={0}
                                  _groupHover={{ opacity: 0.5 }}
                                  transition="opacity 0.2s"
                                  zIndex={2}
                                  display="flex"
                                  borderRadius="md"
                                  overflow="hidden"
                                >
                                  <Box
                                    flex="1"
                                    bg="green.400"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSetFindingStatus(
                                        section.id,
                                        finding,
                                        "normal"
                                      );
                                    }}
                                    _hover={{ bg: "green.500" }}
                                    transition="background 0.2s"
                                  />
                                  <Box
                                    flex="1"
                                    bg="red.400"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSetFindingStatus(
                                        section.id,
                                        finding,
                                        "abnormal"
                                      );
                                    }}
                                    _hover={{ bg: "red.500" }}
                                    transition="background 0.2s"
                                  />
                                </Box>
                              )}
                            </Box>
                          </WrapItem>
                        );
                      })}
                    </Wrap>
                  </Box>
                ))}
              </Box>
            ) : (
              <Box
                flex="1"
                p={isWideLayout ? 4 : 8}
                borderWidth={2}
                borderStyle="dashed"
                borderColor="gray.300"
                borderRadius="md"
                textAlign="center"
                bg="white"
                display="flex"
                flexDirection="column"
                justifyContent="center"
              >
                <Eye
                  size={isWideLayout ? 24 : 32}
                  color="#CBD5E0"
                  style={{ margin: "0 auto 6px" }}
                />
                <Text
                  color="gray.500"
                  fontSize={isWideLayout ? "xs" : "md"}
                >
                  No examination sections enabled
                </Text>
                {!isWideLayout && (
                  <Text color="gray.400" fontSize="sm" mt={1}>
                    Enable sections in Physical Examination settings
                  </Text>
                )}
              </Box>
            )}
          </Box>
        </CardBody>
      </Card>
    );
  };