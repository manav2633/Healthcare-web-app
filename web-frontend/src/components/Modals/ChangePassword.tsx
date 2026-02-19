import React, { useState } from "react";
import {
  ChakraProvider,
  extendTheme,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  FormErrorMessage,
  Input,
  InputGroup,
  InputRightElement,
  IconButton,
  Box,
  VStack,
  HStack,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Lock } from "lucide-react";

const theme = extendTheme({
  colors: {
    brand: {
      50: "#E6FFFA",
      100: "#B2F5EA",
      200: "#81E6D9",
      300: "#4FD1C5",
      400: "#38B2AC",
      500: "#319795",
      600: "#2C7A7B",
      700: "#285E61",
      800: "#234E52",
      900: "#1D4044",
    },
  },
});

const changePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number")
      .regex(
        /[^A-Za-z0-9]/,
        "Password must contain at least one special character"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onChangePassword: (data: ChangePasswordFormData) => void;
}

export default function ChangePasswordModal({
  isOpen,
  onClose,
  email,
  onChangePassword,
}: ChangePasswordModalProps) {
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  });

  const newPassword = watch("newPassword");

  const onSubmit = (data: ChangePasswordFormData) => {
    onChangePassword(data);
    reset();
    onClose();
  };

  const handleCancel = () => {
    reset();
    onClose();
  };

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, label: "", color: "gray" };

    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    if (strength <= 2) return { strength, label: "Weak", color: "red" };
    if (strength <= 3) return { strength, label: "Fair", color: "orange" };
    if (strength <= 4) return { strength, label: "Good", color: "yellow" };
    return { strength, label: "Strong", color: "green" };
  };

  const passwordStrength = getPasswordStrength(newPassword);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader
          fontSize="xl"
          fontWeight="700"
          color="teal.700"
          borderBottom="1px"
          borderColor="gray.200"
        >
          <HStack spacing={2}>
            <Lock size={24} />
            <Text>Change Password</Text>
          </HStack>
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody py={6}>
          <Box as="form" onSubmit={handleSubmit(onSubmit)}>
            <VStack spacing={5} align="stretch">
             
              <FormControl>
                <FormLabel fontSize="sm" fontWeight="500">
                  Email Address
                </FormLabel>
                <Input
                  value={email}
                  isDisabled
                  bg="gray.100"
                  cursor="not-allowed"
                />
              </FormControl>

             
              <FormControl isInvalid={!!errors.newPassword}>
                <FormLabel fontSize="sm" fontWeight="500">
                  New Password *
                </FormLabel>
                <InputGroup>
                  <Input
                    {...register("newPassword")}
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Enter new password"
                    size="lg"
                  />
                  <InputRightElement height="100%">
                    <IconButton
                      aria-label={
                        showNewPassword ? "Hide password" : "Show password"
                      }
                      icon={
                        showNewPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )
                      }
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      variant="ghost"
                      size="sm"
                    />
                  </InputRightElement>
                </InputGroup>
                <FormErrorMessage>
                  {errors.newPassword?.message}
                </FormErrorMessage>

               
                {newPassword && (
                  <Box mt={2}>
                    <HStack spacing={1} mb={1}>
                      {[1, 2, 3, 4, 5].map((level) => (
                        <Box
                          key={level}
                          h="6px"
                          flex="1"
                          bg={
                            level <= passwordStrength.strength
                              ? `${passwordStrength.color}.400`
                              : "gray.200"
                          }
                          borderRadius="full"
                          transition="all 0.3s"
                        />
                      ))}
                    </HStack>
                    <Text
                      fontSize="xs"
                      color={`${passwordStrength.color}.600`}
                      fontWeight="500"
                    >
                      Password Strength: {passwordStrength.label}
                    </Text>
                  </Box>
                )}
              </FormControl>

             
              <FormControl isInvalid={!!errors.confirmPassword}>
                <FormLabel fontSize="sm" fontWeight="500">
                  Confirm New Password *
                </FormLabel>
                <InputGroup>
                  <Input
                    {...register("confirmPassword")}
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Re-enter new password"
                    size="lg"
                  />
                  <InputRightElement height="100%">
                    <IconButton
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                      icon={
                        showConfirmPassword ? (
                          <EyeOff size={20} />
                        ) : (
                          <Eye size={20} />
                        )
                      }
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      variant="ghost"
                      size="sm"
                    />
                  </InputRightElement>
                </InputGroup>
                <FormErrorMessage>
                  {errors.confirmPassword?.message}
                </FormErrorMessage>
              </FormControl>

             
              <Box
                p={4}
                bg="blue.50"
                borderRadius="md"
                borderLeft="4px"
                borderColor="blue.400"
              >
                <Text fontSize="sm" fontWeight="600" color="blue.700" mb={2}>
                  Password Requirements:
                </Text>
                <VStack align="stretch" spacing={1}>
                  <Text fontSize="xs" color="blue.600">
                    • At least 8 characters long
                  </Text>
                  <Text fontSize="xs" color="blue.600">
                    • Contains uppercase and lowercase letters
                  </Text>
                  <Text fontSize="xs" color="blue.600">
                    • Contains at least one number
                  </Text>
                  <Text fontSize="xs" color="blue.600">
                    • Contains at least one special character (!@#$%^&*)
                  </Text>
                </VStack>
              </Box>

             
              <HStack justify="flex-end" spacing={3} pt={2}>
                <Button
                  variant="outline"
                  colorScheme="gray"
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  colorScheme="teal"
                  leftIcon={<Lock size={16} />}
                >
                  Change Password
                </Button>
              </HStack>
            </VStack>
          </Box>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
