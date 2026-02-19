import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Container,
  Box,
  useToast,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription
} from '@chakra-ui/react';
import CmsForm from './_components/CmsForm';
import { fetcher } from '@/services/fetcher';
import { CmsPageFormData } from '@/utils/schemas/cmsSchema';

const CmsUpdatePage = () => {
  const router = useRouter();
  const { id } = router.query;
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [pageData, setPageData] = useState<CmsPageFormData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Prevent accidental refresh on F5
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'You may have unsaved changes. Are you sure you want to leave?';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // Load page data
  useEffect(() => {
    if (!id || Array.isArray(id)) return;

    const loadPageData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetcher(
          { path: '/cms/view' },
          { json: { id: parseInt(id) } }
        );

        // FIX: API returns data directly, not wrapped in data property
        const data = response; // Remove .data

        setPageData({
          id: data.id,
          name: data.name || '',
          code: data.code || '',
          description: data.description || '',
          content: data.content || '',
          isActive: data.isActive !== undefined ? data.isActive : true,
          platformType: data.platformType?.toString() || '1',
        });
      } catch (error: any) {
        setError(error?.message || 'Failed to load page data');
        toast({
          title: 'Error',
          description: 'Failed to load page data',
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadPageData();
  }, [id, toast]);

  const handleSubmit = async (data: CmsPageFormData) => {
    try {
      setIsSubmitting(true);

      await fetcher(
        { path: '/cms/update' },
        { json: data }
      );
      router.push('/cms');
      toast({
        title: 'Success',
        description: 'CMS page updated successfully',
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.message || 'Failed to update page',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    router.push('/cms');
  };

  if (!id) {
    return (
      <Container maxW="container.4xl" px={4} py={4}>
        <Alert status="error">
          <AlertIcon />
          <AlertTitle>No Page ID Provided</AlertTitle>
          <AlertDescription>
            Please go back to the list and select a page to edit.
          </AlertDescription>
        </Alert>
      </Container>
    );
  }

  // if (isLoading) {
  //   return (
  //     <Container maxW="container.4xl" px={4} py={4}>
  //       <Box textAlign="center" py={10}>
  //         <Spinner size="sm" color="blue.500" />
  //         <Text mt={2} fontSize="sm">Loading page data...</Text>
  //       </Box>
  //     </Container>
  //   );
  // }

  if (error) {
    return (
      <Container maxW="container.4xl" px={4} py={4}>
        <Alert status="error" mb={4}>
          <AlertIcon />
          <AlertTitle>Error Loading Page</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxW="container.4xl" px={4} py={4}>
      {pageData && (
        <CmsForm
          initialData={pageData}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          mode="edit"
          onCancel={handleCancel}
        />
      )}
    </Container>
  );
};

export default CmsUpdatePage;