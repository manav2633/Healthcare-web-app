"use client";
import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Spinner,
  Text,
  useToast,
  Center,
  VStack,
  HStack,
  Icon,
  Container,
  Heading,
} from "@chakra-ui/react";
import { useRouter } from "next/router";
import { fetcher } from "@/services/fetcher";
import { DownloadIcon, ViewIcon } from "@chakra-ui/icons";

interface PdfData {
  pdfBase64: string;
  fileName: string;
}

export default function PublicPdf() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [pdfData, setPdfData] = useState<PdfData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadPdf = async () => {
      try {
        // Get encrypted data from URL
        const { data } = router.query;

        if (!data || typeof data !== "string") {
          setError("Invalid or missing link");
          setLoading(false);
          return;
        }

        // Single API call - decrypt and get PDF
        const response = await fetcher(
          { path: "/public-apis/decrypt-pdf-link" },
          {
            json: {
              encryptedData: data,
            },
          }
        );

        // FIXED: Check for pdfBase64 instead of success
        if (!response.pdfBase64) {
          throw new Error(response.message || "Failed to load PDF");
        }

        setPdfData({
          pdfBase64: response.pdfBase64,
          fileName: response.fileName || "consultation_note.pdf",
          patientName: response.patientName,
          doctorName: response.doctorName,
          appointmentDate: response.appointmentDate,
          mrn: response.mrn,
        });
        setLoading(false);
      } catch (err: any) {
        console.error("Error loading PDF:", err);
        setError(err.message || "Failed to load PDF");
        setLoading(false);
        toast({
          title: "Error",
          description: err.message || "Failed to load PDF",
          status: "error",
          duration: 5000,
          isClosable: true,
        });
      }
    };

    if (router.isReady) {
      loadPdf();
    }
  }, [router.isReady, router.query, toast]);

  const handleDownload = () => {
    if (!pdfData) return;

    try {
      // Convert base64 to blob
      const byteCharacters = atob(pdfData.pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = pdfData.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: "PDF downloaded successfully",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (err) {
      console.error("Download error:", err);
      toast({
        title: "Error",
        description: "Failed to download PDF",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handlePrint = () => {
    if (!pdfData) return;

    try {
      const byteCharacters = atob(pdfData.pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);

      const printWindow = window.open(url, "_blank");
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      } else {
        toast({
          title: "Error",
          description: "Please allow pop-ups to print",
          status: "warning",
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (err) {
      console.error("Print error:", err);
      toast({
        title: "Error",
        description: "Failed to print PDF",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  if (loading) {
    return (
      <Center h="100vh" bg="gray.50">
        <VStack spacing={4}>
          <Spinner size="xl" color="blue.500" thickness="4px" />
          <Text fontSize="lg" color="gray.600" fontWeight="medium">
            Loading your consultation note...
          </Text>
        </VStack>
      </Center>
    );
  }

  if (error || !pdfData) {
    return (
      <Center h="100vh" bg="gray.50">
        <VStack spacing={6} p={8}>
          <Box fontSize="5xl">⚠️</Box>
          <Heading size="lg" color="red.600">
            Error Loading PDF
          </Heading>
          <Text fontSize="md" color="gray.600" textAlign="center">
            {error || "Failed to load PDF. Please check your link and try again."}
          </Text>
          <Button
            colorScheme="blue"
            size="lg"
            onClick={() => router.push("/")}
            mt={2}
          >
            Go to Home
          </Button>
        </VStack>
      </Center>
    );
  }

  return (
    <Box minH="100vh" bg="gray.50">
      {/* Header with actions */}
      <Box
        bg="white"
        borderBottom="1px"
        borderColor="gray.200"
        py={4}
        position="sticky"
        top={0}
        zIndex={10}
        boxShadow="sm"
      >
        <Container maxW="container.xl">
          <HStack justify="space-between" flexWrap="wrap" gap={3}>
            <VStack align="start" spacing={0}>
              <Heading size="md" color="gray.800">
                Consultation Note
              </Heading>
              <Text fontSize="sm" color="gray.500">
                {pdfData.fileName}
              </Text>
            </VStack>
            <HStack spacing={3} flexWrap="wrap">
              <Button
                leftIcon={<Icon as={ViewIcon} />}
                colorScheme="gray"
                variant="outline"
                onClick={handlePrint}
                size="md"
              >
                Print
              </Button>
              <Button
                leftIcon={<DownloadIcon />}
                colorScheme="blue"
                onClick={handleDownload}
                size="md"
              >
                Download PDF
              </Button>
            </HStack>
          </HStack>
        </Container>
      </Box>

      {/* PDF Viewer */}
      <Container maxW="container.xl" py={6}>
        <Box
          bg="white"
          borderRadius="lg"
          overflow="hidden"
          boxShadow="lg"
          border="1px"
          borderColor="gray.200"
        >
          <iframe
            src={`data:application/pdf;base64,${pdfData.pdfBase64}`}
            style={{
              width: "100%",
              height: "calc(100vh - 180px)",
              border: "none",
            }}
            title="PDF Viewer"
          />
        </Box>

        {/* Mobile fallback - if iframe doesn't work */}
        <Box mt={4} display={{ base: "block", md: "none" }}>
          <VStack spacing={3}>
            <Text fontSize="sm" color="gray.600" textAlign="center">
              If the PDF doesn't display above, please download it
            </Text>
            <Button
              leftIcon={<DownloadIcon />}
              colorScheme="blue"
              onClick={handleDownload}
              size="lg"
              width="full"
            >
              Download PDF
            </Button>
          </VStack>
        </Box>

        {/* Info footer */}
        <Center mt={6}>
          <Text fontSize="xs" color="gray.500" textAlign="center">
            This is a secure consultation note. Keep this link private.
          </Text>
        </Center>
      </Container>
    </Box>
  );
}