import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  Radio,
  RadioGroup,
  Stack,
  Text,
  useToast,
  VStack,
  Alert,
  AlertIcon,
  Badge,
  HStack,
  Divider,
} from "@chakra-ui/react";
import { useState } from "react";
import { abhaService } from "@/services/abha";

interface AbhaFormProps {
  onSuccess: (data: { abhaNumber: string; abhaAddress: string }) => void;
  mobile?: string; // Pre-fill mobile from patient form
}

/**
 * ABHA Form Component
 * 
 * Two modes:
 * 1. CREATE: Enter Aadhaar -> Verify Aadhaar OTP -> Enter Mobile -> Verify Mobile OTP -> Get ABHA
 * 2. LINK: Enter existing ABHA address -> Verify OTP -> Link ABHA
 * 
 * Steps for CREATE:
 * 1. Enter Aadhaar Number
 * 2. Enter Aadhaar OTP + Mobile
 * 3. Enter Mobile OTP (auto-sent after Aadhaar OTP verified)
 * 4. ABHA Created - Success
 */
export const AbhaForm = ({ onSuccess, mobile: initialMobile = "" }: AbhaFormProps) => {
  const toast = useToast();
  const [mode, setMode] = useState<"create" | "link">("create");
  const [step, setStep] = useState(1);

  // Create mode fields
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [mobile, setMobile] = useState(initialMobile);

  // Link mode fields
  const [abhaAddress, setAbhaAddress] = useState("");

  // Common fields
  const [otp, setOtp] = useState("");
  const [mobileOtp, setMobileOtp] = useState(""); // For mobile OTP step
  const [txnId, setTxnId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Result after verification
  const [abhaResult, setAbhaResult] = useState<{
    abhaNumber: string;
    abhaAddress: string;
    name?: string;
    isNew?: boolean;
  } | null>(null);

  const resetForm = () => {
    setStep(1);
    setOtp("");
    setMobileOtp("");
    setTxnId("");
    setError("");
    setAbhaResult(null);
  };

  const handleModeChange = (newMode: "create" | "link") => {
    setMode(newMode);
    resetForm();
  };

  // ======================= CREATE NEW ABHA =======================

  const handleGenerateAadhaarOtp = async () => {
    if (!aadhaarNumber || aadhaarNumber.length !== 12) {
      setError("Please enter a valid 12-digit Aadhaar number");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await abhaService.generateAadhaarOtp(aadhaarNumber);

      if (response.success && response.txnId) {
        setTxnId(response.txnId);
        setStep(2);
        toast({
          title: "OTP Sent",
          description: response.message || "OTP sent to Aadhaar-linked mobile",
          status: "success",
        });
      } else {
        setError(response.error || "Failed to send OTP");
      }
    } catch (err: any) {
      setError(err.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify Aadhaar OTP and move to Mobile OTP step
  const handleVerifyAadhaarOtp = async () => {
    if (!otp || otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP");
      return;
    }

    if (!mobile || mobile.length !== 10) {
      setError("Please enter a valid 10-digit mobile number");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await abhaService.verifyAadhaarOtp(txnId, otp, mobile);

      if (response.success) {
        // Check if we have ABHA already (single-step success) or need mobile OTP
        if (response.abhaNumber) {
          // ABHA created directly (e.g., Aadhaar had same mobile)
          setAbhaResult({
            abhaNumber: response.abhaNumber,
            abhaAddress: response.abhaAddress || "",
            name: response.name,
            isNew: response.isNew,
          });
          setStep(4); // Go to success
          toast({
            title: response.isNew ? "ABHA Created!" : "ABHA Found!",
            description: response.message,
            status: "success",
          });
        } else if (response.txnId) {
          // Need mobile OTP verification (most common case)
          setTxnId(response.txnId);
          setStep(3); // Go to mobile OTP step
          toast({
            title: "Aadhaar Verified",
            description: "Mobile OTP sent. Please enter the OTP (use 123456 for sandbox).",
            status: "info",
          });
        }
      } else {
        setError(response.error || "Failed to verify OTP");
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify OTP");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Verify Mobile OTP and complete ABHA creation
  const handleVerifyMobileOtp = async () => {
    if (!mobileOtp || mobileOtp.length !== 6) {
      setError("Please enter a valid 6-digit Mobile OTP");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await abhaService.verifyMobileOtp(txnId, mobileOtp);

      if (response.success && response.abhaNumber) {
        setAbhaResult({
          abhaNumber: response.abhaNumber,
          abhaAddress: response.abhaAddress || "",
          name: response.name,
          isNew: true,
        });
        setStep(4); // Success step
        toast({
          title: "ABHA Created!",
          description: "Your ABHA has been created successfully.",
          status: "success",
        });
      } else {
        setError(response.error || "Failed to verify Mobile OTP");
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify Mobile OTP");
    } finally {
      setLoading(false);
    }
  };

  // ======================= LINK EXISTING ABHA =======================

  const handleSearchAbha = async () => {
    if (!abhaAddress) {
      setError("Please enter your ABHA address");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await abhaService.searchAbha(abhaAddress);

      if (response.success && response.txnId) {
        setTxnId(response.txnId);
        setStep(2);
        toast({
          title: "OTP Sent",
          description: response.message || "OTP sent to ABHA-linked mobile",
          status: "success",
        });
      } else {
        setError(response.error || "ABHA address not found");
      }
    } catch (err: any) {
      setError(err.message || "Failed to find ABHA");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAbhaLink = async () => {
    if (!otp || otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await abhaService.verifyAbhaLink(txnId, otp);

      if (response.success && response.abhaNumber) {
        setAbhaResult({
          abhaNumber: response.abhaNumber,
          abhaAddress: response.abhaAddress || abhaAddress,
          name: response.name,
        });
        setStep(4); // Success step
        toast({
          title: "ABHA Verified!",
          description: response.message,
          status: "success",
        });
      } else {
        setError(response.error || "Failed to verify OTP");
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify OTP");
    } finally {
      setLoading(false);
    }
  };

  // ======================= CONFIRM LINK =======================

  const handleConfirmLink = () => {
    if (abhaResult) {
      onSuccess({
        abhaNumber: abhaResult.abhaNumber,
        abhaAddress: abhaResult.abhaAddress,
      });
    }
  };

  return (
    <Box p={4}>
      <VStack spacing={4} align="start" w="full">
        {/* Mode Selection */}
        <RadioGroup value={mode} onChange={handleModeChange}>
          <Stack direction="row" spacing={6}>
            <Radio value="create" colorScheme="green">
              <Text fontWeight="medium">Create New ABHA (via Aadhaar)</Text>
            </Radio>
            <Radio value="link" colorScheme="blue">
              <Text fontWeight="medium">Link Existing ABHA</Text>
            </Radio>
          </Stack>
        </RadioGroup>

        <Divider />

        {/* Error Alert */}
        {error && (
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            {error}
          </Alert>
        )}

        {/* CREATE MODE */}
        {mode === "create" && (
          <>
            {step === 1 && (
              <VStack spacing={4} w="full" maxW="500px">

                <FormControl>
                  <FormLabel>Aadhaar Number</FormLabel>
                  <Input
                    value={aadhaarNumber}
                    onChange={(e) => setAadhaarNumber(e.target.value.replace(/\D/g, "").slice(0, 12))}
                    placeholder="Enter 12-digit Aadhaar number"
                    maxLength={12}
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    OTP will be sent to Aadhaar-linked mobile number
                  </Text>
                </FormControl>
                <Button
                  colorScheme="green"
                  onClick={handleGenerateAadhaarOtp}
                  isLoading={loading}
                  w="full"
                  isDisabled={aadhaarNumber.length !== 12}
                >
                  Send OTP
                </Button>
              </VStack>
            )}

            {step === 2 && (
              <VStack spacing={4} w="full" maxW="500px">
                <FormControl>
                  <FormLabel>OTP</FormLabel>
                  <Input
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Mobile Number (for ABHA)</FormLabel>
                  <Input
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="Enter 10-digit mobile number"
                    maxLength={10}
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    This mobile will be linked to your ABHA
                  </Text>
                </FormControl>
                <HStack w="full">
                  <Button variant="outline" onClick={resetForm} flex={1}>
                    Back
                  </Button>
                  <Button
                    colorScheme="green"
                    onClick={handleVerifyAadhaarOtp}
                    isLoading={loading}
                    flex={2}
                    isDisabled={otp.length !== 6 || mobile.length !== 10}
                  >
                    Verify Aadhaar OTP
                  </Button>
                </HStack>
              </VStack>
            )}

            {/* Step 3: Mobile OTP verification */}
            {step === 3 && (
              <VStack spacing={4} w="full" maxW="500px">
                <Alert status="info" borderRadius="md" fontSize="sm">
                  <AlertIcon />
                  <Box>
                    <Text fontWeight="bold">Mobile OTP Sent</Text>
                    <Text>Enter the OTP sent to {mobile}. (Use 123456 for sandbox)</Text>
                  </Box>
                </Alert>
                <FormControl>
                  <FormLabel>Mobile OTP</FormLabel>
                  <Input
                    value={mobileOtp}
                    onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit Mobile OTP"
                    maxLength={6}
                  />
                </FormControl>
                <HStack w="full">
                  <Button variant="outline" onClick={() => setStep(2)} flex={1}>
                    Back
                  </Button>
                  <Button
                    colorScheme="green"
                    onClick={handleVerifyMobileOtp}
                    isLoading={loading}
                    flex={2}
                    isDisabled={mobileOtp.length !== 6}
                  >
                    Verify & Create ABHA
                  </Button>
                </HStack>
              </VStack>
            )}
          </>
        )}

        {/* LINK MODE */}
        {mode === "link" && (
          <>
            {step === 1 && (
              <VStack spacing={4} w="full" maxW="500px">
                <FormControl>
                  <FormLabel>ABHA Address</FormLabel>
                  <Input
                    value={abhaAddress}
                    onChange={(e) => setAbhaAddress(e.target.value)}
                    placeholder="Enter ABHA address (e.g., yourname@abdm)"
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    OTP will be sent to ABHA-linked mobile number
                  </Text>
                </FormControl>
                <Button
                  colorScheme="blue"
                  onClick={handleSearchAbha}
                  isLoading={loading}
                  w="full"
                  isDisabled={!abhaAddress}
                >
                  Search & Send OTP
                </Button>
              </VStack>
            )}

            {step === 2 && (
              <VStack spacing={4} w="full" maxW="500px">
                <FormControl>
                  <FormLabel>OTP</FormLabel>
                  <Input
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                  />
                </FormControl>
                <HStack w="full">
                  <Button variant="outline" onClick={resetForm} flex={1}>
                    Back
                  </Button>
                  <Button
                    colorScheme="blue"
                    onClick={handleVerifyAbhaLink}
                    isLoading={loading}
                    flex={2}
                    isDisabled={otp.length !== 6}
                  >
                    Verify OTP
                  </Button>
                </HStack>
              </VStack>
            )}
          </>
        )}

        {/* SUCCESS - ABHA RESULT (step 4) */}
        {step === 4 && abhaResult && (
          <Box w="full" maxW="500px" p={4} borderWidth="1px" borderRadius="lg" bg="green.50">
            <VStack spacing={3} align="start">
              <HStack>
                <Badge colorScheme={abhaResult.isNew ? "green" : "blue"} fontSize="md" px={2} py={1}>
                  {abhaResult.isNew ? "NEW ABHA CREATED" : "ABHA VERIFIED"}
                </Badge>
              </HStack>

              {abhaResult.name && (
                <Text>
                  <strong>Name:</strong> {abhaResult.name}
                </Text>
              )}

              <Text>
                <strong>ABHA Number:</strong> {abhaResult.abhaNumber}
              </Text>

              <Text>
                <strong>ABHA Address:</strong> {abhaResult.abhaAddress}
              </Text>

              <Button
                colorScheme="green"
                onClick={handleConfirmLink}
                w="full"
                mt={2}
              >
                Link to Patient
              </Button>
            </VStack>
          </Box>
        )}
      </VStack>
    </Box>
  );
};
