import React from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  VStack,
  Spinner,
  Text,
  Textarea,
  Box,
} from "@chakra-ui/react";

interface SpeechRecordingModalProps {
  isOpen: boolean;
  onClose: () => void;
  isProcessing: boolean;
  transcribedText: string;
  onTranscribedTextChange: (text: string) => void;
  onApply: () => void;
}

export const SpeechRecordingModal: React.FC<SpeechRecordingModalProps> = ({
  isOpen,
  onClose,
  isProcessing,
  transcribedText,
  onTranscribedTextChange,
  onApply,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Voice Transcription</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {isProcessing ? (
            <VStack spacing={4} py={8}>
              <Spinner size="xl" color="blue.500" thickness="4px" />
              <Text color="gray.600">Processing your speech...</Text>
            </VStack>
          ) : (
            <VStack spacing={4} align="stretch">
              <Box>
                <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.600">
                  Transcribed Text:
                </Text>
                <Textarea
                  value={transcribedText}
                  onChange={(e) => onTranscribedTextChange(e.target.value)}
                  rows={8}
                  placeholder="Edit transcribed text if needed..."
                  bg="gray.50"
                />
              </Box>
              <Text fontSize="xs" color="gray.500">
                You can edit the text above before applying it to the consultation note.
              </Text>
            </VStack>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            Cancel
          </Button>
          <Button
            colorScheme="blue"
            onClick={onApply}
            isDisabled={!transcribedText.trim() || isProcessing}
            isLoading={isProcessing}
          >
            Apply to Note
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};