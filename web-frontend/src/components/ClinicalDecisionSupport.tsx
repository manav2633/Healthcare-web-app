import React, { useState, useMemo, useRef } from "react";
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Input,
  Flex,
  useToast,
  Heading,
  Divider,
  IconButton,
} from "@chakra-ui/react";
import { FiSend, FiMic } from "react-icons/fi";
import { fetcher } from "@/services/fetcher";
import { useConsultationStore } from "@/stores/consultation-store";

interface ChatMessage {
  id: string;
  type: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface QuickAction {
  id: string;
  title: string;
  query: string;
}

const ClinicalDecisionSupport: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [lastFocusedElement, setLastFocusedElement] =
    useState<HTMLElement | null>(null);
  const [isVoiceInputOpen, setIsVoiceInputOpen] = useState(false);
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null);
  const [displayedContent, setDisplayedContent] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const quickActions: QuickAction[] = [
    {
      id: "differential-diagnosis",
      title: "Differential Diagnosis & Investigation",
      query: "Differential Diagnosis & Investigations",
    },
    {
      id: "evidence-based-management",
      title: "Evidence-Based Management",
      query: "Evidence-Based Management",
    },
    {
      id: "medicine-safety",
      title: "Medicine Safety & Interactions",
      query: "Medicine Safety & Interactions",
    },
    {
      id: "risk-scores",
      title: "Risk Scores & Prognostication",
      query: "Risk Scores & Prognostication",
    },
  ];

  const typeMessage = (content: string, messageId: string) => {
    setTypingMessageId(messageId);
    setDisplayedContent("");

    let currentIndex = 0;
    const typingSpeed = 20;

    const typeInterval = setInterval(() => {
      if (currentIndex < content.length) {
        setDisplayedContent((prev) => prev + content[currentIndex]);
        currentIndex++;


        if (chatEndRef.current) {
          chatEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      } else {
        clearInterval(typeInterval);
        setTypingMessageId(null);
        setDisplayedContent("");
      }
    }, typingSpeed);

    return () => clearInterval(typeInterval);
  };

  const sendMessage = async (query: string) => {
    if (!query.trim()) return;

    setIsLoading(true);


    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: "user",
      content: query,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);

    try {
      const data = await fetcher(
        { path: "/user/clinical-chat" },
        {
          json: {
            query: query,
            patientUserId: activePatient.patientId,
          },
        }
      );
      console.log(data);

      if (!data || !data.status) {
        throw new Error(data?.message || "Failed to get response");
      }


      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: data.response || "No response received",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);


      typeMessage(assistantMessage.content, assistantMessage.id);
    } catch (err: any) {
      console.error("Error sending message:", err);

      toast({
        title: "Error",
        description: err.message || "Failed to send message",
        status: "error",
        duration: 3000,
        isClosable: true,
      });

      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: "Sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: QuickAction) => {
    sendMessage(action.query);
  };

  const handleSendMessage = () => {
    if (inputMessage.trim()) {
      sendMessage(inputMessage.trim());
      setInputMessage("");
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleOpenVoiceInput = () => {
    setIsVoiceInputOpen(true);
  };

  const formatMessage = (content: string) => {
    return content.split("\n").map((line, index) => {
      if (line.trim() === "") {
        return <Box key={index} h={2} />;
      }

      if (
        line.endsWith(":") ||
        (line.length > 0 && line === line.toUpperCase() && line.length < 50)
      ) {
        return (
          <Text
            key={index}
            fontWeight="600"
            color="teal.700"
            mb={1}
            fontSize="sm"
          >
            {line}
          </Text>
        );
      }

      if (/^\d+\./.test(line.trim())) {
        return (
          <Text key={index} pl={2} mb={1} fontSize="sm">
            {line}
          </Text>
        );
      }

      if (line.trim().startsWith("–") || line.trim().startsWith("-")) {
        return (
          <Text key={index} pl={4} mb={1} fontSize="sm" position="relative">
            <Box
              as="span"
              position="absolute"
              left={0}
              color="teal.700"
              fontWeight="bold"
            >
              •
            </Box>
            {line.replace(/^[–-]\s*/, "")}
          </Text>
        );
      }

      return (
        <Text key={index} mb={1} fontSize="sm">
          {line}
        </Text>
      );
    });
  };

  return (
    <Box
      width="15%"
      bg="gray.50"
      borderRightWidth={1}
      borderColor="gray.200"
      overflowY="auto"
      display="flex"
      flexDirection="column"
      h="100%"
    >

      <Box
        bg="white"
        p={4}
        borderBottomWidth={1}
        borderColor="gray.200"
        position="sticky"
        top={0}
        zIndex={10}
      >
        <Heading size="sm" color="gray.700">
          Clinical Decision Support
        </Heading>
      </Box>


      <VStack flex={1} p={1} spacing={2} align="stretch" overflowY="auto">

        <Box>
          <Text fontSize="sm" fontWeight="600" color="gray.700" mb={3}>
            Quick Actions
          </Text>
          <VStack spacing={2} align="stretch">
            {quickActions.map((action) => (
              <Button
                key={action.id}
                size="sm"
                colorScheme="teal"
                variant="solid"
                onClick={() => handleQuickAction(action)}
                isLoading={isLoading}
                textAlign="left"
                justifyContent="flex-start"
                whiteSpace="normal"
                height="auto"
                py={2}
                px={3}
                fontSize="xs"
              >
                {action.title}
              </Button>
            ))}
          </VStack>
        </Box>




        <VStack
          flex={1}
          spacing={3}
          align="stretch"
          overflowY="auto"
          bg="white"
          borderRadius="md"
          p={3}
          borderWidth={1}
          borderColor="gray.200"
        >
          {messages.length === 0 && (
            <Text fontSize="xs" color="gray.500" textAlign="center" py={4}>
              Ask a clinical question or use quick actions above
            </Text>
          )}

          {messages.map((message) => (
            <Box
              key={message.id}
              alignSelf={message.type === "user" ? "flex-end" : "flex-start"}
              maxW="85%"
            >
              <Box
                bg={message.type === "user" ? "teal.600" : "gray.100"}
                color={message.type === "user" ? "white" : "gray.800"}
                px={3}
                py={2}
                borderRadius="lg"
                borderBottomRightRadius={message.type === "user" ? "sm" : "lg"}
                borderBottomLeftRadius={
                  message.type === "assistant" ? "sm" : "lg"
                }
                fontSize="xs"
              >
                {message.type === "assistant"
                  ? formatMessage(
                    typingMessageId === message.id
                      ? displayedContent
                      : message.content
                  )
                  : message.content}
                {typingMessageId === message.id && (
                  <Box
                    as="span"
                    display="inline-block"
                    w="2px"
                    h="12px"
                    bg="teal.600"
                    ml={1}
                    animation="blink 1s infinite"
                    sx={{
                      "@keyframes blink": {
                        "0%, 100%": { opacity: 1 },
                        "50%": { opacity: 0 },
                      },
                    }}
                  />
                )}
              </Box>
              <Text
                fontSize="2xs"
                color="gray.500"
                mt={1}
                textAlign={message.type === "user" ? "right" : "left"}
              >
                {message.timestamp.toLocaleTimeString()}
              </Text>
            </Box>
          ))}
          <div ref={chatEndRef} />

          {isLoading && (
            <Box alignSelf="flex-start" maxW="85%">
              <Flex
                bg="gray.100"
                px={3}
                py={2}
                borderRadius="lg"
                borderBottomLeftRadius="sm"
                gap={1}
              >
                <Box
                  w={2}
                  h={2}
                  borderRadius="full"
                  bg="teal.600"
                  animation="typing 1.4s infinite ease-in-out"
                  sx={{
                    "@keyframes typing": {
                      "0%, 80%, 100%": {
                        transform: "scale(0.8)",
                        opacity: 0.5,
                      },
                      "40%": { transform: "scale(1)", opacity: 1 },
                    },
                  }}
                />
                <Box
                  w={2}
                  h={2}
                  borderRadius="full"
                  bg="teal.600"
                  animation="typing 1.4s infinite ease-in-out 0.16s"
                />
                <Box
                  w={2}
                  h={2}
                  borderRadius="full"
                  bg="teal.600"
                  animation="typing 1.4s infinite ease-in-out 0.32s"
                />
              </Flex>
            </Box>
          )}
        </VStack>


        <HStack spacing={2}>
          <Input
            ref={inputRef}
            size="sm"
            placeholder="Type a message..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            isDisabled={isLoading}
            bg="white"
            fontSize="xs"
          />

          <IconButton
            aria-label="Send message"
            icon={<FiSend />}
            size="sm"
            colorScheme="teal"
            onClick={handleSendMessage}
            isDisabled={isLoading || !inputMessage.trim()}
          />
        </HStack>
      </VStack>
    </Box>
  );
};

export default ClinicalDecisionSupport;
