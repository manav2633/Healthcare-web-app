import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  Popover,
  PopoverArrow,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Select,
  Text,
  useDisclosure,
  useToast,
  VStack,
  Wrap,
  WrapItem,
} from "@chakra-ui/react";
import AsyncCreatableSelect from 'react-select/async-creatable';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, Plus, X } from 'lucide-react';
import { fetcher } from "@/services/fetcher";
import { MedicationData } from "../Medicine";

const medicationSchema = z.object({
  medicine_id: z.number().min(1, "Medicine selection is required"),
  medication_varient_id: z.number().min(1, "Medicine variant is required"),
  medicineName: z.string().min(1, "Medicine name is required"),
  form: z.string().optional(),
  dosage: z.string().min(1, "Dosage is required"),
  when: z.string().min(1, "When to take is required"),
  duration: z.string().optional(),
  strength: z.string().optional(),
  remark: z.string().optional(),
});

type MedicationFormData = z.infer<typeof medicationSchema>;

const DURATION_OPTIONS = ["5 Days", "1 Week", "1 Month", "3 Months"];
const WHEN_OPTIONS = ["Before Food", "After Food"];
const DOSAGE_COLLECTION = ["0-0-½", "½-0-½", "½-½-½", "½-½-0", "½-0-0", "0-½-0", "0-½-½", "½-1-1", "1-½-0", "1-1-½", "1-½-1"];
const SIMPLE_COLLECTION = ["Twice weekly", "Once every 2 weeks", "Once monthly", "Every 4 weeks"];
const SYRUP_COLLECTION = ["2 puffs TDS", "5 mL TDS", "10 drops TDS"];

