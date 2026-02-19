import {
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  VStack,
  Text,
  Button,
  Box,
  Heading,
  Divider,
  SimpleGrid,
  Badge,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

interface ViewMedicineTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  templateId: number;
  onEdit?: () => void;
}

interface MedicationDetail {
  medicineName: string;
  dosage: string;
  duration: string;
  route?: string;
  instructions?: string;
  when?: string;
}

interface TemplateDetails {
  id: number;
  name: string;
  type: string;
  medications: MedicationDetail[];
}

const ViewMedicineTemplate = ({
  isOpen,
  onClose,
  templateId,
  onEdit,
}: ViewMedicineTemplateProps) => {
  const [template, setTemplate] = useState<TemplateDetails | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchTemplate = async () => {
      if (!templateId) return;
      setLoading(true);
      try {
        const res = await fetcher(
          { path: "/templates/view" },
          { json: { id: templateId } }
        );
        if (res) {
          setTemplate(res);
        }
      } catch (error) {
        console.error("Error fetching template:", error);
        toast.error("Error loading template");
      } finally {
        setLoading(false);
      }
    };

    if (isOpen && templateId) {
      fetchTemplate();
    }
  }, [isOpen, templateId]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="4xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>View Medicine Template</ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          {loading ? (
            <Text>Loading...</Text>
          ) : template ? (
            <VStack spacing={4} align="stretch">
              <Box>
                <Text fontWeight="bold" fontSize="sm" color="gray.500">
                  Template Name
                </Text>
                <Heading size="md">{template.name}</Heading>
              </Box>

              <Divider />

              <Box>
                <Text fontWeight="bold" fontSize="sm" color="gray.500" mb={4}>
                  Medications
                </Text>
                <SimpleGrid columns={1} spacing={4}>
                  {template.medications.map((med, index) => (
                    <Box
                      key={index}
                      p={4}
                      borderWidth={1}
                      borderRadius="md"
                      bg="gray.50"
                    >
                      <SimpleGrid columns={2} spacing={4}>
                        <Box>
                          <Text fontWeight="bold" color="gray.700">
                            Medicine Name
                          </Text>
                          <Text>{med.medicineName}</Text>
                        </Box>
                        <Box>
                          <Text fontWeight="bold" color="gray.700">
                            Dosage
                          </Text>
                          <Text>{med.dosage}</Text>
                        </Box>
                        <Box>
                          <Text fontWeight="bold" color="gray.700">
                            Duration
                          </Text>
                          <Text>{med.duration}</Text>
                        </Box>
                        {med.route && (
                          <Box>
                            <Text fontWeight="bold" color="gray.700">
                              Route
                            </Text>
                            <Badge colorScheme="blue">{med.route}</Badge>
                          </Box>
                        )}
                        {med.when && (
                          <Box>
                            <Text fontWeight="bold" color="gray.700">
                              When to Take
                            </Text>
                            <Text>{med.when}</Text>
                          </Box>
                        )}
                        {med.instructions && (
                          <Box gridColumn="span 2">
                            <Text fontWeight="bold" color="gray.700">
                              Instructions
                            </Text>
                            <Text>{med.instructions}</Text>
                          </Box>
                        )}
                      </SimpleGrid>
                    </Box>
                  ))}
                </SimpleGrid>
              </Box>
            </VStack>
          ) : (
            <Text>No template found</Text>
          )}
        </ModalBody>

        <ModalFooter>
          {onEdit && template && (
            <Button colorScheme="blue" mr={3} onClick={onEdit}>
              Edit Template
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ViewMedicineTemplate;
