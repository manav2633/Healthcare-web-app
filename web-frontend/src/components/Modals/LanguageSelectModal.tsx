import React, { useEffect, useMemo, useState } from "react";
import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalCloseButton,
    Button,
    Radio,
    RadioGroup,
    Stack,
    Text,
    Box,
} from "@chakra-ui/react";

export type LanguageOption = {
    value: string;  // e.g. "en", "hi", "gu"
    label: string;  // e.g. "English"
    description?: string; // optional helper text
};

type Props = {
    isOpen: boolean;
    onClose: () => void;

    title?: string;
    subtitle?: string;

    defaultValue?: string;

    confirmText?: string;
    cancelText?: string;

    // called ONLY when user confirms (or you can auto-confirm on selection - see below)
    onSelected: (languageValue: string) => void;

    // optional: disable closing by overlay click if you want strict selection
    closeOnOverlayClick?: boolean;
};
const languageOptions: LanguageOption[] = [
    { value: "en", label: "English" },
    { value: "hi", label: "Hindi (हिन्दी)" },
    { value: "gu", label: "Gujarati (ગુજરાતી)" },
];
export default function LanguageSelectModal({
    isOpen,
    onClose,
    title = "Select Language",
    subtitle = "Choose one language to continue.",
    defaultValue,
    confirmText = "Continue",
    cancelText = "Cancel",
    onSelected,
    closeOnOverlayClick = true,
}: Props) {
    const firstValue = useMemo(() => languageOptions?.[0]?.value ?? "", [languageOptions]);
    const initial = defaultValue ?? firstValue;

    const [selected, setSelected] = useState<string>(initial);

    useEffect(() => {
        // Reset when modal opens (useful if user reopens)
        if (isOpen) setSelected(initial);
    }, [isOpen, initial]);

    const handleConfirm = () => {
        if (!selected) return;
        onSelected(selected);
        onClose();
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            isCentered
            closeOnOverlayClick={closeOnOverlayClick}
        >
            <ModalOverlay />
            <ModalContent>
                <ModalHeader>{title}</ModalHeader>
                <ModalCloseButton />

                <ModalBody>
                    {subtitle ? (
                        <Text color="gray.600" mb={3}>
                            {subtitle}
                        </Text>
                    ) : null}

                    <RadioGroup value={selected} onChange={setSelected}>
                        <Stack spacing={3}>
                            {languageOptions.map((lang) => (
                                <Box
                                    key={lang.value}
                                    borderWidth="1px"
                                    borderRadius="md"
                                    p={3}
                                    _hover={{ borderColor: "teal.400" }}
                                >
                                    <Radio value={lang.value}>
                                        <Text fontWeight="semibold">{lang.label}</Text>
                                        {lang.description ? (
                                            <Text fontSize="sm" color="gray.500">
                                                {lang.description}
                                            </Text>
                                        ) : null}
                                    </Radio>
                                </Box>
                            ))}
                        </Stack>
                    </RadioGroup>
                </ModalBody>

                <ModalFooter gap={2}>
                    <Button variant="ghost" onClick={onClose}>
                        {cancelText}
                    </Button>
                    <Button colorScheme="teal" onClick={handleConfirm} isDisabled={!selected}>
                        {confirmText}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
}
