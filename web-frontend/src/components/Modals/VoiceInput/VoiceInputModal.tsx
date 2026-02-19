import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Text,
  Box,
  Textarea,
  IconButton,
  Flex,
} from "@chakra-ui/react";
import { Mic, X } from "lucide-react";
import Draggable from "react-draggable";

interface VoiceInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertText: (text: string) => void;
}

const VoiceInputModal: React.FC<VoiceInputModalProps> = ({
  isOpen,
  onClose,
  onInsertText,
}) => {
  const [recordedText, setRecordedText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    
    if ("webkitSpeechRecognition" in window) {
      
      const recognition = new webkitSpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US"; 

      recognition.onresult = (event: any) => {
        let interimTranscript = "";
        let finalTranscript = recordedText;

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        setRecordedText(finalTranscript);
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsRecording(false);
      };

      recognition.onend = () => {
        if (isRecording) {
          recognition.start();
        }
      };

      recognitionRef.current = recognition;
    } else {
      console.error("Speech recognition not supported");
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [recordedText, isRecording]);

  const handleStartRecording = () => {
    try {
      if (recognitionRef.current) {
        recognitionRef.current.start();
        setIsRecording(true);
      }
    } catch (error) {
      console.error("Error starting recording:", error);
    }
  };

  const handleStopRecording = () => {
    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        setIsRecording(false);
      }
    } catch (error) {
      console.error("Error stopping recording:", error);
    }
  };

  const handleInsert = () => {
    onInsertText(recordedText);
    setRecordedText("");
    setIsRecording(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setRecordedText("");
        setIsRecording(false);
        onClose();
      }}
      isCentered
    >
      <ModalOverlay />
      <Draggable handle=".drag-handle">
        <ModalContent w="400px" position="absolute" top="100px">
          <ModalHeader
            className="drag-handle"
            cursor="move"
            bg="teal.500"
            color="white"
            borderTopRadius="md"
            py={3}
          >
            <Flex justify="space-between" align="center">
              <Text fontSize="md">Voice Input</Text>
              <IconButton
                icon={<X size={18} />}
                size="sm"
                variant="ghost"
                color="white"
                _hover={{ bg: "teal.600" }}
                onClick={onClose}
                aria-label="Close modal"
              />
            </Flex>
          </ModalHeader>

          <ModalBody py={4}>
            <Text mb={2} fontSize="sm" color="gray.600">
              Recorded Text:
            </Text>
            <Textarea
              value={recordedText}
              onChange={(e) => setRecordedText(e.target.value)}
              placeholder="Transcribed text will appear here..."
              size="sm"
              rows={4}
              mb={4}
            />

            <Flex justify="center">
              <IconButton
                icon={<Mic size={20} />}
                aria-label="Start Recording"
                colorScheme={isRecording ? "red" : "teal"}
                size="lg"
                isRound
                onClick={
                  isRecording ? handleStopRecording : handleStartRecording
                }
              />
            </Flex>
          </ModalBody>

          <ModalFooter bg="gray.50" borderBottomRadius="md">
            <Button variant="ghost" mr={3} onClick={onClose} size="sm">
              Cancel
            </Button>
            <Button
              colorScheme="teal"
              onClick={handleInsert}
              size="sm"
              isDisabled={!recordedText}
            >
              Insert Text
            </Button>
          </ModalFooter>
        </ModalContent>
      </Draggable>
    </Modal>
  );
};

export default VoiceInputModal;
