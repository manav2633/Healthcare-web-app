import { useState, useEffect } from 'react';
import { 
  Box, 
  SimpleGrid, 
  GridItem,
  FormControl, 
  FormLabel, 
  FormErrorMessage,
  Input,
  Textarea,
  Select,
  Switch,
  Button,
  Heading,
  Text,
  Alert,
  AlertIcon,
  AlertDescription,
  Divider,
  HStack,
  VStack,
  Card,
  CardBody,
  Badge,
  Flex,
  IconButton,
  Tooltip
} from '@chakra-ui/react';
import { FiSave, FiRotateCcw, FiArrowLeft } from 'react-icons/fi';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import RichTextEditor from '@/components/RichTextEditor';
import { CmsPageFormData, cmsPageSchema } from '@/utils/schemas/cmsSchema';

interface CmsFormProps {
  initialData?: Partial<CmsPageFormData>;
  onSubmit: (data: CmsPageFormData) => Promise<void>;
  isSubmitting: boolean;
  isLoading?: boolean;
  mode: 'create' | 'edit';
  onCancel: () => void;
}

const CmsForm = ({ 
  initialData, 
  onSubmit, 
  isSubmitting, 
  isLoading = false,
  mode, 
  onCancel
}: CmsFormProps) => {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const methods = useForm<CmsPageFormData>({
    resolver: zodResolver(cmsPageSchema),
    defaultValues: {
      name: '',
      code: '',
      description: '',
      content: '',
      isActive: true,
      platformType: '3',
      ...initialData
    },
    mode: 'onChange',
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty },
  } = methods;

  useEffect(() => {
    setHasUnsavedChanges(isDirty);
  }, [isDirty]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleFormSubmit = async (data: CmsPageFormData) => {
    await onSubmit(data);
    setHasUnsavedChanges(false);
  };

  const handleContentChange = (content: string) => {
    setValue('content', content, { shouldDirty: true });
  };

  const handleReset = () => {
    if (hasUnsavedChanges) {
      const shouldReset = window.confirm('You have unsaved changes. Are you sure you want to reset?');
      if (shouldReset) reset();
    } else {
      reset();
    }
  };

  const handleCancel = () => {
    if (hasUnsavedChanges) {
      const shouldLeave = window.confirm('You have unsaved changes. Are you sure you want to leave?');
      if (shouldLeave) onCancel();
    } else {
      onCancel();
    }
  };

  if (isLoading) {
    return (
      <Box textAlign="center" py={4}>
        <Text>Loading...</Text>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Flex justify="space-between" align="center" mb={2}>
        <HStack spacing={2}>
          <Tooltip label="Back to list">
            <IconButton
              aria-label="Back"
              icon={<FiArrowLeft />}
              size="sm"
              variant="ghost"
              onClick={handleCancel}
            />
          </Tooltip>
          <Heading size="md">
            {mode === 'create' ? 'Create CMS Page' : 'Edit CMS Page'}
          </Heading>
          <Badge colorScheme={mode === 'create' ? 'green' : 'blue'} variant="subtle">
            {mode === 'create' ? 'New' : 'Editing'}
          </Badge>
        </HStack>
        
        {hasUnsavedChanges && (
          <Badge colorScheme="yellow" variant="subtle">
            Unsaved Changes
          </Badge>
        )}
      </Flex>

      <Divider mb={2} />

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(handleFormSubmit)}>
          {/* Two Column Layout */}
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4} mb={2}>
            {/* Left Column */}
            <VStack spacing={3} align="stretch">
              <FormControl isInvalid={!!errors.name} isRequired>
                <FormLabel fontSize="sm" mb={1}>Page Name</FormLabel>
                <Input
                  {...register('name')}
                  placeholder="About Us"
                  size="sm"
                />
                <FormErrorMessage fontSize="xs">{errors.name?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!errors.code} isRequired>
                <FormLabel fontSize="sm" mb={1}>Page Code</FormLabel>
                <Input
                  {...register('code')}
                  placeholder="about-us"
                  size="sm"
                  fontFamily="mono"
                />
                <FormErrorMessage fontSize="xs">{errors.code?.message}</FormErrorMessage>
              </FormControl>

              <FormControl isInvalid={!!errors.description}>
                <FormLabel fontSize="sm" mb={1}>Description</FormLabel>
                <Textarea
                  {...register('description')}
                  placeholder="Brief description"
                  size="sm"
                  rows={2}
                />
                <FormErrorMessage fontSize="xs">{errors.description?.message}</FormErrorMessage>
              </FormControl>
            </VStack>

            {/* Right Column */}
            <VStack spacing={2} align="stretch">
              <FormControl>
                <FormLabel fontSize="sm" mb={1}>Platform</FormLabel>
                <Select {...register('platformType')} size="sm">
                  <option value="1">Web</option>
                  <option value="2">Mobile</option>
                  <option value="3">Both</option>
                </Select>
              </FormControl>

              <FormControl>
                <Flex justify="space-between" align="center">
                  <Box>
                    <FormLabel fontSize="sm" mb={0}>Status</FormLabel>
                    <Text fontSize="xs" color="gray.500">
                      {watch('isActive') ? 'Active' : 'Inactive'}
                    </Text>
                  </Box>
                  <Switch
                    {...register('isActive')}
                    colorScheme="green"
                    size="md"
                  />
                </Flex>
              </FormControl>

              <Box p={2} bg="gray.50" borderRadius="md" fontSize="xs">
                <Text fontWeight="medium" mb={1}>URL Preview:</Text>
                <Text color="gray.600" fontFamily="mono">
                  /pages/{watch('code') || '[code]'}
                </Text>
              </Box>
            </VStack>
          </SimpleGrid>

          {/* Rich Text Editor - Full Width */}
          <Box mb={4}>
            <FormControl isInvalid={!!errors.content} isRequired>
              <Flex justify="space-between" align="center" mb={2}>
                <FormLabel fontSize="sm" mb={0}>Page Content</FormLabel>
                <Text fontSize="xs" color="gray.500">
                  Use "Paste HTML" button to insert complete HTML pages
                </Text>
              </Flex>
              <RichTextEditor
                defaultValue={watch('content')}
                onChange={handleContentChange}
                placeholder="Start typing or paste HTML content..."
                error={errors.content?.message}
              />
              <FormErrorMessage fontSize="xs" mt={1}>
                {errors.content?.message}
              </FormErrorMessage>
            </FormControl>
          </Box>

          <Divider mb={2} />

          {/* Actions */}
          <Flex justify="space-between">
            <HStack spacing={2}>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<FiRotateCcw />}
                onClick={handleReset}
                isDisabled={isSubmitting || !isDirty}
              >
                Reset
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancel}
                isDisabled={isSubmitting}
              >
                Cancel
              </Button>
            </HStack>

            <Button
              type="submit"
              size="sm"
              colorScheme="blue"
              leftIcon={<FiSave />}
              isLoading={isSubmitting}
              loadingText={mode === 'create' ? 'Creating...' : 'Updating...'}
              isDisabled={!isDirty}
            >
              {mode === 'create' ? 'Create Page' : 'Update Page'}
            </Button>
          </Flex>
        </form>
      </FormProvider>
    </Box>
  );
};

export default CmsForm;