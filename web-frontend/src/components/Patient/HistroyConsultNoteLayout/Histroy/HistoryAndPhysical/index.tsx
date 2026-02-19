import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormLabel,
  FormErrorMessage,
  Input,
  Textarea,
  Select,
  VStack,
  HStack,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Text,
  Divider,
  Grid,
  GridItem,
  IconButton,
  useToast,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Image,
  Card,
  CardBody,
  Wrap,
  WrapItem,
  Tag,
  TagCloseButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Flex,
  Spinner,
  Center,
} from '@chakra-ui/react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AddIcon, DeleteIcon, } from '@chakra-ui/icons';
import { Plus, X as CloseIcon, Eye, ChevronDown } from 'lucide-react';
import { fetcher } from '@/services/fetcher';
import AsyncSelect from 'react-select/async';
import { useConsultationStore } from '@/stores/consultation-store';
import { MedicationSidePanel } from '../../ConsultNote/MedicationSidePanel';
import {
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
} from '@chakra-ui/react';
import DateInput from '@/components/DateInput';

// Constants
const currentYear = new Date().getFullYear();
const yearOptions = Array.from({ length: 101 }, (_, i) => currentYear - i);
type ConsultationType = 'opd' | 'ipd';
interface HistoryAndPhysicalProps {
  consultation_type?: ConsultationType; // ✅ optional
}
const mockMediaData = [
  { id: 1, file_url: 'https://via.placeholder.com/150/0000FF/808080?text=Medical+Report+1', name: 'Medical Report 1' },
  { id: 2, file_url: 'https://via.placeholder.com/150/FF0000/FFFFFF?text=X-Ray+Scan', name: 'X-Ray Scan' },
  { id: 3, file_url: 'https://via.placeholder.com/150/00FF00/000000?text=Blood+Test', name: 'Blood Test Results' },
  { id: 4, file_url: 'https://via.placeholder.com/150/FFFF00/000000?text=MRI+Scan', name: 'MRI Scan' },
  { id: 5, file_url: 'https://via.placeholder.com/150/FF00FF/FFFFFF?text=Prescription', name: 'Prescription' },
];


// Interfaces
interface VitalsConfig {
  bpMeasured: boolean;
  rbs: boolean;
  spo2: boolean;
  pr: boolean;
  rr: boolean;
  temp: boolean;
  height: boolean;
  weight: boolean;
  bmi: boolean;
}

interface PhysicalExamSection {
  enabled: boolean;
  findings: string[];
}

interface PhysicalExamConfig {
  pulmonary: PhysicalExamSection;
  cardiovascular: PhysicalExamSection;
  neurological: PhysicalExamSection;
  abdominal: PhysicalExamSection;
}

interface Template {
  id: number;
  name: string;
  type: string;
  description: string;
  investigations?: string[];
  medications?: Array<{
    medicineName: string;
    dosage: string;
    duration: string;
    form?: string;
    strength?: string;
  }>;
  advice?: Array<{
    adviceText: string;
  }>;
}

interface SuperTemplate {
  id: number;
  name: string;
  description: string;
  templates: Template[];
}

// Zod Schemas
const activeProblemSchema = z.object({
  chief_complain: z.string().optional(),
  clinical_summary: z.string().optional(),
});

const pastConsultantSchema = z.object({
  name: z.string().optional(),
  since: z.string().optional(),
});

const surgicalHistorySchema = z.object({
  surgery_type_and_body_part: z.string().optional(),
  since: z.string().optional(),
  surgery_perform_at: z.string().optional(),
  media_collection: z.array(z.object({
    media_id: z.number(),
    media_url: z.string(),
  })).optional(),
}).refine((data) => {
  if (data.surgery_type_and_body_part && data.surgery_type_and_body_part.trim() !== '') {
    return data.since && data.since.trim() !== '';
  }
  return true;
}, {
  message: 'Since field is required when surgery type is filled',
  path: ['since'],
});


const allergySourceSchema = z.object({
  allergy_source_name: z.string().optional().refine(val => !val || val.length <= 50, 'Max 50 characters'),
  noted: z.string().optional(),
  reaction: z.string().optional().refine(val => !val || val.length <= 200, 'Max 200 characters'),
  severity: z.string().optional(),
});

const vaccinationHistorySchema = z.object({
  vaccination_name: z.string().optional(),
  year_of_last_dose: z.string().optional(),
  dose_completed: z.number().optional(),
});

const familyDiseaseSchema = z.object({
  disease_name: z.string().min(1, 'Disease name is required').max(50, 'Max 50 characters'),
  relation: z.enum(['mother', 'father', 'daughter', 'son', 'brother'], { message: 'Relation is required' }),
});

const addictionSchema = z.object({
  addiction_type: z.string().min(1, 'Addiction type is required'),
  addiction_type_other: z.string().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'occasionally'], { message: 'Frequency is required' }),
  duration_since: z.string().min(1, 'Duration since is required'),
  quantity: z.string().max(50, 'Max 50 characters').optional(),
}).refine((data) => {
  if (data.addiction_type === 'other') {
    return data.addiction_type_other && data.addiction_type_other.trim() !== '';
  }
  return true;
}, {
  message: 'Please specify other addiction type',
  path: ['addiction_type_other'],
});

const pastRecordSchema = z.object({
  hospital_name: z.string().min(1, 'Hospital name is required').max(50, 'Max 50 characters'),
  reason: z.string().min(1, 'Reason is required').max(200, 'Max 200 characters'),
  date_of_admission: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Format: dd/mm/yyyy'),
  length_of_stay: z.string().max(50, 'Max 50 characters').optional(),
  media_collection: z.array(z.object({
    media_id: z.number(),
    media_url: z.string(),
  })).optional(),
});

const pastConsultationSchema = z.object({
  date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Format: dd/mm/yyyy'),
  hospital_name: z.string().min(1, 'Hospital name is required').max(50, 'Max 50 characters'),
  media_collection: z.array(z.object({
    media_id: z.number(),
    media_url: z.string(),
  })).optional(),
});


const pastInvestigationSchema = z.object({
  date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, 'Format: dd/mm/yyyy'),
  type: z.string().min(1, 'Type is required'),
  type_other: z.string().optional(),
}).refine((data) => {
  if (data.type === 'other') {
    return data.type_other && data.type_other.trim() !== '';
  }
  return true;
}, {
  message: 'Please specify other investigation type',
  path: ['type_other'],
});

// END OF PART 1
// Continue to Part 2 for form schema and component setup
// HistoryAndPhysical.tsx - PART 2 OF 6
// Copy this after Part 1

// Form Schema
const formSchema = z.object({
  active_problems_collection: z.array(activeProblemSchema),
  past_consultant_collection: z.array(pastConsultantSchema),
  default_consultants: z.array(z.object({
    name: z.string(),
    checked: z.boolean(),
    since: z.string().optional(),
  })).optional(),
  surgical_history_collection: z.array(surgicalHistorySchema),
  vaccination_notes: z.object({
    is_allergy: z.boolean(),
    allergy_sources_collection: z.array(allergySourceSchema).optional(),
    vaccination_history_collection: z.array(vaccinationHistorySchema),
  }).refine((data) => {
    if (data.is_allergy) {
      return data.allergy_sources_collection && data.allergy_sources_collection.length > 0;
    }
    return true;
  }, {
    message: 'At least one allergy source is required when allergy is selected',
    path: ['allergy_sources_collection'],
  }),
  current_medications: z.array(z.object({
    medicineName: z.string(),
    form: z.string().optional(),
    strength: z.string().optional(),
    dosage: z.string(),
    duration: z.string(),
    when: z.string().optional(),
    remark: z.string().optional(),
    medication_varient_id: z.number().optional(),
    medication_varient_key: z.string().optional(),
    form_id: z.number().optional(),
    strength_id: z.number().optional(),
    medicine_id: z.number().optional(),
    composition_display: z.string().optional(),
  })),
  management_and_plans: z.object({
    vitals: z.object({
      bloodPressure: z.string().optional(),
      pulseRate: z.string().optional(),
      bloodSugar: z.string().optional(),
      spo2: z.string().optional(),
      temperature: z.string().optional(),
      height: z.string().optional(),
      weight: z.string().optional(),
      respiratoryRate: z.string().optional(),
      bmi: z.string().optional(),
    }).optional(),
    physicalExamination: z.record(
      z.string(),
      z.object({
        findings: z.record(z.string(), z.enum(['normal', 'abnormal'])),
      })
    ).optional(),
    super_template_id: z.number().optional(),
    investigations: z.array(z.object({
      investigationName: z.string(),
    })),
    medications: z.array(z.object({
      medicineName: z.string(),
      form: z.string().optional(),
      strength: z.string().optional(),
      dosage: z.string(),
      duration: z.string(),
      when: z.string().optional(),
      remark: z.string().optional(),
    })),
    advice: z.array(z.object({
      adviceText: z.string(),
    })),
    family_and_addiction_history: z.object({
      is_family_member_have_inherited_disease: z.boolean(),
      family_member_inherited_disease_history_collection: z.array(familyDiseaseSchema).optional(),
      is_addiction: z.boolean(),
      addiction_collection: z.array(addictionSchema).optional(),
    }).refine((data) => {
      if (data.is_family_member_have_inherited_disease) {
        return data.family_member_inherited_disease_history_collection &&
          data.family_member_inherited_disease_history_collection.length > 0;
      }
      return true;
    }, {
      message: 'At least one family disease record is required',
      path: ['family_member_inherited_disease_history_collection'],
    }).refine((data) => {
      if (data.is_addiction) {
        return data.addiction_collection && data.addiction_collection.length > 0;
      }
      return true;
    }, {
      message: 'At least one addiction record is required',
      path: ['addiction_collection'],
    }),
    is_past_record_available: z.boolean(),
    past_record_collection: z.array(pastRecordSchema).optional(),
    is_past_consultation_available: z.boolean(),
    past_consultation_collection: z.array(pastConsultationSchema).optional(),
    is_past_investigation_available: z.boolean(),
    past_investigation_collection: z.array(pastInvestigationSchema).optional(),
  }).refine((data) => {
    if (data.is_past_record_available) {
      return data.past_record_collection && data.past_record_collection.length > 0;
    }
    return true;
  }, {
    message: 'At least one past record is required',
    path: ['past_record_collection'],
  }).refine((data) => {
    if (data.is_past_consultation_available) {
      return data.past_consultation_collection && data.past_consultation_collection.length > 0;
    }
    return true;
  }, {
    message: 'At least one past consultation is required',
    path: ['past_consultation_collection'],
  }).refine((data) => {
    if (data.is_past_investigation_available) {
      return data.past_investigation_collection && data.past_investigation_collection.length > 0;
    }
    return true;
  }, {
    message: 'At least one past investigation is required',
    path: ['past_investigation_collection'],
  }),
});

