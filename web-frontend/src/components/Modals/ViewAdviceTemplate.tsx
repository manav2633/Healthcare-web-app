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
  List,
  ListItem,
  ListIcon,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import { MdCheckCircle } from "react-icons/md";

interface ViewAdviceTemplateProps {
  isOpen: boolean;
  onClose: () => void;
  templateId: number;
  onEdit?: () => void;
}

interface TemplateDetails {
  id: number;
  name: string;
  type: string;
  advice: Array<{ adviceText: string }>;
}

const ViewAdviceTemplate = ({
  isOpen,
  onClose,
  templateId,
  onEdit,
}: ViewAdviceTemplateProps) => {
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
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>View Advice Template</ModalHeader>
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
                <Text fontWeight="bold" fontSize="sm" color="gray.500" mb={2}>
                  Advice List
                </Text>
                <List spacing={3}>
                  {template.advice.map((adv, index) => (
                    <ListItem
                      key={index}
                      display="flex"
                      alignItems="center"
                      p={2}
                      bg="gray.50"
                      borderRadius="md"
                    >
                      <ListIcon as={MdCheckCircle} color="green.500" />
                      <Text>{adv.adviceText}</Text>
                    </ListItem>
                  ))}
                </List>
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

export default ViewAdviceTemplate;
