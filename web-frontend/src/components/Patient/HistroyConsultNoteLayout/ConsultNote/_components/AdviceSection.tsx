import React from "react";
import {
  Box,
  Card,
  CardBody,
  Flex,
  Text,
  Button,
  Textarea,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Wrap,
  WrapItem,
  Tag,
  TagCloseButton,
} from "@chakra-ui/react";

interface Template {
  id: number;
  name: string;
}

interface Advice {
  adviceText: string;
  templateId?: number;
}

interface AdviceSectionProps {
  advice: Advice[];
  templates: Template[];
  newAdvice: string;
  onNewAdviceChange: (value: string) => void;
  onTemplateSelect: (templateId: number) => void;
  onTemplateDeselect: (templateId: number) => void;
  isTemplateApplied: (templateId: number) => boolean;
  onAddAdvice: () => void;
  onRemoveAdvice: (index: number) => void;
  isWideLayout?: boolean;
}

export const AdviceSection: React.FC<AdviceSectionProps> = ({
  advice,
  templates,
  newAdvice,
  onNewAdviceChange,
  onTemplateSelect,
  onTemplateDeselect,
  isTemplateApplied,
  onAddAdvice,
  onRemoveAdvice,
  isWideLayout = false,
}) => {
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onAddAdvice();
    }
  };

  return (
    <Box padding={isWideLayout ? 0 : '12px'} borderWidth={isWideLayout ? 0 : 1} borderRadius="md" bg={isWideLayout ? "transparent" : "gray.50"}>
      {isWideLayout ? (
        <Card boxShadow="sm">
          <CardBody>
            <Flex justify="space-between" align="center" mb={3}>
              <Text fontWeight="bold" color="gray.700" fontSize="sm">
                Advice
              </Text>
              <Menu>
                <MenuButton as={Button} size="xs" colorScheme="purple" variant="outline">
                  Add Template
                </MenuButton>
                <MenuList maxH="200px" overflowY="auto">
                  {templates.map((template) => {
                    const isApplied = isTemplateApplied(template.id);
                    return (
                      <MenuItem
                        key={template.id}
                        onClick={() => {
                          if (isApplied) {
                            onTemplateDeselect(template.id);
                          } else {
                            onTemplateSelect(template.id);
                          }
                        }}
                        icon={
                          isApplied ? (
                            <Box
                              as="span"
                              display="inline-flex"
                              alignItems="center"
                              justifyContent="center"
                              w="14px"
                              h="14px"
                              borderRadius="sm"
                              bg="purple.500"
                              color="white"
                            >
                              <svg
                                width="10"
                                height="10"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                              >
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </Box>
                          ) : undefined
                        }
                        bg={isApplied ? "purple.50" : undefined}
                        fontWeight={isApplied ? "bold" : "normal"}
                      >
                        {template.name}
                      </MenuItem>
                    );
                  })}
                </MenuList>
              </Menu>
            </Flex>

            <Box overflowY="auto" maxH="150px" mb={3}>
              <Wrap spacing={2}>
                {advice.map((item, index) => (
                  <WrapItem key={index}>
                    <Tag size="sm" colorScheme="purple" variant="subtle">
                      {item.adviceText}
                      <TagCloseButton onClick={() => onRemoveAdvice(index)} />
                    </Tag>
                  </WrapItem>
                ))}
              </Wrap>
            </Box>

            <Box>
              <Textarea
                size="sm"
                placeholder="Type advice and press Enter to add..."
                value={newAdvice}
                onChange={(e) => onNewAdviceChange(e.target.value)}
                onKeyPress={handleKeyPress}
                rows={2}
              />
            </Box>
          </CardBody>
        </Card>
      ) : (
        <>
          <Flex justify="space-between" align="center">
            <Text fontWeight="bold" fontSize="sm" color="purple.600">
              Advice
            </Text>
            <Menu>
              <MenuButton as={Button} size="xs" colorScheme="purple" variant="outline">
                Add Template
              </MenuButton>
              <MenuList maxH="200px" overflowY="auto">
                {templates.map((template) => {
                  const isApplied = isTemplateApplied(template.id);
                  return (
                    <MenuItem
                      key={template.id}
                      onClick={() => {
                        if (isApplied) {
                          onTemplateDeselect(template.id);
                        } else {
                          onTemplateSelect(template.id);
                        }
                      }}
                      icon={
                        isApplied ? (
                          <Box
                            as="span"
                            display="inline-flex"
                            alignItems="center"
                            justifyContent="center"
                            w="14px"
                            h="14px"
                            borderRadius="sm"
                            bg="purple.500"
                            color="white"
                          >
                            <svg
                              width="10"
                              height="10"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </Box>
                        ) : undefined
                      }
                      bg={isApplied ? "purple.50" : undefined}
                      fontWeight={isApplied ? "bold" : "normal"}
                    >
                      {template.name}
                    </MenuItem>
                  );
                })}
              </MenuList>
            </Menu>
          </Flex>

          <Box overflowY="auto" mb={3}>
            <Wrap spacing={2}>
              {advice.map((item, index) => (
                <WrapItem key={index}>
                  <Tag size="sm" colorScheme="purple" variant="subtle">
                    {item.adviceText}
                    <TagCloseButton onClick={() => onRemoveAdvice(index)} />
                  </Tag>
                </WrapItem>
              ))}
            </Wrap>
          </Box>

          <Box>
            <Textarea
              size="sm"
              placeholder="Type advice and press Enter to add..."
              value={newAdvice}
              onChange={(e) => onNewAdviceChange(e.target.value)}
              onKeyPress={handleKeyPress}
              rows={2}
            />
          </Box>
        </>
      )}
    </Box>
  );
};