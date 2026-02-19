import { fetcher } from "@/services/fetcher";
import { getFingerprint } from "@/services/fingerprint";
import { ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import {
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Heading,
  IconButton,
  Input,
  InputGroup,
  InputRightElement,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Stack,
  Text,
  useColorModeValue,
  useDisclosure,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

const loginSchema = z.object({
  username: z.string(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const forgotSchema = z.object({
  username: z.string(),
});

type LoginForm = z.infer<typeof loginSchema>;
type ForgotForm = z.infer<typeof forgotSchema>;

const IndexPage = () => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerForgot,
    handleSubmit: handleForgot,
    formState: { errors: forgotErrors, isSubmitting: isForgotSubmitting },
  } = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
  });

  const onForgotSubmit = (data: ForgotForm) => {
    console.log("Forgot Password:", data);
    alert("Reset link sent to your email!");
    onClose();
  };

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    const json = {
      ...data,

      fp: getFingerprint(),
    };
    try {
      const result = await fetcher({ path: "/auth/sign-in" }, { json });

      if (result?.error) {
        setIsLoading(false);
        toast.error(result.error);
        return;
      }

      if (result.token) {
        window.sessionStorage.setItem("-__-", result.token);
        setTimeout(() => {
          router.push("/visits");
          setIsLoading(false);
          onClose?.();
        }, 1000);
        return;
      }
      setIsLoading(false);
    } catch (err) {
      setIsLoading(false);
      toast.error("An unexpected error occurred. Please try again.");
    }
  };

  return (
    <Box
      minH="100vh"
      bgGradient="linear(180deg, #1b6b52, #165843)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={4}
    >
      <Box
        bg={useColorModeValue("white", "gray.800")}
        p={8}
        rounded="2xl"
        shadow="2xl"
        maxW="sm"
        w="full"
      >
        <Stack spacing={6} align="center">
          <Image
            src="/assets/logo.png"
            alt="Logo"
            width={60}
            height={60}
            style={{ objectFit: "contain" }}
          />
          <Heading fontSize="2xl" color="#1b6b52">
            Welcome to UNIDOC
          </Heading>
          <Text color="gray.500" fontSize="sm">
            Sign in to your account
          </Text>
        </Stack>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Stack spacing={5} mt={8}>
            <FormControl isInvalid={!!errors.username}>
              <FormLabel>Username</FormLabel>
              <Input
                type="text"
                placeholder="Enter your username"
                {...register("username")}
              />
              <FormErrorMessage>{errors.username?.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.password}>
              <FormLabel>Password</FormLabel>
              <InputGroup>
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  {...register("password")}
                />
                <InputRightElement>
                  <IconButton
                    aria-label="Toggle password visibility"
                    icon={showPassword ? <ViewOffIcon /> : <ViewIcon />}
                    variant="ghost"
                    onClick={() => setShowPassword(!showPassword)}
                  />
                </InputRightElement>
              </InputGroup>
              <FormErrorMessage>{errors.password?.message}</FormErrorMessage>
            </FormControl>

            <Stack direction="row" justify="flex-end">
              <Link color="#1b6b52" fontSize="sm" onClick={onOpen}>
                Forgot Password?
              </Link>
            </Stack>

            <Button
              type="submit"
              bg="#1b6b52"
              color="white"
              _hover={{ bg: "#165843" }}
              isLoading={isSubmitting || isLoading}
            >
              Sign In
            </Button>
          </Stack>
        </form>
      </Box>

      <Modal isOpen={isOpen} onClose={onClose} isCentered>
        <ModalOverlay />
        <ModalContent rounded="2xl" p={2}>
          <ModalHeader color="#1b6b52" fontWeight="bold">
            Forgot Password
          </ModalHeader>
          <ModalCloseButton />

          <form onSubmit={handleForgot(onForgotSubmit)}>
            <ModalBody>
              <Text fontSize="sm" color="gray.600" mb={4}>
                Enter your email address and we’ll send you a reset link.
              </Text>

              <FormControl isInvalid={!!forgotErrors.username}>
                <FormLabel>Username</FormLabel>
                <Input
                  type="text"
                  placeholder="Enter your username"
                  {...registerForgot("username")}
                />
                <FormErrorMessage>
                  {forgotErrors.username?.message}
                </FormErrorMessage>
              </FormControl>
            </ModalBody>

            <ModalFooter>
              <Button
                type="submit"
                bg="#1b6b52"
                color="white"
                _hover={{ bg: "#165843" }}
                isLoading={isForgotSubmitting}
                mr={3}
              >
                Send Reset Link
              </Button>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default IndexPage;
