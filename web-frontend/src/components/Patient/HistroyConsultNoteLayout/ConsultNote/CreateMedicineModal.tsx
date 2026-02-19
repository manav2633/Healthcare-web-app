// CreateMedicineModal.tsx - Updated Component

import React, { useState, useEffect } from 'react';
import {
    Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter,
    Button, Input, FormControl, FormLabel, useToast, SimpleGrid, HStack,
    IconButton, Select, NumberInput, NumberInputField, Text, Box, VStack,
} from '@chakra-ui/react';
import { AddIcon, CloseIcon } from '@chakra-ui/icons';
import AsyncSelect from 'react-select/async';
import { fetcher } from '@/services/fetcher';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const compositionSchema = z.object({
    name: z.string().min(1, 'Name required'),
    value: z.string().optional(),
});

const compositionsFormSchema = z.object({
    compositions: z.array(compositionSchema).min(1, 'At least one composition required'),
});

type CompositionsForm = z.infer<typeof compositionsFormSchema>;

interface CreateMedicineModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (medicine: any) => void;
    initialData?: any;
    medicineName?: string;
    closeOnOverlayClick?: boolean;  // Optional: control overlay behavior
}

export const CreateMedicineModal: React.FC<CreateMedicineModalProps> = ({
    isOpen, onClose, onSuccess, initialData = null, medicineName,
}) => {
    const toast = useToast();
    const isEdit = !!initialData;
    const isVariantMode = !!medicineName;

    const [formData, setFormData] = useState({
        medicineId: initialData?.medicineId || null,
        name: initialData?.name || '',
        genericName: initialData?.genericName || '',
        formId: initialData?.formId || null,
        strengthId: initialData?.strengthId || null,
        compositions: initialData?.compositions || [],
        packSize: initialData?.packSize || null,
        defaultMrp: initialData?.defaultMrp || null,
        variantSearchKey: initialData?.variantSearchKey || '',
        rankOrder: initialData?.rankOrder || 999,
        ownerTenantId: initialData?.ownerTenantId || null,});

    const [loading, setLoading] = useState(false);
    const [forms, setForms] = useState<any[]>([]);
    const [strengths, setStrengths] = useState<any[]>([]);
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isStrengthModalOpen, setIsStrengthModalOpen] = useState(false);
    const [isCompositionModalOpen, setIsCompositionModalOpen] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadForms();
            loadStrengths();
        }
    }, [isOpen]);

    const loadForms = async () => {
        try {
            const res = await fetcher({ path: '/medicines/get-forms' }, { json: { search: '', limit: 100 } });
            if (res?.success) setForms(res.results || []);
        } catch (error) {
            console.error('Failed to load forms', error);
        }
    };

    const loadStrengths = async () => {
        try {
            const res = await fetcher({ path: '/medicines/get-strengths' }, { json: { search: '', limit: 100 } });
            if (res?.success) setStrengths(res.results || []);
        } catch (error) {
            console.error('Failed to load strengths', error);
        }
    };

    const loadCompositionOptions = async (inputValue: string) => {
        try {
            const res = await fetcher(
                { path: '/medicines/get-compositions' },
                { json: { search: inputValue, limit: 50, offset: 0 } }
            );
            if (res?.success) {
                return res.results.map((c: any) => ({
                    value: c.id,
                    label: c.composition_name + (c.composition_value ? ` (${c.composition_value})` : ''),
                }));
            }
            return [];
        } catch (error) {
            console.error('Failed to load compositions', error);
            return [];
        }
    };

    const handleCreateCompositions = async (newCompositions: { name: string; value: string }[]) => {
        try {
            const res = await fetcher(
                { path: '/medicines/create-compositions' },
                { json: { compositions: newCompositions } }
            );
            if (res?.success && res.compositionIds) {
                const compositionIds = res.compositionIds.split(',').map((id: string) => parseInt(id.trim()));

                // Create new options with proper IDs
                const newOptions = newCompositions.map((comp, idx) => ({
                    value: compositionIds[idx],
                    label: comp.name + (comp.value ? ` (${comp.value})` : ''),
                }));

                // Merge with existing selections
                const updatedCompositions = [...formData.compositions, ...newOptions];

                setFormData({ ...formData, compositions: updatedCompositions });
                toast({
                    title: `${newCompositions.length} composition(s) created and selected`,
                    status: 'success',
                    duration: 2000
                });
            } else {
                toast({
                    title: 'Failed to create compositions',
                    description: 'No IDs returned',
                    status: 'error',
                    duration: 3000
                });
            }
        } catch (error: any) {
            toast({
                title: 'Failed to create',
                description: error?.message,
                status: 'error',
                duration: 3000
            });
        }
    };

    const handleSubmit = async () => {
        if (!formData.name.trim() && !isVariantMode) {
            toast({ title: 'Medicine name is required', status: 'error', duration: 3000 });
            return;
        }

        setLoading(true);
        try {
            const payload = {
                medicineId: formData.medicineId,
                name: formData.name.trim() || medicineName,
                genericName: formData.genericName || null,
                formId: formData.formId,
                strengthId: formData.strengthId,
                compositionIds: formData.compositions
                    .filter((c: any) => c?.value != null)
                    .map((c: any) => c.value), // Filter out nulls
                packSize: formData.packSize,
                defaultMrp: formData.defaultMrp,
                variantSearchKey: formData.variantSearchKey || null,
                rankOrder: formData.rankOrder,
                ownerTenantId: formData.ownerTenantId,
            };

            const res = await fetcher({ path: '/medicines/save-medicine-v2' }, { json: payload });

            if (res?.success) {
                toast({
                    title: `${isVariantMode ? 'Variant' : 'Medicine'} ${isEdit ? 'updated' : 'created'} successfully`,
                    status: 'success',
                    duration: 3000,
                });
                onSuccess(res);
                onClose();
                resetForm();
                setFormData({
                    medicineId: null,
                    name: '',
                    genericName: '',
                    formId: null,
                    strengthId: null,
                    compositions: [],
                    packSize: null,
                    defaultMrp: null,
                    variantSearchKey: '',
                    rankOrder: 999,
                    ownerTenantId: null,
                });
            }
        } catch (error: any) {
            toast({
                title: 'Failed to save',
                description: error?.message || 'Something went wrong',
                status: 'error',
                duration: 5000,
            });
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            medicineId: null, name: '', genericName: '', formId: null,
            strengthId: null, compositions: [], packSize: null,
            defaultMrp: null, variantSearchKey: '', rankOrder: 999, ownerTenantId: null,
        });
    };

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={() => {
                    setFormData({
                        medicineId: null,
                        name: '',
                        genericName: '',
                        formId: null,
                        strengthId: null,
                        compositions: [],
                        packSize: null,
                        defaultMrp: null,
                        variantSearchKey: '',
                        rankOrder: 999,
                        ownerTenantId: null,
                    });
                    onClose();
                }}
                size="6xl"
                closeOnOverlayClick={false}  // Critical: prevents reset on backdrop click
                closeOnEsc={true}
            >
                <ModalContent maxW="1300px" width="95vw" p={3}>
                    <ModalHeader fontSize="xl" pb={2}>
                        {isVariantMode ? (
                            <Box>
                                <Text fontSize="lg">Adding Variant to</Text>
                                <Text fontSize="md" color="gray.600" fontWeight="normal">
                                    {medicineName} #{formData.medicineId}
                                </Text>
                            </Box>
                        ) : (
                            `${isEdit ? 'Update' : 'Create New'} Medicine`
                        )}
                    </ModalHeader>

                    <ModalBody py={3}>
                        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={3}>
                            {!isVariantMode && (
                                <>
                                    <FormControl isRequired>
                                        <FormLabel fontSize="sm" mb={1}>Medicine Name</FormLabel>
                                        <Input
                                            size="sm"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value, variantSearchKey: e.target.value })}
                                            placeholder="e.g., Paracetamol 500mg"
                                        />
                                    </FormControl>

                                    <FormControl>
                                        <FormLabel fontSize="sm" mb={1}>Generic Name</FormLabel>
                                        <Input
                                            size="sm"
                                            value={formData.genericName}
                                            onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                                            placeholder="e.g., Acetaminophen"
                                        />
                                    </FormControl>
                                </>
                            )}

                            <FormControl>
                                <FormLabel fontSize="sm" mb={1}>Form</FormLabel>
                                <HStack spacing={1}>
                                    <Select
                                        size="sm"
                                        placeholder="Select"
                                        value={formData.formId || ''}
                                        onChange={(e) => setFormData({ ...formData, formId: e.target.value ? Number(e.target.value) : null })}
                                    >
                                        {forms.map((f) => (
                                            <option key={f.id} value={f.id}>{f.display_name || f.name}</option>
                                        ))}
                                    </Select>
                                    <IconButton
                                        aria-label="Add"
                                        icon={<AddIcon />}
                                        size="sm"
                                        onClick={() => setIsFormModalOpen(true)}
                                        colorScheme="teal"
                                    />
                                </HStack>
                            </FormControl>

                            <FormControl>
                                <FormLabel fontSize="sm" mb={1}>Strength</FormLabel>
                                <HStack spacing={1}>
                                    <Select
                                        size="sm"
                                        placeholder="Select"
                                        value={formData.strengthId || ''}
                                        onChange={(e) => setFormData({ ...formData, strengthId: e.target.value ? Number(e.target.value) : null })}
                                    >
                                        {strengths.map((s) => (
                                            <option key={s.id} value={s.id}>{s.display_name || s.name}</option>
                                        ))}
                                    </Select>
                                    <IconButton
                                        aria-label="Add"
                                        icon={<AddIcon />}
                                        size="sm"
                                        onClick={() => setIsStrengthModalOpen(true)}
                                        colorScheme="teal"
                                    />
                                </HStack>
                            </FormControl>

                            <FormControl gridColumn={{ base: 'span 1', lg: 'span 2' }}>
                                <FormLabel fontSize="sm" mb={1}>
                                    Compositions (Multiple)
                                    <Button
                                        size="xs"
                                        ml={2}
                                        colorScheme="teal"
                                        variant="outline"
                                        onClick={() => setIsCompositionModalOpen(true)}
                                    >
                                        + Create New
                                    </Button>
                                </FormLabel>
                                <AsyncSelect
                                    isMulti
                                    cacheOptions
                                    defaultOptions
                                    loadOptions={loadCompositionOptions}
                                    value={formData.compositions}
                                    onChange={(selected) => setFormData({ ...formData, compositions: selected || [] })}
                                    placeholder="Search compositions..."
                                    styles={{
                                        control: (base) => ({ ...base, minHeight: '32px', fontSize: '14px' }),
                                        menu: (base) => ({ ...base, fontSize: '14px' }),
                                    }}
                                />
                            </FormControl>

                            <FormControl>
                                <FormLabel fontSize="sm" mb={1}>Pack Size</FormLabel>
                                <NumberInput
                                    size="sm"
                                    value={formData.packSize || ''}
                                    onChange={(val) => setFormData({ ...formData, packSize: val ? Number(val) : null })}
                                >
                                    <NumberInputField placeholder="10" />
                                </NumberInput>
                            </FormControl>

                            <FormControl>
                                <FormLabel fontSize="sm" mb={1}>MRP (₹)</FormLabel>
                                <NumberInput
                                    size="sm"
                                    precision={2}
                                    value={formData.defaultMrp || ''}
                                    onChange={(val) => setFormData({ ...formData, defaultMrp: val ? Number(val) : null })}
                                >
                                    <NumberInputField placeholder="50.00" />
                                </NumberInput>
                            </FormControl>
                        </SimpleGrid>
                    </ModalBody>

                    <ModalFooter py={3}>
                        <Button size="sm" variant="ghost" onClick={onClose} isDisabled={loading}>Cancel</Button>
                        <Button size="sm" colorScheme="teal" onClick={handleSubmit} isLoading={loading} ml={2}>
                            {isEdit ? 'Update' : 'Create'}
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            <CreateFormModal isOpen={isFormModalOpen} onClose={() => setIsFormModalOpen(false)} onSuccess={(newForm) => { loadForms(); setFormData({ ...formData, formId: newForm.formId }); }} />
            <CreateStrengthModal isOpen={isStrengthModalOpen} onClose={() => setIsStrengthModalOpen(false)} onSuccess={(newStrength) => { loadStrengths(); setFormData({ ...formData, strengthId: newStrength.strengthId }); }} />
            <CreateCompositionsModal
                isOpen={isCompositionModalOpen}
                onClose={() => setIsCompositionModalOpen(false)}
                onSuccess={handleCreateCompositions}
            />
        </>
    );
};

const CreateCompositionsModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (compositions: { name: string; value: string }[]) => void;
}> = ({ isOpen, onClose, onSuccess }) => {
    const toast = useToast();
    const { register, control, handleSubmit, formState: { errors }, reset } = useForm<CompositionsForm>({
        resolver: zodResolver(compositionsFormSchema),
        defaultValues: { compositions: [{ name: '', value: '' }] },
    });
    const { fields, append, remove } = useFieldArray({ control, name: 'compositions' });
    const [loading, setLoading] = useState(false);
    const onSubmit = async (data: CompositionsForm) => {
        setLoading(true);
        try {
            await onSuccess(data && data.compositions);
            reset({ compositions: [{ name: '', value: '' }] });
            onClose();
        } catch (error: any) {
            toast({ title: 'Failed', description: error?.message, status: 'error', duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="lg">
            <ModalOverlay />
            <ModalContent p={2}>
                <ModalHeader fontSize="md" pb={2}>Create Compositions</ModalHeader>
                <ModalBody py={2}>
                    <form onSubmit={handleSubmit(onSubmit)}>
                        <VStack spacing={3} align="stretch">
                            {fields.map((field, index) => (
                                <HStack key={field.id} spacing={2} align="start">
                                    <FormControl isInvalid={!!errors.compositions?.[index]?.name} flex={2}>
                                        <Input
                                            size="sm"
                                            placeholder="Name (e.g., Paracetamol)"
                                            {...register(`compositions.${index}.name`)}
                                        />
                                    </FormControl>
                                    <FormControl flex={1}>
                                        <Input
                                            size="sm"
                                            placeholder="Value (e.g., 500mg)"
                                            {...register(`compositions.${index}.value`)}
                                        />
                                    </FormControl>
                                    <IconButton
                                        aria-label="Remove"
                                        icon={<CloseIcon />}
                                        size="sm"
                                        colorScheme="red"
                                        variant="ghost"
                                        onClick={() => remove(index)}
                                        isDisabled={fields.length === 1}
                                    />
                                </HStack>
                            ))}
                            <Button
                                size="sm"
                                leftIcon={<AddIcon />}
                                onClick={() => append({ name: '', value: '' })}
                                variant="outline"
                                colorScheme="teal"
                            >
                                Add More
                            </Button>
                        </VStack>
                    </form>
                </ModalBody>
                <ModalFooter py={2}>
                    <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button
                        size="sm"
                        colorScheme="teal"
                        onClick={handleSubmit(onSubmit)}
                        isLoading={loading}
                        ml={2}
                    >
                        Create All
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

const CreateFormModal: React.FC<{ isOpen: boolean; onClose: () => void; onSuccess: (form: any) => void }> = ({ isOpen, onClose, onSuccess }) => {
    const toast = useToast();
    const [formData, setFormData] = useState({ name: '', displayName: '', code: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!formData.name.trim()) {
            toast({ title: 'Name required', status: 'error', duration: 2000 });
            return;
        }
        setLoading(true);
        try {
            const res = await fetcher({ path: '/medicines/create-form' }, { json: formData });
            if (res?.success) {
                toast({ title: 'Form created', status: 'success', duration: 2000 });
                onSuccess(res);
                onClose();
                setFormData({ name: '', displayName: '', code: '' });
            }
        } catch (error: any) {
            toast({ title: 'Failed', description: error?.message, status: 'error', duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="md">
            <ModalOverlay />
            <ModalContent p={2}>
                <ModalHeader fontSize="md" pb={2}>Create Form</ModalHeader>
                <ModalBody py={2}>
                    <SimpleGrid columns={1} spacing={2}>
                        <FormControl isRequired>
                            <FormLabel fontSize="sm" mb={1}>Name</FormLabel>
                            <Input size="sm" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Tablet" />
                        </FormControl>
                        <FormControl>
                            <FormLabel fontSize="sm" mb={1}>Display Name</FormLabel>
                            <Input size="sm" value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} />
                        </FormControl>
                        <FormControl>
                            <FormLabel fontSize="sm" mb={1}>Code</FormLabel>
                            <Input size="sm" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                        </FormControl>
                    </SimpleGrid>
                </ModalBody>
                <ModalFooter py={2}>
                    <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button size="sm" colorScheme="teal" onClick={handleSubmit} isLoading={loading} ml={2}>Create</Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

const CreateStrengthModal: React.FC<{ isOpen: boolean; onClose: () => void; onSuccess: (strength: any) => void }> = ({ isOpen, onClose, onSuccess }) => {
    const toast = useToast();
    const [formData, setFormData] = useState({ name: '', unit: '', displayName: '', code: '' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!formData.name.trim()) {
            toast({ title: 'Name required', status: 'error', duration: 2000 });
            return;
        }
        setLoading(true);
        try {
            const res = await fetcher({ path: '/medicines/create-strength' }, { json: formData });
            if (res?.success) {
                toast({ title: 'Strength created', status: 'success', duration: 2000 });
                onSuccess(res);
                onClose();
                setFormData({ name: '', unit: '', displayName: '', code: '' });
            }
        } catch (error: any) {
            toast({ title: 'Failed', description: error?.message, status: 'error', duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="md">
            <ModalOverlay />
            <ModalContent p={2}>
                <ModalHeader fontSize="md" pb={2}>Create Strength</ModalHeader>
                <ModalBody py={2}>
                    <SimpleGrid columns={1} spacing={2}>
                        <FormControl isRequired>
                            <FormLabel fontSize="sm" mb={1}>Name</FormLabel>
                            <Input size="sm" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="500mg" />
                        </FormControl>
                        <FormControl>
                            <FormLabel fontSize="sm" mb={1}>Unit</FormLabel>
                            <Input size="sm" value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} placeholder="mg" />
                        </FormControl>
                        <FormControl>
                            <FormLabel fontSize="sm" mb={1}>Display Name</FormLabel>
                            <Input size="sm" value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} />
                        </FormControl>
                        <FormControl>
                            <FormLabel fontSize="sm" mb={1}>Code</FormLabel>
                            <Input size="sm" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                        </FormControl>
                    </SimpleGrid>
                </ModalBody>
                <ModalFooter py={2}>
                    <Button size="sm" variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button size="sm" colorScheme="teal" onClick={handleSubmit} isLoading={loading} ml={2}>Create</Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};