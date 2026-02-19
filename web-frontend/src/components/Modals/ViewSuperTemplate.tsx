"use client";

import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  VStack,
  Box,
  Text,
  HStack,
  Divider,
  Badge,
  Button,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Tag,
} from "@chakra-ui/react";

interface Investigation {
  id: number;
  investigationName: string;
  notes?: string;
}

interface Medication {
  id: number;
  medicineName: string;
  dosage?: string;
  duration?: string;
  route?: string;
  instructions?: string;
}

interface Advice {
  id: number;
  adviceText: string;
}

interface TemplateData {
  id: number;
  name: string;
  type: string;
  description?: string;
  investigations?: Investigation[];
  medications?: Medication[];
  advice?: Advice[];
}

interface ViewSuperTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    id: number;
    name: string;
    description?: string;
    investigations: TemplateData[];
    medications: TemplateData[];
    advice: TemplateData[];
  } | null;
}

const ViewSuperTemplate = ({
  isOpen,
  onClose,
  data,
}: ViewSuperTemplateProps) => {
  if (!data) return null;

  const totalTemplates =
    (data.investigations?.length || 0) +
    (data.medications?.length || 0) +
    (data.advice?.length || 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="6xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          <VStack align="start" spacing={2}>
            <HStack spacing={3}>
              <Text>Super Template Details</Text>

            </HStack>
            <Text fontSize="2xl" fontWeight="bold" color="teal.600">
              {data.name}
            </Text>
            {data.description && (
              <Text fontSize="sm" color="gray.600" fontWeight="normal">
                {data.description}
              </Text>
            )}
          </VStack>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack align="stretch" spacing={4}>



            {data.investigations && data.investigations.length > 0 && (
              <Box>
                <Text fontSize="lg" fontWeight="bold" mb={3} color="blue.700">
                  Investigation Templates ({data.investigations.length})
                </Text>
                <Accordion allowMultiple>
                  {data.investigations.map((template) => (
                    <AccordionItem key={template.id} borderColor="blue.200">
                      <AccordionButton _expanded={{ bg: "blue.50" }}>
                        <Box flex="1" textAlign="left">
                          <HStack>

                            <Text fontWeight="medium">{template.name}</Text>
                          </HStack>
                        </Box>
                        <AccordionIcon />
                      </AccordionButton>
                      <AccordionPanel pb={4} bg="blue.25">
                        {template.description && (
                          <Text fontSize="sm" color="gray.600" mb={3}>
                            {template.description}
                          </Text>
                        )}
                        {template.investigations && template.investigations.length > 0 ? (
                          <Table size="sm" variant="simple">
                            <Thead>
                              <Tr>
                                <Th>Investigation Name</Th>

                              </Tr>
                            </Thead>
                            <Tbody>
                              {template.investigations.map((inv) => (
                                <Tr key={inv.id}>
                                  <Td>
                                    <Badge colorScheme="blue" variant="subtle">
                                      {inv.investigationName}
                                    </Badge>
                                  </Td>

                                </Tr>
                              ))}
                            </Tbody>
                          </Table>
                        ) : (
                          <Text fontSize="sm" color="gray.500">
                            No investigations
                          </Text>
                        )}
                      </AccordionPanel>
                    </AccordionItem>
                  ))}
                </Accordion>
              </Box>
            )}


            {data.medications && data.medications.length > 0 && (
              <Box>
                <Text fontSize="lg" fontWeight="bold" mb={3} color="purple.700">
                  Medication Templates ({data.medications.length})
                </Text>
                <Accordion allowMultiple>
                  {data.medications.map((template) => (
                    <AccordionItem key={template.id} borderColor="purple.200">
                      <AccordionButton _expanded={{ bg: "purple.50" }}>
                        <Box flex="1" textAlign="left">
                          <HStack>

                            <Text fontWeight="medium">{template.name}</Text>
                          </HStack>
                        </Box>
                        <AccordionIcon />
                      </AccordionButton>
                      <AccordionPanel pb={4} bg="purple.25">
                        {template.description && (
                          <Text fontSize="sm" color="gray.600" mb={3}>
                            {template.description}
                          </Text>
                        )}
                        {template.medications && template.medications.length > 0 ? (
                          <Table size="sm" variant="simple">
                            <Thead>
                              <Tr>
                                <Th>Medicine</Th>
                                <Th>Dosage</Th>
                                <Th>Duration</Th>
                                <Th>Route</Th>
                                <Th>Instructions</Th>
                              </Tr>
                            </Thead>
                            <Tbody>
                              {template.medications.map((med) => (
                                <Tr key={med.id}>
                                  <Td>
                                    <Badge colorScheme="purple" variant="subtle">
                                      {med.medicineName}
                                    </Badge>
                                  </Td>
                                  <Td>
                                    <Text fontSize="sm">{med.dosage || "-"}</Text>
                                  </Td>
                                  <Td>
                                    <Tag colorScheme="green" size="sm">
                                      {med.duration || "-"}
                                    </Tag>
                                  </Td>
                                  <Td>
                                    <Text fontSize="sm">{med.route || "-"}</Text>
                                  </Td>
                                  <Td>
                                    <Text fontSize="sm" color="gray.600">
                                      {med.instructions || "-"}
                                    </Text>
                                  </Td>
                                </Tr>
                              ))}
                            </Tbody>
                          </Table>
                        ) : (
                          <Text fontSize="sm" color="gray.500">
                            No medications
                          </Text>
                        )}
                      </AccordionPanel>
                    </AccordionItem>
                  ))}
                </Accordion>
              </Box>
            )}


            {data.advice && data.advice.length > 0 && (
              <Box>
                <Text fontSize="lg" fontWeight="bold" mb={3} color="orange.700">
                  Advice Templates ({data.advice.length})
                </Text>
                <Accordion allowMultiple>
                  {data.advice.map((template) => (
                    <AccordionItem key={template.id} borderColor="orange.200">
                      <AccordionButton _expanded={{ bg: "orange.50" }}>
                        <Box flex="1" textAlign="left">
                          <HStack>

                            <Text fontWeight="medium">{template.name}</Text>
                          </HStack>
                        </Box>
                        <AccordionIcon />
                      </AccordionButton>
                      <AccordionPanel pb={4} bg="orange.25">
                        {template.description && (
                          <Text fontSize="sm" color="gray.600" mb={3}>
                            {template.description}
                          </Text>
                        )}
                        {template.advice && template.advice.length > 0 ? (
                          <VStack align="stretch" spacing={2}>
                            {template.advice.map((adv, idx) => (
                              <HStack
                                key={adv.id}
                                spacing={3}
                                p={2}
                                bg="white"
                                borderRadius="md"
                                borderWidth="1px"
                                borderColor="orange.200"
                              >
                                <Badge colorScheme="orange" fontSize="xs">
                                  {idx + 1}
                                </Badge>
                                <Text fontSize="sm">{adv.adviceText}</Text>
                              </HStack>
                            ))}
                          </VStack>
                        ) : (
                          <Text fontSize="sm" color="gray.500">
                            No advice
                          </Text>
                        )}
                      </AccordionPanel>
                    </AccordionItem>
                  ))}
                </Accordion>
              </Box>
            )}


            {totalTemplates === 0 && (
              <Box
                p={8}
                textAlign="center"
                bg="gray.50"
                borderRadius="md"
                borderWidth="1px"
                borderColor="gray.200"
              >
                <Text color="gray.500">
                  No templates are linked to this super template.
                </Text>
              </Box>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter>
          <Button colorScheme="gray" onClick={onClose}>
            Close
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ViewSuperTemplate;
