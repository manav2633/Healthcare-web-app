import React, { useState, useEffect } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  VStack,
  Spinner,
  Image,
  Alert,
  AlertIcon,
  Text,
  Box,
  Code,
  useClipboard,
} from '@chakra-ui/react';
import QRCode from 'qrcode';
import { fetcher } from '@/services/fetcher';
import { Copy, Check } from 'lucide-react';
import { encryptTenantId } from '@/utils/custom_encryption';

interface TenantQrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenantId: number;
}

export const TenantQrCodeModal: React.FC<TenantQrCodeModalProps> = ({
  isOpen,
  onClose,
  tenantId,
}) => {
  const [appointmentLink, setAppointmentLink] = useState<string>('');
  const [qrBase64, setQrBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const { hasCopied, onCopy } = useClipboard(appointmentLink);

  const generateAppointmentLink = (tenantId: number): string => {
    const encryptedTenantId = encryptTenantId(tenantId);
    return `${window.location.origin}/public-appointment?tenant_id=${encryptedTenantId}`;
  };

  useEffect(() => {
    const fetchQr = async () => {
      if (!tenantId || !isOpen) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = await fetcher(
          { path: '/tenant-qr/get' },
          { json: { tenantId } }
        );
        if (result?.success && result.data) {
          setAppointmentLink(result.data.value || '');
          setQrBase64(result.data.qrCode || null);
        }
      } catch (err) {
        setError('Failed to load QR code');
      } finally {
        setLoading(false);
      }
    };
    if (isOpen && tenantId) fetchQr();
  }, [isOpen, tenantId]);

  const generateAndSaveQr = async () => {
    if (!tenantId) return;
    setGenerating(true);
    setError(null);
    try {
      const link = generateAppointmentLink(tenantId);
      const base64Url = await QRCode.toDataURL(link, {
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'H',
      });

      const saveResult = await fetcher(
        { path: '/tenant-qr/save' },
        {
          json: {
            tenantId,
            qrType: 'APPOINTMENT_BOOKING',
            value: link,
            qrCode: base64Url,
          },
        }
      );

      if (saveResult?.success) {
        setAppointmentLink(link);
        setQrBase64(base64Url);
      } else {
        setError(saveResult?.error || 'Failed to save');
      }
    } catch (err: any) {
      setError(err?.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const downloadQr = () => {
    if (!qrBase64) return;
    const a = document.createElement('a');
    a.href = qrBase64;
    a.download = `qr-tenant-${tenantId}.png`;
    a.click();
  };

  const regenerateQr = () => {
    setQrBase64(null);
    setAppointmentLink('');
    generateAndSaveQr();
  };

  const hasQr = !!qrBase64 && !!appointmentLink;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" isCentered>
      <ModalOverlay />
      <ModalContent py={2}>
        <ModalHeader fontSize="md" py={2}>
          Appointment QR Code
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody py={2}>
          {loading ? (
            <VStack py={4}>
              <Spinner size="lg" />
            </VStack>
          ) : (
            <>
              {error && (
                <Alert status="error" fontSize="sm" py={1} my={1}>
                  <AlertIcon />
                  {error}
                </Alert>
              )}

              {hasQr ? (
                <VStack spacing={2}>
                  <Box textAlign="center">
                    <Image
                      src={qrBase64!}
                      alt="QR"
                      maxW="220px"
                      mx="auto"
                      border="1px solid"
                      borderColor="gray.300"
                      borderRadius="sm"
                    />
                  </Box>

                  <Box w="full">
                    <Text fontSize="xs" fontWeight="medium" mb={1}>
                      Link:
                    </Text>
                    <Box position="relative" bg="gray.50" borderRadius="sm" borderWidth={1} p={1}>
                      <Code fontSize="xs" wordBreak="break-all" bg="transparent" pr="50px">
                        {appointmentLink}
                      </Code>
                      <Button
                        size="xs"
                        position="absolute"
                        top={1}
                        right={1}
                        onClick={onCopy}
                        leftIcon={hasCopied ? <Check size={14} /> : <Copy size={14} />}
                      >
                        {hasCopied ? 'Copied' : 'Copy'}
                      </Button>
                    </Box>
                  </Box>

                  <VStack spacing={1} w="full">
                    <Button size="sm" colorScheme="teal" onClick={downloadQr} w="full">
                      Download
                    </Button>
                    {/* <Button size="sm" variant="outline" onClick={regenerateQr} isLoading={generating} w="full">
                      Regenerate
                    </Button> */}
                  </VStack>
                </VStack>
              ) : (
                <VStack spacing={3} py={4}>
                  <Text fontSize="sm" color="gray.600">
                    No QR code yet.
                  </Text>
                  <Button
                    size="sm"
                    colorScheme="blue"
                    onClick={generateAndSaveQr}
                    isLoading={generating}
                    loadingText="Generating"
                  >
                    Generate QR
                  </Button>
                </VStack>
              )}
            </>
          )}
        </ModalBody>

        <ModalFooter py={2}>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};