// DoseChip Component
const DoseChip: React.FC<{
  dose: string;
  isSelected: boolean;
  onClick: () => void;
  onDoubleClick: () => void;
  isEditing: boolean;
  onEditComplete: (newDose: string) => void;
  isSyrupType: boolean;
  onCloseEdit: () => void;
}> = ({ dose, isSelected, onClick, onDoubleClick, isEditing, onEditComplete, isSyrupType, onCloseEdit }) => {
  const [editValues, setEditValues] = useState<string[]>([]);
  const editRef = useRef<HTMLDivElement>(null);
  const numSelects = isSyrupType ? 4 : 3;
  const expectedLength = numSelects;
  const hasAtLeastOne = editValues.some(v => v && v !== '0' && v !== '');

  useEffect(() => {
    if (isEditing) {
      const parts = dose.split('-').concat(Array(expectedLength).fill('0').slice(dose.split('-').length));
      setEditValues(parts.slice(0, expectedLength));
    }
  }, [isEditing, dose, expectedLength]);

  useEffect(() => {
    if (!isEditing) return;

    const handleOutside = (event: MouseEvent) => {
      if (editRef.current && !editRef.current.contains(event.target as Node)) {
        const isValid = editValues.length === expectedLength && editValues.every(v => v) && hasAtLeastOne;
        if (isValid) onEditComplete(editValues.join('-'));
        else onCloseEdit();
      }
    };
    document.addEventListener('pointerdown', handleOutside, true);
    return () => document.removeEventListener('pointerdown', handleOutside, true);
  }, [isEditing, editValues, expectedLength, hasAtLeastOne, onEditComplete, onCloseEdit]);

  const getFractionOptions = () => ['0', '1', '2', '3', '¼', '½', '¾'];

  const handleEditChange = (index: number, value: string) => {
    const newValues = [...editValues];
    newValues[index] = value;
    setEditValues(newValues);
  };

  if (isEditing) {
    return (
      <Box position="relative" ref={editRef}>
        <HStack spacing={0.5} p={1.5} borderWidth="2px" borderStyle="dashed" borderColor="teal.400" borderRadius="md" bg="white">
          {Array.from({ length: numSelects }).map((_, index) => (
            <React.Fragment key={index}>
              <Select size="xs" width="60px" fontSize="xs" value={editValues[index] ?? '0'} onChange={(e) => handleEditChange(index, e.target.value)} borderStyle="dashed">
                {getFractionOptions().map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </Select>
              {index < numSelects - 1 && <Text fontSize="xs" color="gray.500">-</Text>}
            </React.Fragment>
          ))}
          <IconButton
            aria-label="Confirm"
            size="xs"
            position="absolute"
            top="-6px"
            right="-6px"
            icon={hasAtLeastOne && editValues.every(v => v) ? <Check size={12} /> : <X size={12} />}
            color={hasAtLeastOne && editValues.every(v => v) ? 'green.600' : 'red.600'}
            onClick={(e) => {
              e.stopPropagation();
              const isValid = editValues.length === expectedLength && editValues.every(v => v) && hasAtLeastOne;
              isValid ? onEditComplete(editValues.join('-')) : onCloseEdit();
            }}
            onMouseDown={(e) => e.stopPropagation()}
          />
        </HStack>
      </Box>
    );
  }

  return (
    <Button size="sm" variant={isSelected ? 'solid' : 'outline'} colorScheme={isSelected ? 'green' : 'gray'} onClick={onClick} onDoubleClick={onDoubleClick}>
      {dose}
    </Button>
  );
};

const DoseChipMemo = React.memo(DoseChip);

interface MedicationFormPanelProps {
  medications: MedicationData[];
  setMedications: React.Dispatch<React.SetStateAction<MedicationData[]>>;
  editingMedicationIndex: number | null;
  setEditingMedicationIndex: (index: number | null) => void;
}

const MedicationFormPanel: React.FC<MedicationFormPanelProps> = ({
  medications,
  setMedications,
  editingMedicationIndex,
  setEditingMedicationIndex,
}) => {
  const toast = useToast();
  const { isOpen: isOpenCustomDosage, onOpen: onOpenCustomDosage, onClose: onCloseCustomDosage } = useDisclosure();
  const { isOpen: isOpenDurationCustom, onOpen: onOpenDurationCustom, onClose: onCloseDurationCustom } = useDisclosure();
  const { isOpen: isOpenWhenCustom, onOpen: onOpenWhenCustom, onClose: onCloseWhenCustom } = useDisclosure();

  const [newMedicine, setNewMedicine] = useState<any>(null);
  const [medicineData, setMedicineData] = useState<any>(null);
  const [selectedForm, setSelectedForm] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [noOptions, setNoOptions] = useState<boolean>(false);
  const [isLoadingVariants, setIsLoadingVariants] = useState<boolean>(false);
  const [doseChips, setDoseChips] = useState<string[]>(['1-0-0', '0-1-0', '0-0-1', '1-1-0', '1-0-1', '0-1-1', '1-1-1']);
  const [editingChipIndex, setEditingChipIndex] = useState<number | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const customDoseRef = useRef<HTMLInputElement>(null);
  const isSubmittingRef = useRef(false);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MedicationFormData>({
    resolver: zodResolver(medicationSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      medicine_id: 0,
      medication_varient_id: 0,
      medicineName: "",
      form: "",
      dosage: "",
      when: "",
      duration: "",
      strength: "",
      remark: "",
    },
  });

  const watchedDosage = watch("dosage");
  const watchedDuration = watch("duration");
  const watchedWhen = watch("when");
  const watchedRemark = watch("remark");

  const fetchMedicineVariants = useCallback(async (medicineId: number) => {
    if (!medicineId) return null;

    setIsLoadingVariants(true);
    try {
      const res = await fetcher(
        { path: "/medicines/get-medicine-variants-by-id" },
        { json: { medicineId } }
      );

      if (res?.success && res?.data) {
        return res.data;
      }
      return null;
    } catch (err) {
      console.error("Failed to fetch medicine variants:", err);
      toast({
        title: "Error",
        description: "Failed to load medicine variants",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return null;
    } finally {
      setIsLoadingVariants(false);
    }
  }, [toast]);

  const availableForms = useMemo(() => {
    if (!medicineData?.forms) return [];

    try {
      const formsData = typeof medicineData.forms === 'string'
        ? JSON.parse(medicineData.forms)
        : medicineData.forms;

      if (!Array.isArray(formsData)) return [];
      return formsData.map((f: any) => ({
        form_id: f.form_id,
        form_name: f.form_name
      })).filter((f: any) => f.form_name);
    } catch (e) {
      console.error("Failed to parse forms:", e);
      return [];
    }
  }, [medicineData]);

  const availableStrengths = useMemo(() => {
    if (!selectedForm || !medicineData?.variant_collection) return [];

    try {
      const variantsData = typeof medicineData.variant_collection === 'string'
        ? JSON.parse(medicineData.variant_collection)
        : medicineData.variant_collection;

      if (!Array.isArray(variantsData)) return [];

      const variantsForForm = variantsData.filter((v: any) => v.form_name === selectedForm);
      const withStrength = variantsForForm.filter((v: any) =>
        v.strength_name && v.strength_name.trim() !== '' && v.strength_name.toLowerCase() !== 'null'
      );
      return withStrength.length > 0 ? withStrength : variantsForForm;
    } catch (e) {
      console.error("Failed to parse variants:", e);
      return [];
    }
  }, [selectedForm, medicineData]);

  const isSyrupType = useMemo(() =>
    selectedVariant?.form_name?.toLowerCase().includes('syrup') ||
    selectedVariant?.form_name?.toLowerCase().includes('suspension') ||
    selectedVariant?.form_name?.toLowerCase().includes('drops'),
    [selectedVariant?.form_name]
  );

  const loadMedicineOptions = useCallback((inputValue: string): Promise<any[]> => {
    if (!inputValue?.trim() || inputValue.trim().length < 3) {
      setNoOptions(false);
      return Promise.resolve([]);
    }

    return new Promise((resolve) => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

      debounceTimerRef.current = setTimeout(async () => {
        setIsSearching(true);
        setNoOptions(false);

        try {
          const res = await fetcher(
            { path: "/medicines/search-medicine-with-variant" },
            { json: { search: inputValue.trim(), limit: 20, tenantId: null } }
          );

          if (res?.success && Array.isArray(res.results) && res.results.length > 0) {
            const options = res.results.map((variant: any) => ({
              value: variant.variant_id,
              label: variant.variant_search_key,
              medicine_id: variant.medicine_id,
              form_id: variant.form_id,
              strength_id: variant.strength_id,
              composition_display: variant.group_composition_name || '',
              variantData: variant
            }));

            setNoOptions(false);
            resolve(options);
          } else {
            setNoOptions(true);
            resolve([]);
          }
        } catch (err) {
          console.error("Search failed:", err);
          setNoOptions(true);
          resolve([]);
        } finally {
          setIsSearching(false);
        }
      }, 200);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const isDuplicate = useCallback((medicationData: any, excludeIndex?: number) => {
    return medications.some((med, idx) => {
      if (excludeIndex !== undefined && idx === excludeIndex) return false;
      return (
        med.medication_varient_id === medicationData.medication_varient_id &&
        med.dosage === medicationData.dosage &&
        med.when === medicationData.when
      );
    });
  }, [medications]);

  const handleMedicineSelect = useCallback(async (selected: any) => {
    if (!selected) {
      setNewMedicine(null);
      setMedicineData(null);
      setSelectedForm('');
      setSelectedVariant(null);
      reset({
        medicine_id: 0,
        medication_varient_id: 0,
        medicineName: "",
        form: "",
        strength: "",
      });
      return;
    }

    setNewMedicine(selected);
    setSearchTerm(selected.label || "");
    setNoOptions(false);

    setValue("medicine_id", selected.medicine_id);
    setValue("medicineName", selected?.label);

    const fetchedData = await fetchMedicineVariants(selected.medicine_id);
    if (!fetchedData || !fetchedData.variant_collection) {
      setValue("medication_varient_id", selected.value);
      toast({
        title: "Limited data",
        description: "Using basic variant information. Full data unavailable.",
        status: "warning",
        duration: 2000,
        isClosable: true,
      });
      return;
    }

    setMedicineData(fetchedData);

    const variantsData = typeof fetchedData.variant_collection === 'string'
      ? JSON.parse(fetchedData.variant_collection)
      : fetchedData.variant_collection;

    const matchedVariant = variantsData.find((v: any) =>
      v.medicine_variant_id === selected.value
    );

    if (matchedVariant) {
      setSelectedForm(matchedVariant.form_name);
      setValue("form", matchedVariant.form_name);
      setSelectedVariant(matchedVariant);
      setValue("medication_varient_id", matchedVariant.medicine_variant_id);
      setValue("strength", matchedVariant.strength_name || "");
    } else {
      toast({
        title: "Warning",
        description: "Selected variant not found in medicine data",
        status: "warning",
        duration: 2000,
        isClosable: true,
      });
    }
  }, [setValue, reset, fetchMedicineVariants, toast]);

  const handleFormSelect = useCallback((form: string) => {
    setSelectedForm(form);
    setValue("form", form);

    if (!medicineData?.variant_collection) {
      setSelectedVariant(null);
      setValue("medication_varient_id", 0);
      setValue("strength", "");
      return;
    }

    const variantsData = typeof medicineData.variant_collection === 'string'
      ? JSON.parse(medicineData.variant_collection)
      : medicineData.variant_collection;

    const variantsForForm = variantsData.filter((v: any) => v.form_name === form);
    if (variantsForForm.length === 0) {
      setSelectedVariant(null);
      setValue("medication_varient_id", 0);
      setValue("strength", "");
      return;
    }

    const preferredVariant = variantsForForm.find((v: any) =>
      v.medicine_variant_id === medicineData.preferred_variant_id
    );

    const withStrength = variantsForForm.filter((v: any) =>
      v.strength_name && v.strength_name.trim() !== '' && v.strength_name.toLowerCase() !== 'null'
    );

    const target = withStrength.length === 1
      ? withStrength[0]
      : (preferredVariant || variantsForForm[0]);

    setSelectedVariant(target);
    setValue("medication_varient_id", target.medicine_variant_id);
    setValue("strength", target.strength_name || "");

    const newMedicineOption = {
      value: target.medicine_variant_id,
      label: target.medicine_variant_key || `${medicineData.medicine_name} ${form} ${target.strength_name || ''}`.trim(),
      medicine_id: medicineData.medicine_id,
      form_id: target.form_id,
      strength_id: target.strength_id,
    };
    setNewMedicine(newMedicineOption);
  }, [medicineData, setValue]);

  const handleStrengthSelect = useCallback((variant: any) => {
    setSelectedVariant(variant);
    setValue("medication_varient_id", variant.medicine_variant_id);
    setValue("strength", variant.strength_name || "");

    const newMedicineOption = {
      value: variant.medicine_variant_id,
      label: variant.medicine_variant_key || `${medicineData.medicine_name} ${variant.form_name} ${variant.strength_name || ''}`.trim(),
      medicine_id: medicineData?.medicine_id || newMedicine?.medicine_id,
      form_id: variant.form_id,
      strength_id: variant.strength_id,
    };
    setNewMedicine(newMedicineOption);
  }, [setValue, medicineData, newMedicine]);

  const handleChipDoubleClick = useCallback((index: number) => setEditingChipIndex(index), []);

  const handleEditComplete = useCallback((index: number, newDose: string) => {
    const newChips = [...doseChips];
    newChips[index] = newDose;
    setDoseChips(newChips);
    setEditingChipIndex(null);
    setValue("dosage", newDose);
  }, [doseChips, setValue]);

  const handleCloseEdit = useCallback(() => setEditingChipIndex(null), []);

  const resetMedicationForm = useCallback(() => {
    setNewMedicine(null);
    setMedicineData(null);
    setSelectedForm('');
    setSelectedVariant(null);
    setDoseChips(['1-0-0', '0-1-0', '0-0-1', '1-1-0', '1-0-1', '0-1-1', '1-1-1']);
    setEditingChipIndex(null);
    setEditingMedicationIndex(null);
    reset();
  }, [reset, setEditingMedicationIndex]);

  // Load medication for editing
  useEffect(() => {
    if (editingMedicationIndex !== null && medications[editingMedicationIndex]) {
      const med = medications[editingMedicationIndex];

      setValue("dosage", med.dosage || '');
      setValue("duration", med.duration || '');
      setValue("when", med.when || '');
      setValue("remark", med.remark || '');

      const editOption = {
        value: med.medication_varient_id,
        label: med.medication_varient_key || med.medicineName,
        medicine_id: med.medicine_id,
        form_id: med.form_id,
        strength_id: med.strength_id,
        composition_display: med.composition_display || '',
      };

      handleMedicineSelect(editOption);
    }
  }, [editingMedicationIndex, medications]);

  const onSubmitMedication = (data: MedicationFormData) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    if (!newMedicine || !selectedVariant) {
      toast({
        title: "Error",
        description: "Please select a medicine and variant",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      isSubmittingRef.current = false;
      return;
    }

    const medicationData = {
      medicineName: data.medicineName,
      form: selectedVariant.form_name || '',
      strength: selectedVariant.strength_name || '',
      dosage: data.dosage,
      duration: data.duration || '',
      when: data.when,
      remark: data.remark || '',
      medication_varient_id: selectedVariant.medicine_variant_id,
      medication_varient_key: selectedVariant.medicine_variant_key || '',
      form_id: selectedVariant.form_id || 0,
      strength_id: selectedVariant.strength_id || 0,
      medicine_id: newMedicine.medicine_id || 0,
      composition_display: selectedVariant.composition_display || '',
    };

    if (editingMedicationIndex !== null) {
      if (isDuplicate(medicationData, editingMedicationIndex)) {
        toast({
          title: "Duplicate Medication",
          description: "This medication with the same variant, dosage, and timing already exists.",
          status: "warning",
          duration: 3000,
          isClosable: true,
        });
        isSubmittingRef.current = false;
        return;
      }

      const updated = [...medications];
      updated[editingMedicationIndex] = medicationData;
      setMedications(updated);

      toast({
        title: "Medication Updated",
        description: "Medication has been updated successfully.",
        status: "success",
        duration: 2000,
        isClosable: true,
      });

      resetMedicationForm();
    } else {
      if (isDuplicate(medicationData)) {
        toast({
          title: "Duplicate Medication",
          description: "This medication with the same variant, dosage, and timing already exists.",
          status: "warning",
          duration: 3000,
          isClosable: true,
        });
        isSubmittingRef.current = false;
        return;
      }

      setMedications([...medications, medicationData]);

      toast({
        title: "Medication Added",
        description: "Medication has been added successfully.",
        status: "success",
        duration: 2000,
        isClosable: true,
      });

      resetMedicationForm();
    }

    isSubmittingRef.current = false;
  };

  const handleAddMoreMedication = () => {
    if (isSubmittingRef.current) return;

    handleSubmit((data) => {
      isSubmittingRef.current = true;

      if (!newMedicine || !selectedVariant) {
        toast({
          title: "Error",
          description: "Please select a medicine and variant",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
        isSubmittingRef.current = false;
        return;
      }

      const medicationData = {
        medicineName: data.medicineName,
        form: selectedVariant.form_name || '',
        strength: selectedVariant.strength_name || '',
        dosage: data.dosage,
        duration: data.duration || '',
        when: data.when,
        remark: data.remark || '',
        medication_varient_id: selectedVariant.medicine_variant_id,
        medication_varient_key: selectedVariant.medicine_variant_key || '',
        form_id: selectedVariant.form_id || 0,
        strength_id: selectedVariant.strength_id || 0,
        medicine_id: newMedicine.medicine_id || 0,
        composition_display: selectedVariant.composition_display || '',
      };

      if (isDuplicate(medicationData)) {
        toast({
          title: "Duplicate Medication",
          description: "This medication with the same variant, dosage, and timing already exists.",
          status: "warning",
          duration: 3000,
          isClosable: true,
        });
        isSubmittingRef.current = false;
        return;
      }

      setMedications([...medications, medicationData]);

      toast({
        title: "Medication Added",
        description: "You can add another medication.",
        status: "success",
        duration: 2000,
        isClosable: true,
      });

      resetMedicationForm();
      isSubmittingRef.current = false;
    }, (errors) => {
      console.log('Validation errors:', errors);
      toast({
        title: "Validation Error",
        description: "Please fill all required fields correctly",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    })();
  };

  return (
    <Box flex="1" bg="white" display="flex" flexDirection="column" height="100%">
      <Flex pl={4} pt={1} pb={0} borderBottom="1px solid" borderColor="gray.200" bg="white" justify="space-between" align="center">
        <Text fontSize="lg" mb={1} fontWeight="semibold" color="gray.800">
          {editingMedicationIndex !== null ? 'Edit Medication' : 'Add New Medication'}
        </Text>
      </Flex>

      <Box flex="1" overflowY="auto" pl={4} pr={4} pt={1} pb={0}>
        <VStack spacing={0} align="stretch">
          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.700">Search Medicine <span style={{ color: "red" }}>*</span></Text>
            <Controller
              name="medicine_id"
              control={control}
              render={({ field }) => (
                <AsyncCreatableSelect
                  placeholder="Type medicine name..."
                  value={newMedicine}
                  loadOptions={loadMedicineOptions}
                  onChange={(val) => {
                    handleMedicineSelect(val);
                    field.onChange(val?.medicine_id || 0);
                  }}
                  onInputChange={setSearchTerm}
                  isClearable
                  isLoading={isSearching || isLoadingVariants}
                  noOptionsMessage={() => {
                    const trimmedSearch = searchTerm?.trim() || '';
                    if (trimmedSearch.length < 3) {
                      return "Type at least 3 characters to search...";
                    }
                    return noOptions ? "No medicines found" : "Searching...";
                  }}
                  formatOptionLabel={(opt, meta) => {
                    if (meta.context === "value") {
                      return (
                        <Text fontSize="md" mb={0} fontWeight="600">
                          {opt.label}
                        </Text>
                      );
                    }
                    return (
                      <Box gap={0}>
                        <Text fontSize="md" mb={0} fontWeight="600" noOfLines={1}>
                          {opt.label}
                        </Text>
                        {opt.composition_display && (
                          <Text fontSize="xs" mb={0} color="gray.500">
                            <span style={{ fontWeight: 'bold' }}>Composition: </span>
                            {opt.composition_display}
                          </Text>
                        )}
                      </Box>
                    );
                  }}
                  styles={{
                    control: (base) => ({ ...base, minHeight: "38px", fontSize: "14px" }),
                    menu: (base) => ({ ...base, zIndex: 9999 }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected ? "#E6FFFA" : state.isFocused ? "#F0FFF4" : "white",
                      borderBottom: "1px solid #E2E8F0",
                      padding: "6px 10px",
                    }),
                  }}
                />
              )}
            />
            {errors.medicine_id && <Text color="red.500" fontSize="xs" mt={1}>{errors.medicine_id.message}</Text>}
          </Box>

          {availableForms.length > 0 && (
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.700">Select Form <span style={{ color: "red" }}>*</span></Text>
              <Wrap spacing={2}>
                {availableForms.map((form: any) => (
                  <WrapItem key={form.form_id}>
                    <Button
                      size="sm"
                      variant={selectedForm === form.form_name ? 'solid' : 'outline'}
                      colorScheme={selectedForm === form.form_name ? 'teal' : 'gray'}
                      onClick={() => handleFormSelect(form.form_name)}
                    >
                      {form.form_name}
                    </Button>
                  </WrapItem>
                ))}
              </Wrap>
            </Box>
          )}

          {selectedForm && availableStrengths.length > 0 && (
            <Box>
              <Text fontSize="sm" fontWeight="medium" mb={0} color="gray.700">Select Strength</Text>
              <Wrap spacing={2}>
                {availableStrengths.map((variant: any) => {
                  const isSuggested = variant.medicine_variant_id === medicineData?.preferred_variant_id;
                  const isSelected = selectedVariant?.medicine_variant_id === variant.medicine_variant_id;
                  return (
                    <WrapItem key={variant.medicine_variant_id}>
                      <Button
                        size="sm"
                        variant={isSelected ? 'solid' : 'outline'}
                        colorScheme={isSelected ? 'teal' : isSuggested ? 'blue' : 'gray'}
                        onClick={() => handleStrengthSelect(variant)}
                      >
                        {variant.strength_name || 'Default'}
                      </Button>
                    </WrapItem>
                  );
                })}
              </Wrap>
            </Box>
          )}

          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2} mt={1} color="gray.700">
              Medicine Dosage <span style={{ color: "red" }}>*</span> <Text as="span" fontSize="xs" color="gray.500" ml={2}>(Double-click to edit)</Text>
            </Text>
            <Wrap spacing={2}>
              {doseChips.map((dose, index) => (
                <WrapItem key={`${dose}-${index}`}>
                  <DoseChipMemo
                    dose={dose}
                    isSelected={watchedDosage === dose}
                    onClick={() => {
                      setValue("dosage", dose, { shouldValidate: true, shouldDirty: true });
                    }}
                    onDoubleClick={() => handleChipDoubleClick(index)}
                    isEditing={editingChipIndex === index}
                    onEditComplete={(newDose) => handleEditComplete(index, newDose)}
                    isSyrupType={!!isSyrupType}
                    onCloseEdit={handleCloseEdit}
                  />
                </WrapItem>
              ))}
              <WrapItem>
                <Popover placement="right" isOpen={isOpenCustomDosage} onOpen={onOpenCustomDosage} onClose={onCloseCustomDosage} trigger="hover">
                  <PopoverTrigger>
                    <Button
                      size="sm"
                      variant={watchedDosage && !doseChips.includes(watchedDosage) ? "solid" : "outline"}
                      colorScheme={watchedDosage && !doseChips.includes(watchedDosage) ? "green" : "gray"}
                      onClick={onOpenCustomDosage}
                    >
                      {watchedDosage && !doseChips.includes(watchedDosage) ? `Custom: ${watchedDosage}` : "Custom"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent w="380px">
                    <PopoverArrow />
                    <PopoverBody>
                      <Input
                        ref={customDoseRef}
                        size="sm"
                        placeholder="Type custom dose..."
                        mb={3}
                        value={watchedDosage && !doseChips.includes(watchedDosage) ? watchedDosage : ""}
                        onChange={(e) => setValue("dosage", e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && watchedDosage.trim()) {
                            onCloseCustomDosage();
                          }
                        }}
                      />
                      {Object.entries({
                        dosage_collection: DOSAGE_COLLECTION,
                        simple_collection: SIMPLE_COLLECTION,
                        syrup_collection: SYRUP_COLLECTION,
                      }).map(([key, options]) => (
                        (!isSyrupType && key === 'syrup_collection') ? null : (
                          <Box key={key} mb={3}>
                            <Text fontSize="xs" fontWeight="semibold" color="gray.600" mb={2}>
                              {key.replace(/_/g, " ").toUpperCase()}
                            </Text>
                            <Wrap spacing={2}>
                              {(options as string[]).map(option => (
                                <WrapItem key={option}>
                                  <Button
                                    size="xs"
                                    variant={watchedDosage === option ? "solid" : "outline"}
                                    colorScheme={watchedDosage === option ? "green" : "gray"}
                                    onClick={() => {
                                      setValue("dosage", option);
                                      onCloseCustomDosage();
                                    }}
                                  >
                                    {option}
                                  </Button>
                                </WrapItem>
                              ))}
                            </Wrap>
                          </Box>
                        )
                      ))}
                    </PopoverBody>
                  </PopoverContent>
                </Popover>
              </WrapItem>
            </Wrap>
            {errors.dosage && <Text color="red.500" fontSize="xs" mt={1}>{errors.dosage.message}</Text>}
          </Box>

          <HStack spacing={4}>
            <Box flex="1">
              <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.700">Duration</Text>
              <Wrap spacing={2}>
                {DURATION_OPTIONS.map(dur => (
                  <WrapItem key={dur}>
                    <Button
                      size="sm"
                      variant={watchedDuration === dur ? "solid" : "outline"}
                      colorScheme={watchedDuration === dur ? "green" : "gray"}
                      onClick={() => setValue("duration", dur)}
                    >
                      {dur}
                    </Button>
                  </WrapItem>
                ))}
                <WrapItem>
                  <Popover isOpen={isOpenDurationCustom} onOpen={onOpenDurationCustom} onClose={onCloseDurationCustom} trigger="hover">
                    <PopoverTrigger>
                      <Button
                        size="sm"
                        variant={watchedDuration && !DURATION_OPTIONS.includes(watchedDuration) ? "solid" : "outline"}
                        colorScheme={watchedDuration && !DURATION_OPTIONS.includes(watchedDuration) ? "green" : "gray"}
                        onClick={onOpenDurationCustom}
                      >
                        {watchedDuration && !DURATION_OPTIONS.includes(watchedDuration) ? `Custom: ${watchedDuration}` : "Custom"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent w="280px">
                      <PopoverArrow />
                      <PopoverBody>
                        <Input
                          size="sm"
                          autoFocus
                          placeholder="Enter duration (min 2 characters)"
                          value={watchedDuration && !DURATION_OPTIONS.includes(watchedDuration) ? watchedDuration : ""}
                          onChange={(e) => setValue("duration", e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && watchedDuration?.trim().length >= 2) {
                              onCloseDurationCustom();
                            }
                          }}
                        />
                      </PopoverBody>
                    </PopoverContent>
                  </Popover>
                </WrapItem>
              </Wrap>
            </Box>

            <Box flex="1">
              <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.700">When to take <span style={{ color: "red" }}>*</span></Text>
              <Wrap spacing={2}>
                {WHEN_OPTIONS.map(whenTime => (
                  <WrapItem key={whenTime}>
                    <Button
                      size="sm"
                      variant={watchedWhen === whenTime ? "solid" : "outline"}
                      colorScheme={watchedWhen === whenTime ? "green" : "gray"}
                      onClick={() => setValue("when", whenTime, { shouldValidate: true, shouldDirty: true })}
                    >
                      {whenTime}
                    </Button>
                  </WrapItem>
                ))}
                <WrapItem>
                  <Popover isOpen={isOpenWhenCustom} onOpen={onOpenWhenCustom} onClose={onCloseWhenCustom} trigger="hover">
                    <PopoverTrigger>
                      <Button
                        size="sm"
                        variant={watchedWhen && !WHEN_OPTIONS.includes(watchedWhen) ? "solid" : "outline"}
                        colorScheme={watchedWhen && !WHEN_OPTIONS.includes(watchedWhen) ? "green" : "gray"}
                        onClick={onOpenWhenCustom}
                      >
                        {watchedWhen && !WHEN_OPTIONS.includes(watchedWhen) ? `Custom: ${watchedWhen}` : "Custom"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent w="280px">
                      <PopoverArrow />
                      <PopoverBody>
                        <Input
                          size="sm"
                          autoFocus
                          placeholder="Enter timing (min 2 characters)"
                          value={watchedWhen && !WHEN_OPTIONS.includes(watchedWhen) ? watchedWhen : ""}
                          onChange={(e) => setValue("when", e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && watchedWhen?.trim().length >= 2) {
                              onCloseWhenCustom();
                            }
                          }}
                        />
                      </PopoverBody>
                    </PopoverContent>
                  </Popover>
                </WrapItem>
              </Wrap>
              {errors.when && (
                <Text color="red.500" fontSize="xs" mt={1}>
                  {errors.when.message}
                </Text>
              )}
            </Box>
          </HStack>

          <Box>
            <Text fontSize="sm" fontWeight="medium" mb={2} color="gray.700">Remark (optional)</Text>
            <Input
              placeholder="Additional notes..."
              value={watchedRemark || ""}
              onChange={(e) => setValue("remark", e.target.value)}
            />
          </Box>
        </VStack>
      </Box>

      <Box p={4} borderTop="1px solid" borderColor="gray.200" bg="gray.50">
        <HStack spacing={3} justify="flex-end">
          {editingMedicationIndex === null && (
            <Button
              leftIcon={<Plus size={16} />}
              colorScheme="teal"
              variant="outline"
              onClick={handleAddMoreMedication}
              size="md"
              isDisabled={isSubmittingRef.current}
            >
              Add More
            </Button>
          )}
          <Button
            colorScheme="green"
            onClick={handleSubmit(onSubmitMedication)}
            size="md"
            px={8}
            isDisabled={isSubmittingRef.current}
            isLoading={isSubmittingRef.current}
          >
            {editingMedicationIndex !== null ? 'Update' : 'Save'}
          </Button>
        </HStack>
      </Box>
    </Box>
  );
};

export default MedicationFormPanel;