type FormData = z.infer<typeof formSchema>;

// Main Component
const HistoryAndPhysical: React.FC<HistoryAndPhysicalProps> = ({
  consultation_type = 'opd', // ✅ default
}) => {
  const [tabIndex, setTabIndex] = useState(0);
  const toast = useToast();

  // Get active patient from consultation store
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  // Extract patient IDs from active patient
  const patientId = activePatient?.patientId;
  const appointmentId = activePatient?.id;
  const admissionId = activePatient?.admissionId;
  const [showMedicationPanel, setShowMedicationPanel] = useState(false);
  const [vitalsConfig, setVitalsConfig] = useState<VitalsConfig | null>(null);
  const [physicalExamConfig, setPhysicalExamConfig] = useState<PhysicalExamConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [examFindings, setExamFindings] = useState<Record<string, 'normal' | 'abnormal'>>({});
  const [superTemplates, setSuperTemplates] = useState<SuperTemplate[]>([]);
  const [investigationTemplates, setInvestigationTemplates] = useState<Template[]>([]);
  const [medicationTemplates, setMedicationTemplates] = useState<Template[]>([]);
  const [adviceTemplates, setAdviceTemplates] = useState<Template[]>([]);
  const [newInvestigation, setNewInvestigation] = useState<any>(null);
  const [newAdvice, setNewAdvice] = useState('');

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    defaultValues: {
      active_problems_collection: [{ chief_complain: '', clinical_summary: '' }],
      past_consultant_collection: [],
      default_consultants: [{
        name: '',
        checked: false,
        since: '',
      }],
      surgical_history_collection: [{
        surgery_type_and_body_part: '',
        since: '',
        surgery_perform_at: '',
        media_collection: []
      }],
      vaccination_notes: {
        is_allergy: false,
        allergy_sources_collection: [],
        vaccination_history_collection: [{ vaccination_name: '', year_of_last_dose: '', dose_completed: 1 }],
      },
      current_medications: [],
      management_and_plans: {
        vitals: {
          bloodPressure: '',
          pulseRate: '',
          bloodSugar: '',
          spo2: '',
          temperature: '',
          height: '',
          weight: '',
          respiratoryRate: '',
          bmi: '',
        },
        physicalExamination: {},
        investigations: [],
        medications: [],
        advice: [],
        family_and_addiction_history: {
          is_family_member_have_inherited_disease: false,
          family_member_inherited_disease_history_collection: [],
          is_addiction: false,
          addiction_collection: [],
        },
        is_past_record_available: false,
        past_record_collection: [],
        is_past_consultation_available: false,
        past_consultation_collection: [],
        is_past_investigation_available: false,
        past_investigation_collection: [],
      },
    },
  });

  const watchIsAllergy = watch('vaccination_notes.is_allergy');
  const watchIsFamilyDisease = watch('management_and_plans.family_and_addiction_history.is_family_member_have_inherited_disease');
  const watchIsAddiction = watch('management_and_plans.family_and_addiction_history.is_addiction');
  const watchIsPastRecord = watch('management_and_plans.is_past_record_available');
  const watchIsPastConsultation = watch('management_and_plans.is_past_consultation_available');
  const watchIsPastInvestigation = watch('management_and_plans.is_past_investigation_available');
  const currentMedications = watch('current_medications');
  const managementMedications = watch('management_and_plans.medications');

  // END OF PART 2
  // Continue to Part 3 for useEffect and helper functions

  // HistoryAndPhysical.tsx - PART 3 OF 6
  // Copy this after Part 2

  // Fetch configurations and existing data on mount
  useEffect(() => {
    fetchConfigs();
    if (patientId) {
      fetchExistingData();
    }
  }, [activePatient?.patientId, activePatient?.id, activePatient?.admissionId]);

  const fetchExistingData = async () => {
    if (!patientId) return;

    try {
      const response = await fetcher(
        { path: '/user/get-history-physical' },
        {
          json: {
            patientId,
            appointmentId: appointmentId || null,
            admissionId: admissionId || null,
          },
        }
      );

      if (response && response.success && response.data && response.data.handp) {
        const handpData = response.data.handp;

        console.log('Loading existing H&P data:', handpData);

        // Populate form with existing data
        Object.keys(handpData).forEach((key) => {
          setValue(key as any, handpData[key], { shouldValidate: false, shouldDirty: false });
        });

        toast({
          title: 'Data Loaded',
          description: 'Existing History and Physical data loaded successfully.',
          status: 'info',
          duration: 2000,
          isClosable: true,
        });
      }
    } catch (error: any) {
      console.error('Error fetching existing H&P data:', error);
      // Don't show error toast as it's okay if no data exists yet
    }
  };

  const fetchConfigs = async () => {
    try {
      setIsLoading(true);

      const vitalsRes = await fetcher({ path: '/vitals/get' });
      if (vitalsRes) {
        setVitalsConfig(vitalsRes);
      }

      const physicalExamRes = await fetcher(
        { path: '/physical-examination/get' },
        { json: { userId: 1 } }
      );
      if (physicalExamRes?.access) {
        setPhysicalExamConfig(physicalExamRes.access);
      }

      const superTemplatesRes = await fetcher({ path: '/super-templates/list' });
      if (superTemplatesRes) {
        setSuperTemplates(superTemplatesRes);
      }

      const [invResponse, medResponse, advResponse] = await Promise.all([
        fetcher({ path: '/templates/get-by-type' }, { json: { type: 'INVESTIGATION' } }),
        fetcher({ path: '/templates/get-by-type' }, { json: { type: 'MEDICATION' } }),
        fetcher({ path: '/templates/get-by-type' }, { json: { type: 'ADVICE' } }),
      ]);

      if (invResponse) setInvestigationTemplates(invResponse);
      if (medResponse) setMedicationTemplates(medResponse);
      if (advResponse) setAdviceTemplates(advResponse);
    } catch (error) {
      console.error('Error fetching configs:', error);
      toast({
        title: 'Error',
        description: 'Failed to load configuration',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadInvestigations = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: '/user/investigations' },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data;
      }
      return [];
    } catch (error) {
      console.error('Error fetching investigations:', error);
      return [];
    }
  };

  const loadMedicines = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: '/user/medicines' },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data;
      }
      return [];
    } catch (error) {
      console.error('Error fetching medicines:', error);
      return [];
    }
  };

  const getActiveVitals = () => {
    if (!vitalsConfig) return [];

    const vitalMappings = [
      { key: 'bpMeasured', label: 'Blood Pressure', field: 'bloodPressure', placeholder: 'mm/Hg', unit: 'mm/Hg' },
      { key: 'pr', label: 'Pulse Rate', field: 'pulseRate', placeholder: 'bpm', unit: 'bpm' },
      { key: 'rbs', label: 'Blood Sugar', field: 'bloodSugar', placeholder: 'mg/dL', unit: 'mg/dL' },
      { key: 'spo2', label: 'SpO₂', field: 'spo2', placeholder: '%', unit: '%' },
      { key: 'temp', label: 'Temperature', field: 'temperature', placeholder: '°F', unit: '°F' },
      { key: 'height', label: 'Height', field: 'height', placeholder: 'cm', unit: 'cm' },
      { key: 'weight', label: 'Weight', field: 'weight', placeholder: 'kg', unit: 'kg' },
      { key: 'rr', label: 'Resp. Rate', field: 'respiratoryRate', placeholder: '/min', unit: '/min' },
      { key: 'bmi', label: 'BMI', field: 'bmi', placeholder: 'kg/m²', unit: 'kg/m²' },
    ];

    return vitalMappings.filter((vital) => vitalsConfig[vital.key as keyof VitalsConfig]);
  };

  const getActivePhysicalExams = () => {
    if (!physicalExamConfig) return [];


    return Object.entries(physicalExamConfig)
      .filter(([_, data]) => data.enabled)
      .map(([key, data]) => ({
        id: key,
        label: data?.label,
        findings: data.findings,
      }));
  };

  const activeVitals = getActiveVitals();
  const activePhysicalExams = getActivePhysicalExams();

  const handleSuperTemplateSelect = async (templateId: number) => {
    try {
      const response = await fetcher(
        { path: '/super-templates/detail' },
        { json: { id: templateId } }
      );
      if (response) {
        setValue('management_and_plans.super_template_id', templateId);
        setValue('management_and_plans.investigations', [
          ...watch('management_and_plans.investigations'),
          ...(response.investigations?.map((t: any) => t.investigations).flat() || []),
        ]);
        setValue('management_and_plans.medications', [
          ...watch('management_and_plans.medications'),
          ...(response.medications?.map((t: any) => t.medications).flat() || []),
        ]);
        setValue('management_and_plans.advice', [
          ...watch('management_and_plans.advice'),
          ...(response.advice?.map((t: any) => t.advice).flat() || []),
        ]);
        toast({
          title: 'Template Applied',
          description: 'Super template has been applied successfully',
          status: 'success',
          duration: 2000,
        });
      }
    } catch (error) {
      console.error('Error loading super template:', error);
      toast({
        title: 'Error',
        description: 'Failed to load template',
        status: 'error',
        duration: 3000,
      });
    }
  };

  const handleTemplateSelect = async (templateId: number, type: string) => {
    try {
      const response = await fetcher(
        { path: '/templates/view' },
        { json: { id: templateId } }
      );
      if (response) {
        if (type === 'INVESTIGATION') {
          setValue('management_and_plans.investigations', [
            ...watch('management_and_plans.investigations'),
            ...(response.investigations || []),
          ]);
        } else if (type === 'MEDICATION') {
          const medicationsWithWhen = (response.medications || []).map((med: any) => ({
            ...med,
            when: med.when || '',
          }));
          setValue('management_and_plans.medications', [
            ...watch('management_and_plans.medications'),
            ...medicationsWithWhen,
          ]);
        } else if (type === 'ADVICE') {
          setValue('management_and_plans.advice', [
            ...watch('management_and_plans.advice'),
            ...(response.advice || []),
          ]);
        }
        toast({
          title: 'Template Applied',
          status: 'success',
          duration: 2000,
        });
      }
    } catch (error) {
      console.error('Error loading template:', error);
      toast({
        title: 'Error',
        description: 'Failed to load template',
        status: 'error',
        duration: 3000,
      });
    }
  };

  const handleOpenMedicationPanel = () => {
    setShowMedicationPanel(true);
  };

  const handleCloseMedicationPanel = () => {
    setShowMedicationPanel(false);
  };

  const handleMedicationsChange = (newMedications: any[]) => {
    console.log('newMedicationsdsddddddddddds', newMedications)
    if (tabIndex === 4) {
      setValue('current_medications', newMedications);
    } else if (tabIndex === 5) {
      setValue('management_and_plans.medications', newMedications);
    }
  };

  const handleAddAdvice = () => {
    if (newAdvice.trim()) {
      setValue('management_and_plans.advice', [
        ...watch('management_and_plans.advice'),
        { adviceText: newAdvice },
      ]);
      setNewAdvice('');
    }
  };

  const toggleExamFinding = (sectionId: string, finding: string) => {
    setExamFindings((prev) => {
      const findingKey = `${sectionId}-${finding}`;
      const currentStatus = prev[findingKey];

      let newStatus: 'normal' | 'abnormal' | undefined;
      if (!currentStatus) {
        newStatus = 'normal';
      } else if (currentStatus === 'normal') {
        newStatus = 'abnormal';
      } else {
        newStatus = undefined;
      }

      const newFindings = { ...prev };
      if (newStatus) {
        newFindings[findingKey] = newStatus;
      } else {
        delete newFindings[findingKey];
      }

      return newFindings;
    });
  };

  const setExamFindingStatus = (sectionId: string, finding: string, status: 'normal' | 'abnormal') => {
    setExamFindings((prev) => ({
      ...prev,
      [`${sectionId}-${finding}`]: status,
    }));
  };

  const onSave = async (data: FormData) => {
    console.log('onSave called with data:', data);

    if (!patientId) {
      toast({
        title: 'Error',
        description: 'Patient ID is required to save data.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSaving(true);

    try {
      // Filter only checked consultants
      const filteredData = {
        ...data,
        default_consultants:
          data?.default_consultants?.filter((consultant) => consultant.checked) || [],
      };

      // ✅ 2) Build payload conditionally
      const payload: any = {
        patientId,
        handp: filteredData,
      };

      if (consultation_type === 'opd') {
        // OPD -> send appointmentId only, DO NOT send admissionId
        payload.appointmentId = appointmentId || null;
      } else {
        // IPD -> send admissionId only, DO NOT send appointmentId
        payload.admissionId = admissionId || null;
      }

      console.log('Sending data to API:', filteredData);
      console.log('consultation_type:', consultation_type);
      console.log('Sending payload:', payload);

      const response = await fetcher(
        { path: '/user/save-history-physical' },
        { json: payload }
      );

      console.log('API response:', response);

      if (response?.success) {
        toast({
          title: 'Data Saved',
          description: 'Your History and Physical data has been saved successfully.',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
      } else {
        throw new Error(response?.message || 'Failed to save data');
      }
    } catch (error: any) {
      console.error('Error saving H&P data:', error);
      toast({
        title: 'Save Failed',
        description: error.message || 'Failed to save data. Please try again.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    if (!patientId) {
      toast({
        title: 'Error',
        description: 'Patient ID is required to submit data.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSaving(true);

    try {
      // Filter only checked consultants
      const filteredData = {
        ...data,
        default_consultants:
          data?.default_consultants?.filter((consultant) => consultant.checked) || [],
      };

      // ✅ 3) Build payload conditionally
      const payload: any = {
        patientId,
        handp: filteredData,
      };

      if (consultation_type === 'opd') {
        payload.appointmentId = appointmentId || null; // ✅ only OPD
      } else {
        payload.admissionId = admissionId || null; // ✅ only IPD
      }

      console.log('onSubmitSending data to API:', filteredData);
      console.log('consultation_type:', consultation_type);
      console.log('onSubmitSending payload:', payload);

      const response = await fetcher(
        { path: '/user/save-history-physical' },
        { json: payload }
      );

      if (response?.success) {
        toast({
          title: 'Form Submitted',
          description: 'Your History and Physical has been submitted successfully.',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
      } else {
        throw new Error(response?.message || 'Failed to submit data');
      }
    } catch (error: any) {
      console.error('Error submitting H&P data:', error);
      toast({
        title: 'Submit Failed',
        description: error.message || 'Failed to submit data. Please try again.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleNext = () => {
    if (tabIndex < 5) {
      setTabIndex(tabIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (tabIndex > 0) {
      setTabIndex(tabIndex - 1);
    }
  };

  console.log('History and pannelss save errors', errors)
  if (isLoading) {
    return (
      <Box maxW="1200px" mx="auto">
        <Center h="400px">
          <Spinner size="xl" color="teal.500" />
        </Center>
      </Box>
    );
  }

  return (
    <Box maxW="1200px" mx="auto" overflowY="auto" overflowX="hidden" position="relative" flexShrink={0}>
      <form onSubmit={handleSubmit(onSubmit)}> {/* Add form wrapper */}
        <Flex height="100%" position="relative">
          <Box flex={'1'} transition="all 0.3s">
            <Tabs index={tabIndex} onChange={setTabIndex} variant="enclosed" colorScheme="blue">
              <TabList
                gap={1}
                display="flex"
                flexWrap="nowrap"
                overflow="hidden"
                overflowX="auto"
                css={{
                  scrollbarWidth: 'thin',
                  scrollbarColor: 'transparent transparent',
                  '&:hover': {
                    scrollbarColor: '#b0b0b0 transparent',
                  },
                  '&::-webkit-scrollbar': {
                    height: '1px',
                  },
                  '&::-webkit-scrollbar-thumb': {
                    backgroundColor: 'transparent',
                  },
                  '&:hover::-webkit-scrollbar-thumb': {
                    backgroundColor: '#b0b0b0',
                  },
                }}
              >
                <Tab fontWeight="bold" padding={1} fontSize="12px !important">Active Problems</Tab>
                <Tab fontWeight="bold" padding={1} fontSize="12px !important">Past Consultant</Tab>
                <Tab fontWeight="bold" padding={1} fontSize="12px !important">Surgical History</Tab>
                <Tab fontWeight="bold" padding={1} fontSize="12px !important">Vaccination Notes</Tab>
                <Tab fontWeight="bold" padding={1} fontSize="12px !important">Current Medication</Tab>
                <Tab fontWeight="bold" padding={1} fontSize="12px !important">Management & Plans</Tab>
              </TabList>

              <TabPanels>
                {/* Tab 1: Active Problems */}
                <TabPanel p={2}>
                  <ActiveProblemsTab control={control} errors={errors} consultation_type={consultation_type} />
                  <HStack spacing={2} mt={2}>
                    <Button
                      size="sm"
                      colorScheme="blue"
                      onClick={() => {
                        console.log('Save button clicked - Tab 1');
                        handleSubmit(onSave)();
                      }}
                      isLoading={isSaving}
                    >
                      Save
                    </Button>
                    <Button size="sm" colorScheme="green" onClick={handleNext}>Next</Button>
                  </HStack>
                </TabPanel>

                {/* Tab 2: Past Consultant */}
                <TabPanel p={2}>
                  <PastConsultantTab control={control} errors={errors} watch={watch} />
                  <HStack spacing={2} mt={2}>
                    <Button size="sm" colorScheme="blue" onClick={handleSubmit(onSave)} isLoading={isSaving}>Save</Button>
                    <Button size="sm" onClick={handlePrevious}>Previous</Button>
                    <Button size="sm" colorScheme="green" onClick={handleNext}>Next</Button>
                  </HStack>
                </TabPanel>

                {/* Tab 3: Surgical History */}
                <TabPanel p={2}>
                  <SurgicalHistoryTab control={control} errors={errors} watch={watch} setValue={setValue} />
                  <HStack spacing={2} mt={2}>
                    <Button size="sm" colorScheme="blue" onClick={handleSubmit(onSave)} isLoading={isSaving}>Save</Button>
                    <Button size="sm" onClick={handlePrevious}>Previous</Button>
                    <Button size="sm" colorScheme="green" onClick={handleNext}>Next</Button>
                  </HStack>
                </TabPanel>

                {/* Tab 4: Vaccination Notes */}
                <TabPanel p={2}>
                  <VaccinationNotesTab control={control} errors={errors} watchIsAllergy={watchIsAllergy} />
                  <HStack spacing={2} mt={2}>
                    <Button size="sm" colorScheme="blue" onClick={handleSubmit(onSave)} isLoading={isSaving}>Save</Button>
                    <Button size="sm" onClick={handlePrevious}>Previous</Button>
                    <Button size="sm" colorScheme="green" onClick={handleNext}>Next</Button>
                  </HStack>
                </TabPanel>

                {/* Tab 5: Current Medication - UPDATED */}
                <TabPanel p={2}>
                  <VStack spacing={3} align="stretch">
                    <Flex justify="space-between" align="center">
                      <Text fontSize="sm" fontWeight="bold" color="gray.700">Current Medications</Text>
                      <Button
                        size="sm"
                        colorScheme="teal"
                        leftIcon={<Plus size={14} />}
                        onClick={handleOpenMedicationPanel}
                      >
                        Add Medicine
                      </Button>
                    </Flex>

                    {currentMedications.length > 0 ? (
                      <VStack spacing={2} align="stretch">
                        {currentMedications.map((medication, index) => (
                          <Card key={index} size="sm">
                            <CardBody p={2}>
                              <Flex justify="space-between" align="center">
                                <VStack spacing={0} align="flex-start">
                                  <Text fontSize="sm" fontWeight="medium">
                                    {medication.medicineName}
                                    {medication.form && ` (${medication.form})`}
                                    {medication.strength && ` - ${medication.strength}`}
                                  </Text>
                                  <Text fontSize="xs" color="gray.600">
                                    {medication.dosage} | Duration: {medication.duration}
                                    {medication.when && ` | ${medication.when}`}
                                  </Text>
                                  {medication.remark && (
                                    <Text fontSize="xs" color="gray.500" fontWeight="bold">
                                      Note: {medication.remark}
                                    </Text>
                                  )}
                                </VStack>
                                <IconButton
                                  size="xs"
                                  icon={<CloseIcon size={14} />}
                                  aria-label="Remove medication"
                                  variant="ghost"
                                  onClick={() => {
                                    const newMeds = currentMedications.filter((_, i) => i !== index);
                                    setValue('current_medications', newMeds);
                                  }}
                                />
                              </Flex>
                            </CardBody>
                          </Card>
                        ))}
                      </VStack>
                    ) : (
                      <Card>
                        <CardBody>
                          <Flex
                            direction="column"
                            align="center"
                            justify="center"
                            p={4}
                            borderWidth={2}
                            borderStyle="dashed"
                            borderColor="gray.300"
                            borderRadius="md"
                          >
                            <Text fontSize="sm" color="gray.500" textAlign="center">
                              No medications added yet
                            </Text>
                            <Text fontSize="xs" color="gray.400" mt={1}>
                              Click "Add Medicine" to get started
                            </Text>
                          </Flex>
                        </CardBody>
                      </Card>
                    )}
                  </VStack>
                  <HStack spacing={2} mt={2}>
                    <Button size="sm" colorScheme="blue" onClick={handleSubmit(onSave)} isLoading={isSaving}>Save</Button>
                    <Button size="sm" onClick={handlePrevious}>Previous</Button>
                    <Button size="sm" colorScheme="green" onClick={handleNext}>Next</Button>
                  </HStack>
                </TabPanel>


                {/* Tab 6: Management & Plans - COMPLETELY UPDATED */}
                <TabPanel p={2}>
                  <VStack spacing={4} align="stretch">
                    {/* Super Template Selection */}

                    <ManagementPlansTab
                      control={control}
                      errors={errors}
                      watch={watch}
                      setValue={setValue}
                      watchIsFamilyDisease={watchIsFamilyDisease}
                      watchIsAddiction={watchIsAddiction}
                      watchIsPastRecord={watchIsPastRecord}
                      watchIsPastConsultation={watchIsPastConsultation}
                      watchIsPastInvestigation={watchIsPastInvestigation}
                    />

                    {/* Vitals Section */}
                    {activeVitals.length > 0 && (
                      <Card>
                        <CardBody p={3}>
                          <Text fontWeight="bold" color="gray.700" mb={3} fontSize="sm">
                            Vital Signs
                          </Text>
                          <Grid templateColumns="repeat(3, 1fr)" gap={3}>
                            {activeVitals.map((vital) => (
                              <GridItem key={vital.field}>
                                <Controller
                                  name={`management_and_plans.vitals.${vital.field}` as any}
                                  control={control}
                                  render={({ field }) => (
                                    <FormControl>
                                      <FormLabel fontSize="xs" mb={1}>
                                        {vital.label}
                                      </FormLabel>
                                      <Input {...field} placeholder={vital.placeholder} size="sm" fontSize="xs" />
                                    </FormControl>
                                  )}
                                />
                              </GridItem>
                            ))}
                          </Grid>
                        </CardBody>
                      </Card>
                    )}

                    {/* Physical Examination Section */}
                    {activePhysicalExams.length > 0 && (
                      <Card>
                        <CardBody p={3}>
                          <Text fontWeight="bold" color="gray.700" mb={2} fontSize="sm">
                            Physical Examination
                          </Text>
                          <Text fontSize="xs" color="gray.600" mb={3}>
                            Click to cycle: unset → normal (green) → abnormal (red)
                          </Text>
                          <VStack align="stretch" spacing={3}>
                            {activePhysicalExams.map((section) => (
                              <Box
                                key={section.id}
                                bg="gray.50"
                                p={2}
                                borderRadius="md"
                                borderWidth={1}
                                borderColor="gray.200"
                              >
                                <Text fontWeight="semibold" fontSize="xs" color="teal.600" mb={2}>
                                  {section.label}
                                </Text>
                                <Wrap spacing={2}>
                                  {section.findings.map((finding: string) => {
                                    const findingKey = `${section.id}-${finding}`;
                                    const status = examFindings[findingKey];

                                    let colorScheme = 'gray';
                                    let variant = 'outline';
                                    let bgColor = 'white';

                                    if (status === 'normal') {
                                      colorScheme = 'green';
                                      bgColor = 'green.50';
                                    } else if (status === 'abnormal') {
                                      colorScheme = 'red';
                                      bgColor = 'red.50';
                                    }

                                    return (
                                      <WrapItem key={finding}>
                                        <Box position="relative" role="group">
                                          <Button
                                            size="xs"
                                            fontSize="10px"
                                            colorScheme={colorScheme}
                                            variant={variant}
                                            bg={status ? bgColor : 'white'}
                                            onClick={() => toggleExamFinding(section.id, finding)}
                                            minW="60px"
                                          >
                                            {finding}
                                          </Button>
                                          <Box
                                            position="absolute"
                                            top="0"
                                            left="0"
                                            width="100%"
                                            height="100%"
                                            opacity={0}
                                            _groupHover={{ opacity: 0.5 }}
                                            transition="opacity 0.2s"
                                            zIndex={2}
                                            display="flex"
                                            borderRadius="md"
                                            overflow="hidden"
                                          >
                                            <Box
                                              flex="1"
                                              bg="green.400"
                                              cursor="pointer"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setExamFindingStatus(section.id, finding, 'normal');
                                              }}
                                              _hover={{ bg: 'green.500' }}
                                            />
                                            <Box
                                              flex="1"
                                              bg="red.400"
                                              cursor="pointer"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setExamFindingStatus(section.id, finding, 'abnormal');
                                              }}
                                              _hover={{ bg: 'red.500' }}
                                            />
                                          </Box>
                                        </Box>
                                      </WrapItem>
                                    );
                                  })}
                                </Wrap>
                              </Box>
                            ))}
                          </VStack>
                        </CardBody>
                      </Card>
                    )}
                    <Card>
                      <CardBody p={3}>
                        <Flex justify="space-between" align="center" mb={3}>
                          <Text fontWeight="bold" fontSize="sm" color="blue.600">
                            Investigations
                          </Text>
                          <HStack spacing={2}>
                            <Menu>
                              <MenuButton as={Button} size="xs" colorScheme="blue" variant="outline">
                                Add Template
                              </MenuButton>
                              <MenuList>
                                {investigationTemplates.map((template) => (
                                  <MenuItem
                                    key={template.id}
                                    onClick={() => handleTemplateSelect(template.id, 'INVESTIGATION')}
                                  >
                                    {template.name}
                                  </MenuItem>
                                ))}
                              </MenuList>
                            </Menu>
                            <Menu>
                              <MenuButton
                                as={Button}
                                rightIcon={<ChevronDown size={14} />}
                                colorScheme="teal"
                                size="xs"
                              >
                                Select Super Template
                              </MenuButton>
                              <MenuList>
                                {superTemplates.map((template) => (
                                  <MenuItem key={template.id} onClick={() => handleSuperTemplateSelect(template.id)}>
                                    {template.name}
                                  </MenuItem>
                                ))}
                              </MenuList>
                            </Menu>
                          </HStack>
                        </Flex>

                        <Box mb={3}>
                          <Wrap spacing={2}>
                            {watch('management_and_plans.investigations').map((investigation, index) => (
                              <WrapItem key={index}>
                                <Tag size="sm" colorScheme="blue" variant="subtle">
                                  {investigation.investigationName}
                                  <TagCloseButton
                                    onClick={() => {
                                      const newInvestigations = watch('management_and_plans.investigations').filter(
                                        (_, i) => i !== index
                                      );
                                      setValue('management_and_plans.investigations', newInvestigations);
                                    }}
                                  />
                                </Tag>
                              </WrapItem>
                            ))}
                          </Wrap>
                        </Box>

                        <AsyncSelect
                          placeholder="Type to search investigations..."
                          loadOptions={loadInvestigations}
                          onChange={(selectedOption: any) => {
                            if (selectedOption?.label) {
                              setValue('management_and_plans.investigations', [
                                ...watch('management_and_plans.investigations'),
                                { investigationName: selectedOption.label },
                              ]);
                            }
                          }}
                          value={newInvestigation}
                          isClearable
                          cacheOptions
                          defaultOptions
                          styles={{
                            control: (base) => ({
                              ...base,
                              minHeight: '32px',
                              fontSize: '14px',
                            }),
                          }}
                        />
                      </CardBody>
                    </Card>


                    {/* Advice Section */}
                    <Card>
                      <CardBody p={3}>
                        <Flex justify="space-between" align="center" mb={3}>
                          <Text fontWeight="bold" fontSize="sm" color="purple.600">
                            Advice
                          </Text>
                          <Menu>
                            <MenuButton as={Button} size="xs" colorScheme="purple" variant="outline">
                              Add Template
                            </MenuButton>
                            <MenuList>
                              {adviceTemplates.map((template) => (
                                <MenuItem
                                  key={template.id}
                                  onClick={() => handleTemplateSelect(template.id, 'ADVICE')}
                                >
                                  {template.name}
                                </MenuItem>
                              ))}
                            </MenuList>
                          </Menu>
                        </Flex>

                        <Box mb={3}>
                          <Wrap spacing={2}>
                            {watch('management_and_plans.advice').map((advice, index) => (
                              <WrapItem key={index}>
                                <Tag size="sm" colorScheme="purple" variant="subtle">
                                  {advice.adviceText}
                                  <TagCloseButton
                                    onClick={() => {
                                      const newAdvice = watch('management_and_plans.advice').filter(
                                        (_, i) => i !== index
                                      );
                                      setValue('management_and_plans.advice', newAdvice);
                                    }}
                                  />
                                </Tag>
                              </WrapItem>
                            ))}
                          </Wrap>
                        </Box>

                        <Textarea
                          size="sm"
                          placeholder="Type advice and press Enter to add..."
                          value={newAdvice}
                          onChange={(e) => setNewAdvice(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleAddAdvice();
                            }
                          }}
                          rows={2}
                        />
                      </CardBody>
                    </Card>


                  </VStack>

                  <HStack spacing={2} mt={4}>
                    <Button size="sm" colorScheme="blue" onClick={handleSubmit(onSave)} isLoading={isSaving}>
                      Save
                    </Button>
                    <Button size="sm" onClick={handlePrevious} isDisabled={isSaving}>
                      Previous
                    </Button>
                    <Button size="sm" colorScheme="green" type="submit" isLoading={isSaving}>
                      Submit
                    </Button>
                  </HStack>
                </TabPanel>


              </TabPanels>
            </Tabs>
          </Box>

          {/* Medication Side Panel */}
          {showMedicationPanel && (
            <Drawer
              isOpen={showMedicationPanel}
              placement="right"
              onClose={handleCloseMedicationPanel}
              size="md" // or "lg" for larger drawer
            >
              <DrawerOverlay bg="transparent" backdropFilter="none" />
              <DrawerContent>
                <DrawerBody p={0}>
                  <MedicationSidePanel
                    isVisible={showMedicationPanel}
                    width="100%"
                    isResizing={false}
                    medications={tabIndex === 4 ? currentMedications : managementMedications}
                    onMedicationsChange={handleMedicationsChange}
                    loadMedicines={loadMedicines}
                    onClose={handleCloseMedicationPanel}
                  />
                </DrawerBody>
              </DrawerContent>
            </Drawer>
          )}
        </Flex>
      </form>
    </Box>
  );
};

// END OF PART 4
// Continue to Part 5 for Tab 6 (Management & Plans)


// Media Selector Component
const MediaSelector: React.FC<{
  selectedMedia?: Array<{ media_id: number; media_url: string }>;
  onSelect: (media: Array<{ media_id: number; media_url: string }>) => void;
}> = ({ selectedMedia = [], onSelect }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [tempSelected, setTempSelected] = useState<Array<{ media_id: number; media_url: string }>>(selectedMedia);

  useEffect(() => {
    setTempSelected(selectedMedia);
  }, [selectedMedia]);

  const toggleMedia = (id: number, url: string) => {
    const exists = tempSelected.find(m => m.media_id === id);
    if (exists) {
      setTempSelected(tempSelected.filter(m => m.media_id !== id));
    } else {
      setTempSelected([...tempSelected, { media_id: id, media_url: url }]);
    }
  };

  const handleDone = () => {
    onSelect(tempSelected);
    onClose();
  };

  return (
    <>
      <VStack align="" spacing={1}>
        {selectedMedia.length > 0 && (
          <Wrap spacing={1}>
            {selectedMedia.map((media) => (
              <WrapItem key={media.media_id}>
                <Box position="relative">
                  <Image src={media.media_url} alt="Selected" boxSize="40px" objectFit="cover" borderRadius="md" />
                  <IconButton
                    icon={<CloseIcon size={10} />}
                    size="xs"
                    position="absolute"
                    top="-5px"
                    right="-5px"
                    borderRadius="full"
                    colorScheme="red"
                    aria-label="Remove"
                    onClick={() => onSelect(selectedMedia.filter(m => m.media_id !== media.media_id))}
                  />
                </Box>
              </WrapItem>
            ))}
          </Wrap>
        )}
        <Button size="xs" onClick={onOpen} variant="outline">
          {selectedMedia.length > 0 ? 'Manage Media' : 'Select Media'}
        </Button>
      </VStack>

      <Modal isOpen={isOpen} onClose={onClose} size="xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader fontSize="md">Select Media (Multiple)</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={4}>
            <Grid templateColumns="repeat(3, 1fr)" gap={2}>
              {mockMediaData.map((media) => {
                const isSelected = tempSelected.find(m => m.media_id === media.id);
                return (
                  <Box
                    key={media.id}
                    p={2}
                    borderWidth="2px"
                    borderRadius="md"
                    cursor="pointer"
                    bg={isSelected ? 'blue.50' : 'white'}
                    borderColor={isSelected ? 'blue.500' : 'gray.200'}
                    onClick={() => toggleMedia(media.id, media.file_url)}
                    _hover={{ bg: 'gray.50' }}
                  >
                    <Image src={media.file_url} alt={media.name} w="100%" h="100px" objectFit="cover" borderRadius="md" />
                    <Text fontSize="xs" mt={1} noOfLines={1}>{media.name}</Text>
                    {isSelected && (
                      <Text fontSize="xs" color="blue.600" fontWeight="bold">✓ Selected</Text>
                    )}
                  </Box>
                );
              })}
            </Grid>
            <Button colorScheme="blue" size="sm" mt={4} onClick={handleDone} width="full">
              Done
            </Button>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
};


// Active Problems Tab Component
const ActiveProblemsTab: React.FC<any> = ({ control, errors, consultation_type }) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'active_problems_collection',
  });

  return (
    <VStack spacing={1.5} align="stretch">
      <Text fontSize="md" fontWeight="bold" color="gray.700" mb={1}>
        Active Problems
      </Text>
      {fields.map((field, index) => (
        <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50">
          <HStack justify="space-between" mb={1}>
            <Text fontSize="xs" mb={1} fontWeight="bold">Problem #{index + 1}</Text>
            {fields.length > 1 && (
              <IconButton
                icon={<DeleteIcon />}
                size="xs"
                colorScheme="red"
                aria-label="Remove"
                onClick={() => remove(index)}
              />
            )}
          </HStack>

          <Controller
            name={`active_problems_collection.${index}.chief_complain`}
            control={control}
            render={({ field }) => (
              <FormControl isInvalid={!!errors.active_problems_collection?.[index]?.chief_complain} mb={1}>
                <FormLabel fontSize="xs" mb={0.5}>Chief Complain</FormLabel>
                <Textarea {...field} rows={3} size="sm" />
                <FormErrorMessage fontSize="xs">
                  {errors.active_problems_collection?.[index]?.chief_complain?.message}
                </FormErrorMessage>
              </FormControl>
            )}
          />

          <Controller
            name={`active_problems_collection.${index}.clinical_summary`}
            control={control}
            render={({ field }) => (
              <FormControl isInvalid={!!errors.active_problems_collection?.[index]?.clinical_summary}>
                <FormLabel fontSize="xs" mb={0.5}>Provisional Diagnosis  or  Clinical Summary </FormLabel>
                <Textarea {...field} rows={3} size="sm" />
                <FormErrorMessage fontSize="xs">
                  {errors.active_problems_collection?.[index]?.clinical_summary?.message}
                </FormErrorMessage>
              </FormControl>
            )}
          />
        </Box>
      ))}
      {consultation_type !== 'ipd' &&
        <Button
          leftIcon={<AddIcon />}
          size="sm"
          variant="outline"
          onClick={() => append({ chief_complain: '', clinical_summary: '' })}
        >
          Add Problem
        </Button>
      }
    </VStack>
  );
};

// Past Consultant Tab Component
const PastConsultantTab: React.FC<any> = ({ control, errors, watch }) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'past_consultant_collection',
  });

  React.useEffect(() => {
    if (fields.length === 0) {
      append({ name: '', since: '' });
    }
  }, [fields.length, append]);

  return (
    <VStack spacing={1.5} align="stretch">
      <Text fontSize="sm" mb={1} fontWeight="bold" color="gray.700">
        Past Consultants
      </Text>

      <Box>
        {fields.map((field, index) => (
          <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" mb={1} fontWeight="bold">
                Consultant #{index + 1}
              </Text>

              <IconButton
                icon={<DeleteIcon />}
                size="xs"
                colorScheme="red"
                aria-label="Remove"
                onClick={() => remove(index)}
                isDisabled={fields.length === 1} // prevents removing last default row
              />
            </HStack>

            <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
              <GridItem>
                <Controller
                  name={`past_consultant_collection.${index}.name`}
                  control={control}
                  render={({ field }) => (
                    <FormControl isInvalid={!!errors.past_consultant_collection?.[index]?.name}>
                      <FormLabel fontSize="xs" mb={0.5}>Name</FormLabel>
                      <Input {...field} size="sm" />
                      <FormErrorMessage fontSize="xs">
                        {errors.past_consultant_collection?.[index]?.name?.message}
                      </FormErrorMessage>
                    </FormControl>
                  )}
                />
              </GridItem>

              <GridItem>
                <Controller
                  name={`past_consultant_collection.${index}.since`}
                  control={control}
                  render={({ field }) => (
                    <FormControl isInvalid={!!errors.past_consultant_collection?.[index]?.since}>
                      <FormLabel fontSize="xs" mb={0.5}>Since (Year)</FormLabel>
                      <Select {...field} placeholder="Select year" size="sm">
                        {yearOptions.map((year) => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </Select>
                      <FormErrorMessage fontSize="xs">
                        {errors.past_consultant_collection?.[index]?.since?.message}
                      </FormErrorMessage>
                    </FormControl>
                  )}
                />
              </GridItem>
            </Grid>
          </Box>
        ))}

        <Button
          leftIcon={<AddIcon />}
          size="sm"
          variant="outline"
          onClick={() => append({ name: '', since: '' })}
        >
          Add Custom Consultant
        </Button>
      </Box>
    </VStack>
  );
};


// Surgical History Tab Component
const SurgicalHistoryTab: React.FC<any> = ({ control, errors, watch, setValue }) => {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'surgical_history_collection',
  });

  return (
    <VStack spacing={1.5} align="stretch">
      <Text fontSize="sm" mb={1} fontWeight="bold" color="gray.700">Surgical History</Text>
      {fields.map((field, index) => (
        <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50">
          <HStack justify="space-between" mb={0}>
            <Text mb={1} fontSize="xs" fontWeight="bold">Surgery #{index + 1}</Text>
            {fields.length > 1 && (
              <IconButton
                icon={<DeleteIcon />}
                size="xs"
                colorScheme="red"
                aria-label="Remove"
                onClick={() => remove(index)}
              />
            )}
          </HStack>

          <Controller
            name={`surgical_history_collection.${index}.surgery_type_and_body_part`}
            control={control}
            render={({ field }) => (
              <FormControl isInvalid={!!errors.surgical_history_collection?.[index]?.surgery_type_and_body_part} mb={1}>
                <FormLabel fontSize="xs" mb={0.5}>Surgery Type and Body Part</FormLabel>
                <Textarea {...field} rows={2} size="sm" />
                <FormErrorMessage fontSize="xs">
                  {errors.surgical_history_collection?.[index]?.surgery_type_and_body_part?.message}
                </FormErrorMessage>
              </FormControl>
            )}
          />

          <Grid templateColumns="repeat(2, 1fr)" gap={1.5} mb={1}>
            <GridItem>
              <Controller
                name={`surgical_history_collection.${index}.since`}
                control={control}
                render={({ field }) => (
                  <FormControl isInvalid={!!errors.surgical_history_collection?.[index]?.since}>
                    <FormLabel fontSize="xs" mb={0.5}>Since (Year)</FormLabel>
                    <Select {...field} placeholder="Select year" size="sm">
                      {yearOptions.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </Select>
                    <FormErrorMessage fontSize="xs">
                      {errors.surgical_history_collection?.[index]?.since?.message}
                    </FormErrorMessage>
                  </FormControl>
                )}
              />
            </GridItem>
          </Grid>

          <Controller
            name={`surgical_history_collection.${index}.surgery_perform_at`}
            control={control}
            render={({ field }) => (
              <FormControl mb={1}>
                <FormLabel fontSize="xs" mb={0.5}>Surgery Performed At</FormLabel>
                <Textarea {...field} rows={2} size="sm" />
              </FormControl>
            )}
          />

          <FormControl>
            <FormLabel fontSize="xs" mb={0.5}>Attach Media</FormLabel>
            <MediaSelector
              selectedMedia={watch(`surgical_history_collection.${index}.media_collection`)}
              onSelect={(media) => {
                setValue(`surgical_history_collection.${index}.media_collection`, media);
              }}
            />
          </FormControl>
        </Box>
      ))}

      <Button
        leftIcon={<AddIcon />}
        size="sm"
        variant="outline"
        onClick={() => append({ surgery_type_and_body_part: '', since: '', surgery_perform_at: '' })}
      >
        Add Surgery
      </Button>
    </VStack>
  );
};

// Vaccination Notes Tab Component
const VaccinationNotesTab: React.FC<any> = ({ control, errors, watchIsAllergy }) => {
  const { fields: allergyFields, append: appendAllergy, remove: removeAllergy } = useFieldArray({
    control,
    name: 'vaccination_notes.allergy_sources_collection',
  });

  const { fields: vaccineFields, append: appendVaccine, remove: removeVaccine } = useFieldArray({
    control,
    name: 'vaccination_notes.vaccination_history_collection',
  });

  return (
    <VStack spacing={1.5} align="stretch">
      <Text fontSize="sm" mb={1} fontWeight="bold" color="gray.700">Vaccination Notes</Text>

      <Controller
        name="vaccination_notes.is_allergy"
        control={control}
        render={({ field }) => (
          <Checkbox {...field} isChecked={field.value} size="sm">
            <Text mb={1} fontSize="xs">Has Allergy</Text>
          </Checkbox>
        )}
      />

      {watchIsAllergy && (
        <Box>
          <Text fontSize="xs" fontWeight="medium" mb={1}>Allergy Sources</Text>
          {allergyFields.map((field, index) => (
            <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
              <HStack justify="space-between" mb={1}>
                <Text fontSize="xs" mb={1} fontWeight="bold">Allergy #{index + 1}</Text>
                {allergyFields.length > 1 && (
                  <IconButton
                    icon={<DeleteIcon />}
                    size="xs"
                    colorScheme="red"
                    aria-label="Remove"
                    onClick={() => removeAllergy(index)}
                  />
                )}
              </HStack>

              <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
                <GridItem>
                  <Controller
                    name={`vaccination_notes.allergy_sources_collection.${index}.allergy_source_name`}
                    control={control}
                    render={({ field }) => (
                      <FormControl isInvalid={!!errors.vaccination_notes?.allergy_sources_collection?.[index]?.allergy_source_name}>
                        <FormLabel fontSize="xs" mb={0.5}>Allergy Source Name</FormLabel>
                        <Input {...field} size="sm" maxLength={50} />
                        <FormErrorMessage fontSize="xs">
                          {errors.vaccination_notes?.allergy_sources_collection?.[index]?.allergy_source_name?.message}
                        </FormErrorMessage>
                      </FormControl>
                    )}
                  />
                </GridItem>

                <GridItem>
                  <Controller
                    name={`vaccination_notes.allergy_sources_collection.${index}.noted`}
                    control={control}
                    render={({ field }) => (
                      <FormControl isInvalid={!!errors.vaccination_notes?.allergy_sources_collection?.[index]?.noted}>
                        <FormLabel fontSize="xs" mb={0.5}>Noted (Year)</FormLabel>
                        <Select {...field} placeholder="Select year" size="sm">
                          {yearOptions.map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </Select>
                        <FormErrorMessage fontSize="xs">
                          {errors.vaccination_notes?.allergy_sources_collection?.[index]?.noted?.message}
                        </FormErrorMessage>
                      </FormControl>
                    )}
                  />
                </GridItem>

                <GridItem>
                  <Controller
                    name={`vaccination_notes.allergy_sources_collection.${index}.reaction`}
                    control={control}
                    render={({ field }) => (
                      <FormControl isInvalid={!!errors.vaccination_notes?.allergy_sources_collection?.[index]?.reaction}>
                        <FormLabel fontSize="xs" mb={0.5}>Reaction</FormLabel>
                        <Input {...field} size="sm" maxLength={200} />
                        <FormErrorMessage fontSize="xs">
                          {errors.vaccination_notes?.allergy_sources_collection?.[index]?.reaction?.message}
                        </FormErrorMessage>
                      </FormControl>
                    )}
                  />
                </GridItem>

                <GridItem>
                  <Controller
                    name={`vaccination_notes.allergy_sources_collection.${index}.severity`}
                    control={control}
                    render={({ field }) => (
                      <FormControl isInvalid={!!errors.vaccination_notes?.allergy_sources_collection?.[index]?.severity}>
                        <FormLabel fontSize="xs" mb={0.5}>Severity</FormLabel>
                        <Select {...field} size="sm" placeholder="Select severity">
                          <option value="mild">Mild</option>
                          <option value="moderate">Moderate</option>
                          <option value="severe">Severe</option>
                        </Select>
                        <FormErrorMessage fontSize="xs">
                          {errors.vaccination_notes?.allergy_sources_collection?.[index]?.severity?.message}
                        </FormErrorMessage>
                      </FormControl>
                    )}
                  />
                </GridItem>
              </Grid>
            </Box>
          ))}

          <Button
            leftIcon={<AddIcon />}
            size="sm"
            variant="outline"
            onClick={() => appendAllergy({ allergy_source_name: '', noted: '', reaction: '', severity: '' })}
            mb={1.5}
          >
            Add Allergy Source
          </Button>
        </Box>
      )}

      <Divider my={1} />

      <Box>
        <Text fontSize="xs" fontWeight="medium" mb={1}>Vaccination History</Text>
        {vaccineFields.map((field, index) => (
          <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
            <HStack justify="space-between" mb={1}>
              <Text fontSize="xs" mb={1} fontWeight="bold">Vaccine #{index + 1}</Text>
              {vaccineFields.length > 1 && (
                <IconButton
                  icon={<DeleteIcon />}
                  size="xs"
                  colorScheme="red"
                  aria-label="Remove"
                  onClick={() => removeVaccine(index)}
                />
              )}
            </HStack>

            <Grid templateColumns="repeat(3, 1fr)" gap={1.5}>
              <GridItem>
                <Controller
                  name={`vaccination_notes.vaccination_history_collection.${index}.vaccination_name`}
                  control={control}
                  render={({ field }) => (
                    <FormControl isInvalid={!!errors.vaccination_notes?.vaccination_history_collection?.[index]?.vaccination_name}>
                      <FormLabel fontSize="xs" mb={0.5}>Vaccination Name</FormLabel>
                      <Input {...field} size="sm" />
                      <FormErrorMessage fontSize="xs">
                        {errors.vaccination_notes?.vaccination_history_collection?.[index]?.vaccination_name?.message}
                      </FormErrorMessage>
                    </FormControl>
                  )}
                />
              </GridItem>

              <GridItem>
                <Controller
                  name={`vaccination_notes.vaccination_history_collection.${index}.year_of_last_dose`}
                  control={control}
                  render={({ field }) => (
                    <FormControl isInvalid={!!errors.vaccination_notes?.vaccination_history_collection?.[index]?.year_of_last_dose}>
                      <FormLabel fontSize="xs" mb={0.5}>Year of Last Dose</FormLabel>
                      <Select {...field} placeholder="Select year" size="sm">
                        {yearOptions.map(year => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </Select>
                      <FormErrorMessage fontSize="xs">
                        {errors.vaccination_notes?.vaccination_history_collection?.[index]?.year_of_last_dose?.message}
                      </FormErrorMessage>
                    </FormControl>
                  )}
                />
              </GridItem>

              <GridItem>
                <Controller
                  name={`vaccination_notes.vaccination_history_collection.${index}.dose_completed`}
                  control={control}
                  render={({ field: { onChange, value, ...rest } }) => (
                    <FormControl isInvalid={!!errors.vaccination_notes?.vaccination_history_collection?.[index]?.dose_completed}>
                      <FormLabel fontSize="xs" mb={0.5}>Dose Completed</FormLabel>
                      <Input
                        {...rest}
                        type="number"
                        value={value || ''}
                        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
                        size="sm"
                        min={1}
                        max={100}
                      />
                      <FormErrorMessage fontSize="xs">
                        {errors.vaccination_notes?.vaccination_history_collection?.[index]?.dose_completed?.message}
                      </FormErrorMessage>
                    </FormControl>
                  )}
                />
              </GridItem>
            </Grid>
          </Box>
        ))}

        <Button
          leftIcon={<AddIcon />}
          size="sm"
          variant="outline"
          onClick={() => appendVaccine({ vaccination_name: '', year_of_last_dose: '', dose_completed: 1 })}
        >
          Add Vaccination
        </Button>
      </Box>
    </VStack>
  );
};

// Management & Plans Tab Component
const ManagementPlansTab: React.FC<any> = ({
  control,
  errors,
  watch,
  setValue,
  watchIsFamilyDisease,
  watchIsAddiction,
  watchIsPastRecord,
  watchIsPastConsultation,
  watchIsPastInvestigation
}) => {
  const { fields: familyDiseaseFields, append: appendFamilyDisease, remove: removeFamilyDisease } = useFieldArray({
    control,
    name: 'management_and_plans.family_and_addiction_history.family_member_inherited_disease_history_collection',
  });

  const { fields: addictionFields, append: appendAddiction, remove: removeAddiction } = useFieldArray({
    control,
    name: 'management_and_plans.family_and_addiction_history.addiction_collection',
  });

  const { fields: pastRecordFields, append: appendPastRecord, remove: removePastRecord } = useFieldArray({
    control,
    name: 'management_and_plans.past_record_collection',
  });

  const { fields: pastConsultationFields, append: appendPastConsultation, remove: removePastConsultation } = useFieldArray({
    control,
    name: 'management_and_plans.past_consultation_collection',
  });

  const { fields: pastInvestigationFields, append: appendPastInvestigation, remove: removePastInvestigation } = useFieldArray({
    control,
    name: 'management_and_plans.past_investigation_collection',
  });

  return (
    <VStack spacing={1.5} align="stretch">
      <Text fontSize="md" fontWeight="bold" color="gray.700" mb={1}>
        Management & Plans
      </Text>

      {/* Family & Addiction History */}
      <Box>
        <Text fontSize="xs" fontWeight="medium" mb={1}>Family & Addiction History</Text>

        <Controller
          name="management_and_plans.family_and_addiction_history.is_family_member_have_inherited_disease"
          control={control}
          render={({ field }) => (
            <Checkbox {...field} isChecked={field.value} size="sm" mb={1}>
              <Text mb={1} fontSize="xs">Family member has inherited disease</Text>
            </Checkbox>
          )}
        />

        {watchIsFamilyDisease && (
          <Box mb={1.5}>
            {familyDiseaseFields.map((field, index) => (
              <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
                <HStack justify="space-between" mb={1}>
                  <Text fontSize="xs" mb={1} fontWeight="bold">Family Disease #{index + 1}</Text>
                  {familyDiseaseFields.length > 1 && (
                    <IconButton
                      icon={<DeleteIcon />}
                      size="xs"
                      colorScheme="red"
                      aria-label="Remove"
                      onClick={() => removeFamilyDisease(index)}
                    />
                  )}
                </HStack>

                <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
                  <GridItem>
                    <Controller
                      name={`management_and_plans.family_and_addiction_history.family_member_inherited_disease_history_collection.${index}.disease_name`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.family_and_addiction_history?.family_member_inherited_disease_history_collection?.[index]?.disease_name}>
                          <FormLabel fontSize="xs" mb={0.5}>Disease Name</FormLabel>
                          <Input {...field} size="sm" maxLength={50} />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.family_and_addiction_history?.family_member_inherited_disease_history_collection?.[index]?.disease_name?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.family_and_addiction_history.family_member_inherited_disease_history_collection.${index}.relation`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.family_and_addiction_history?.family_member_inherited_disease_history_collection?.[index]?.relation}>
                          <FormLabel fontSize="xs" mb={0.5}>Relation</FormLabel>
                          <Select {...field} size="sm" placeholder="Select relation">
                            <option value="mother">Mother</option>
                            <option value="father">Father</option>
                            <option value="daughter">Daughter</option>
                            <option value="son">Son</option>
                            <option value="brother">Brother</option>
                          </Select>
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.family_and_addiction_history?.family_member_inherited_disease_history_collection?.[index]?.relation?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>
                </Grid>
              </Box>
            ))}

            <Button
              leftIcon={<AddIcon />}
              size="sm"
              variant="outline"
              onClick={() => appendFamilyDisease({ disease_name: '', relation: '' })}
            >
              Add Family Disease
            </Button>
          </Box>
        )}

        <Controller
          name="management_and_plans.family_and_addiction_history.is_addiction"
          control={control}
          render={({ field }) => (
            <Checkbox {...field} isChecked={field.value} size="sm" mb={1} ml={watchIsFamilyDisease ? 0 : 10}>
              <Text mb={1} fontSize="xs">Has addiction</Text>
            </Checkbox>
          )}
        />

        {watchIsAddiction && (
          <Box mb={1.5}>
            {addictionFields.map((field, index) => (
              <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
                <HStack justify="space-between" mb={1}>
                  <Text fontSize="xs" mb={1} fontWeight="bold">Addiction #{index + 1}</Text>
                  {addictionFields.length > 1 && (
                    <IconButton
                      icon={<DeleteIcon />}
                      size="xs"
                      colorScheme="red"
                      aria-label="Remove"
                      onClick={() => removeAddiction(index)}
                    />
                  )}
                </HStack>

                <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
                  <GridItem>
                    <Controller
                      name={`management_and_plans.family_and_addiction_history.addiction_collection.${index}.addiction_type`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.addiction_type}>
                          <FormLabel fontSize="xs" mb={0.5}>Addiction Type</FormLabel>
                          <Select {...field} size="sm" placeholder="Select type">
                            <option value="alcohol">Alcohol</option>
                            <option value="smoking">Smoking</option>
                            <option value="tobacco chewing">Tobacco Chewing</option>
                            <option value="recreational drug">Recreational Drug</option>
                            <option value="other">Other</option>
                          </Select>
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.addiction_type?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  {watch(`management_and_plans.family_and_addiction_history.addiction_collection.${index}.addiction_type`) === 'other' && (
                    <GridItem>
                      <Controller
                        name={`management_and_plans.family_and_addiction_history.addiction_collection.${index}.addiction_type_other`}
                        control={control}
                        render={({ field }) => (
                          <FormControl isInvalid={!!errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.addiction_type_other}>
                            <FormLabel fontSize="xs" mb={0.5}>Specify Other</FormLabel>
                            <Input {...field} size="sm" placeholder="Enter addiction type" />
                            <FormErrorMessage fontSize="xs">
                              {errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.addiction_type_other?.message}
                            </FormErrorMessage>
                          </FormControl>
                        )}
                      />
                    </GridItem>
                  )}

                  <GridItem>
                    <Controller
                      name={`management_and_plans.family_and_addiction_history.addiction_collection.${index}.frequency`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.frequency}>
                          <FormLabel fontSize="xs" mb={0.5}>Frequency</FormLabel>
                          <Select {...field} size="sm" placeholder="Select frequency">
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                            <option value="occasionally">Occasionally</option>
                          </Select>
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.frequency?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.family_and_addiction_history.addiction_collection.${index}.duration_since`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.duration_since}>
                          <FormLabel fontSize="xs" mb={0.5}>Duration Since (Year)</FormLabel>
                          <Select {...field} placeholder="Select year" size="sm">
                            {yearOptions.map(year => (
                              <option key={year} value={year}>{year}</option>
                            ))}
                          </Select>
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.family_and_addiction_history?.addiction_collection?.[index]?.duration_since?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.family_and_addiction_history.addiction_collection.${index}.quantity`}
                      control={control}
                      render={({ field }) => (
                        <FormControl>
                          <FormLabel fontSize="xs" mb={0.5}>Quantity</FormLabel>
                          <Input {...field} size="sm" maxLength={50} />
                        </FormControl>
                      )}
                    />
                  </GridItem>
                </Grid>
              </Box>
            ))}

            <Button
              leftIcon={<AddIcon />}
              size="sm"
              variant="outline"
              onClick={() => appendAddiction({ addiction_type: '', frequency: '', duration_since: '', quantity: '' })}
            >
              Add Addiction
            </Button>
          </Box>
        )}
      </Box>

      <Divider my={1} />

      {/* Past Records */}
      <Box>
        <Controller
          name="management_and_plans.is_past_record_available"
          control={control}
          render={({ field }) => (
            <Checkbox {...field} isChecked={field.value} size="sm" mb={1}>
              <Text mb={1} fontSize="xs">Past record available</Text>
            </Checkbox>
          )}
        />

        {watchIsPastRecord && (
          <Box>
            {pastRecordFields.map((field, index) => (
              <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
                <HStack justify="space-between" mb={1}>
                  <Text fontSize="xs" mb={1} fontWeight="bold">Past Record #{index + 1}</Text>
                  {pastRecordFields.length > 1 && (
                    <IconButton
                      icon={<DeleteIcon />}
                      size="xs"
                      colorScheme="red"
                      aria-label="Remove"
                      onClick={() => removePastRecord(index)}
                    />
                  )}
                </HStack>

                <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_record_collection.${index}.hospital_name`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_record_collection?.[index]?.hospital_name}>
                          <FormLabel fontSize="xs" mb={0.5}>Hospital Name</FormLabel>
                          <Input {...field} size="sm" maxLength={50} />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_record_collection?.[index]?.hospital_name?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_record_collection.${index}.reason`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_record_collection?.[index]?.reason}>
                          <FormLabel fontSize="xs" mb={0.5}>Reason</FormLabel>
                          <Input {...field} size="sm" maxLength={200} />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_record_collection?.[index]?.reason?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_record_collection.${index}.date_of_admission`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_record_collection?.[index]?.date_of_admission}>
                          <FormLabel fontSize="xs" mb={0.5}>Date of Admission</FormLabel>
                          <DateInput
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="dd/mm/yyyy"
                          />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_record_collection?.[index]?.date_of_admission?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_record_collection.${index}.length_of_stay`}
                      control={control}
                      render={({ field }) => (
                        <FormControl>
                          <FormLabel fontSize="xs" mb={0.5}>Length of Stay</FormLabel>
                          <Input {...field} size="sm" maxLength={50} />
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem colSpan={2}>
                    <FormControl>
                      <FormLabel fontSize="xs" mb={0.5}>Media</FormLabel>
                      <MediaSelector
                        selectedMedia={watch(`management_and_plans.past_record_collection.${index}.media_collection`)}
                        onSelect={(media) => {
                          setValue(`management_and_plans.past_record_collection.${index}.media_collection`, media);
                        }}
                      />
                    </FormControl>
                  </GridItem>
                </Grid>
              </Box>
            ))}

            <Button
              leftIcon={<AddIcon />}
              size="sm"
              variant="outline"
              onClick={() => appendPastRecord({ hospital_name: '', reason: '', date_of_admission: '', length_of_stay: '' })}
              mb={1.5}
            >
              Add Past Record
            </Button>
          </Box>
        )}
      </Box>

      <Divider my={1} />

      {/* Past Consultation */}
      <Box>
        <Controller
          name="management_and_plans.is_past_consultation_available"
          control={control}
          render={({ field }) => (
            <Checkbox {...field} isChecked={field.value} size="sm" mb={1}>
              <Text mb={1} fontSize="xs">Past consultation available</Text>
            </Checkbox>
          )}
        />

        {watchIsPastConsultation && (
          <Box>
            {pastConsultationFields.map((field, index) => (
              <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
                <HStack justify="space-between" mb={1}>
                  <Text fontSize="xs" mb={1} fontWeight="bold">Past Consultation #{index + 1}</Text>
                  {pastConsultationFields.length > 1 && (
                    <IconButton
                      icon={<DeleteIcon />}
                      size="xs"
                      colorScheme="red"
                      aria-label="Remove"
                      onClick={() => removePastConsultation(index)}
                    />
                  )}
                </HStack>

                <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_consultation_collection.${index}.date`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_consultation_collection?.[index]?.date}>
                          <FormLabel fontSize="xs" mb={0.5}>Date</FormLabel>
                          <DateInput
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="dd/mm/yyyy"
                          />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_consultation_collection?.[index]?.date?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_consultation_collection.${index}.hospital_name`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_consultation_collection?.[index]?.hospital_name}>
                          <FormLabel fontSize="xs" mb={0.5}>Hospital Name</FormLabel>
                          <Input {...field} size="sm" maxLength={50} />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_consultation_collection?.[index]?.hospital_name?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem colSpan={2}>
                    <FormControl>
                      <FormLabel fontSize="xs" mb={0.5}>Media</FormLabel>
                      <MediaSelector
                        selectedMedia={watch(`management_and_plans.past_consultation_collection.${index}.media_collection`)}
                        onSelect={(media) => {
                          setValue(`management_and_plans.past_consultation_collection.${index}.media_collection`, media);
                        }}
                      />
                    </FormControl>
                  </GridItem>
                </Grid>
              </Box>
            ))}

            <Button
              leftIcon={<AddIcon />}
              size="sm"
              variant="outline"
              onClick={() => appendPastConsultation({ date: '', hospital_name: '' })}
              mb={1.5}
            >
              Add Past Consultation
            </Button>
          </Box>
        )}
      </Box>

      <Divider my={1} />

      {/* Past Investigation */}
      <Box>
        <Controller
          name="management_and_plans.is_past_investigation_available"
          control={control}
          render={({ field }) => (
            <Checkbox {...field} isChecked={field.value} size="sm" mb={1}>
              <Text mb={1} fontSize="xs">Prior investigation available</Text>
            </Checkbox>
          )}
        />

        {watchIsPastInvestigation && (
          <Box>
            {pastInvestigationFields.map((field, index) => (
              <Box key={field.id} p={1.5} borderWidth="1px" borderRadius="md" bg="gray.50" mb={1}>
                <HStack justify="space-between" mb={1}>
                  <Text fontSize="xs" mb={1} fontWeight="bold">Prior Investigation #{index + 1}</Text>
                  {pastInvestigationFields.length > 1 && (
                    <IconButton
                      icon={<DeleteIcon />}
                      size="xs"
                      colorScheme="red"
                      aria-label="Remove"
                      onClick={() => removePastInvestigation(index)}
                    />
                  )}
                </HStack>

                <Grid templateColumns="repeat(2, 1fr)" gap={1.5}>
                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_investigation_collection.${index}.date`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_investigation_collection?.[index]?.date}>
                          <FormLabel fontSize="xs" mb={0.5}>Date</FormLabel>
                          <DateInput
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="dd/mm/yyyy"
                          />
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_investigation_collection?.[index]?.date?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  <GridItem>
                    <Controller
                      name={`management_and_plans.past_investigation_collection.${index}.type`}
                      control={control}
                      render={({ field }) => (
                        <FormControl isInvalid={!!errors.management_and_plans?.past_investigation_collection?.[index]?.type}>
                          <FormLabel fontSize="xs" mb={0.5}>Type</FormLabel>
                          <Select {...field} size="sm" placeholder="Select type">
                            <option value="blood profile">Blood Profile</option>
                            <option value="cardiology">Cardiology</option>
                            <option value="other">Other</option>
                          </Select>
                          <FormErrorMessage fontSize="xs">
                            {errors.management_and_plans?.past_investigation_collection?.[index]?.type?.message}
                          </FormErrorMessage>
                        </FormControl>
                      )}
                    />
                  </GridItem>

                  {watch(`management_and_plans.past_investigation_collection.${index}.type`) === 'other' && (
                    <GridItem colSpan={2}>
                      <Controller
                        name={`management_and_plans.past_investigation_collection.${index}.type_other`}
                        control={control}
                        render={({ field }) => (
                          <FormControl isInvalid={!!errors.management_and_plans?.past_investigation_collection?.[index]?.type_other}>
                            <FormLabel fontSize="xs" mb={0.5}>Specify Other Type</FormLabel>
                            <Input {...field} size="sm" placeholder="Enter investigation type" />
                            <FormErrorMessage fontSize="xs">
                              {errors.management_and_plans?.past_investigation_collection?.[index]?.type_other?.message}
                            </FormErrorMessage>
                          </FormControl>
                        )}
                      />
                    </GridItem>
                  )}
                </Grid>
              </Box>
            ))}

            <Button
              leftIcon={<AddIcon />}
              size="sm"
              variant="outline"
              onClick={() => appendPastInvestigation({ date: '', type: '' })}
            >
              Add Prior Investigation
            </Button>
          </Box>
        )}
      </Box>
    </VStack>
  );
};

export default HistoryAndPhysical;