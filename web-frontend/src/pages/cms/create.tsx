import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Container,
  Box,
  useToast
} from '@chakra-ui/react';
import { fetcher } from '@/services/fetcher';
import { CmsPageFormData, cmsPageSchema } from '@/utils/schemas/cmsSchema';
import CmsForm from './_components/CmsForm';

const CmsCreatePage = () => {
  const router = useRouter();
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'You may have unsaved changes. Are you sure you want to leave?';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const handleSubmit = async (data: CmsPageFormData) => {
    try {
      setIsSubmitting(true);

      await fetcher(
        { path: '/cms/save' },
        { json: data }
      );

      router.push('/cms');
      toast({
        title: 'Success',
        description: 'CMS page created successfully',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.message || 'Failed to create page',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => router.push('/cms');

  return (
    <Container maxW="container.4xl" px={4} py={4}>
      <CmsForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        mode="create"
        onCancel={handleCancel}
      />
    </Container>
  );
};

export default CmsCreatePage;