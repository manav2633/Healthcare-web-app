import React, { useState, useEffect, useCallback } from "react";
import {
    VStack,
    FormControl,
    FormLabel,
    Textarea,
    Button,
    HStack,
    useToast,
    Select,
    Input,
    Box,
    Text,
    Spinner,
    Center,
    Checkbox,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
    Card,
    CardBody,
    Wrap,
    WrapItem,
} from "@chakra-ui/react";
import { fetcher } from "@/services/fetcher";
import { useConsultationStore } from "@/stores/consultation-store";

interface Template {
    id: number;
    templateName: string;
    templateContent: string;
}

interface PatientData {
    name: string;
    age: string;
    gender: string;
    ipdNo: string;
}

interface LatestVitals {
    temperature?: string;
    pulse?: string;
    bp?: string;
    spo2?: string;
    weight?: string;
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

interface PhysicalExamData {
    [key: string]: {
        [finding: string]: "normal" | "abnormal";
    };
}

interface AddNoteFormProps {
    patientId: number;
    admissionId: number;
    onSave?: () => void;
    onCancel?: () => void;
}

const FIELD_SUGGESTIONS: Record<string, string[]> = {
    cvs: [
        "Normal",
        "Regular rhythm",
        "No murmurs",
        "Tachycardia",
        "Bradycardia",
        "Arrhythmia",
        "Systolic murmur",
        "Diastolic murmur",
        "Heart sounds normal",
    ],
    rs: [
        "Normal",
        "Clear bilaterally",
        "Bilateral air entry",
        "Crackles",
        "Wheezing",
        "Stridor",
        "Diminished air entry",
        "Consolidated",
        "Breath sounds normal",
    ],
    abd: [
        "Soft",
        "Non-tender",
        "Soft, non-tender",
        "Tender",
        "Rigid",
        "Distended",
        "Guarding",
        "Rebound tenderness",
        "Bowel sounds present",
    ],
    spine: [
        "Normal ROM",
        "Deformity",
        "Tenderness",
        "Limited ROM",
        "Pain on movement",
        "Kyphosis",
        "Lordosis",
        "Scoliosis",
    ],
    neuro: [
        "AAO×3",
        "Focal neurological deficits",
        "Numbness",
        "Loss of motor strength",
        "Normal tone",
        "Hyperreflexia",
        "Hyporeflexia",
        "Tremor",
    ],
    tm_joint: [
        "Clicking",
        "Restricted movement",
        "TMJ dysfunction",
        "Pain on movement",
        "Normal",
    ],
    teeth: [
        "Missing teeth",
        "Loose teeth",
        "Dentures",
        "All teeth present",
        "Good dental hygiene",
    ],
    dentures: ["YES", "NO", "Upper", "Lower", "Partial", "Upper and lower"],
    neck: [
        "Normal ROM",
        "Limited ROM",
        "Pain on movement",
        "Stiffness",
        "Neck stiffness",
        "Reduced flexion",
    ],
    asa_status: [
        "ASA I: Normal healthy patient",
        "ASA II: Mild systemic disease",
        "ASA III: Severe systemic disease",
        "ASA IV: Severe systemic disease (constant threat to life)",
        "ASA V: Moribund patient",
        "ASA VI: Brain-dead patient",
        "ASA E: Emergency case",
    ],
    contraindication: [
        "None",
        "Severe airway obstruction",
        "Severe cardiac history",
        "Pregnancy",
    ],
    anaesthesia_plan: [
        "General Anaesthesia",
        "Spinal",
        "Epidural",
        "Local",
        "Sedation",
        "MAC",
    ],
    nil_by_mouth: ["Yes", "No"],
    consent: ["Taken", "Pending"],
};

export const AddNoteForm: React.FC<AddNoteFormProps> = ({
    patientId,
    admissionId,
    onSave,
    onCancel,
}) => {
    const toast = useToast();
    const [templates, setTemplates] = useState<Template[]>([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
    const [templateContent, setTemplateContent] = useState<string>("");
    const [formData, setFormData] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [patientData, setPatientData] = useState<PatientData | null>(null);
    const [latestVitals, setLatestVitals] = useState<LatestVitals | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
    const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
    const [isProcessingSpeech, setIsProcessingSpeech] = useState(false);
    const [transcribedText, setTranscribedText] = useState("");
    const [showSpeechModal, setShowSpeechModal] = useState(false);
    const [selectedField, setSelectedField] = useState<string | null>(null);
    const [showPhysicalExamModal, setShowPhysicalExamModal] = useState(false);
    const [physicalExamConfig, setPhysicalExamConfig] = useState<PhysicalExamConfig | null>(null);
    const [physicalExamData, setPhysicalExamData] = useState<PhysicalExamData>({});
    const [currentExamField, setCurrentExamField] = useState<string | null>(null);
    const [otherFindings, setOtherFindings] = useState<string>("");

    const activeTabIndex = useConsultationStore.use.activeTabIndex();
    const tabs = useConsultationStore.use.tabs();
    const activePatient = tabs[activeTabIndex]?.patient;

    const isTemplate3 = selectedTemplateId === "3";

    useEffect(() => {
        fetchTemplates();
        fetchPatientData();
    }, [patientId, admissionId]);

    useEffect(() => {
        if (selectedTemplateId && templateContent && (patientData || latestVitals)) {
            const newFormData = autoFillTemplate(templateContent);
            setFormData(newFormData);
        }
    }, [patientData, latestVitals]);

    const fetchTemplates = async () => {
        setIsLoading(true);
        try {
            const response = await fetcher({ path: "/user/get-ipd-templates" }, {});
            if (response.success && response.data) {
                setTemplates(response.data);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to fetch templates",
                status: "error",
                duration: 5000,
                isClosable: true,
            });
        } finally {
            setIsLoading(false);
        }
    };

    const fetchPatientData = async () => {
        try {
            const response = await fetcher(
                { path: "/user/patient-info" },
                { json: { id: patientId } }
            );
            if (response?.success && response?.data) {
                const patient = response.data;
                let calculatedAge = "";
                if (patient.patientDob) {
                    const dob = new Date(patient.patientDob);
                    const today = new Date();
                    const age = today.getFullYear() - dob.getFullYear();
                    const monthDiff = today.getMonth() - dob.getMonth();
                    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
                        calculatedAge = (age - 1).toString();
                    } else {
                        calculatedAge = age.toString();
                    }
                }
                setPatientData({
                    name: patient.patientName || activePatient?.name || "",
                    age: calculatedAge,
                    gender: patient.patientGender || "",
                    ipdNo: admissionId ? admissionId.toString() : "",
                });

                if (patient.latestVitals) {
                    let vitalsData = patient.latestVitals;
                    if (typeof vitalsData === 'string') {
                        try {
                            vitalsData = JSON.parse(vitalsData);
                        } catch (e) {
                            console.error('Error parsing latestVitals:', e);
                            vitalsData = null;
                        }
                    }
                    if (vitalsData) {
                        setLatestVitals({
                            temperature: vitalsData.temperature || "",
                            pulse: vitalsData.pulseRate || vitalsData.pulse || "",
                            bp: vitalsData.bloodPressure || vitalsData.bp || "",
                            spo2: vitalsData.spo2 || "",
                            weight: vitalsData.weight || "",
                        });
                    }
                }
            }
        } catch (error: any) {
            console.error("Error fetching patient data:", error);
        }
    };

    const autoFillTemplate = (content: string) => {
        const newFormData: Record<string, string> = {};
        const lines = content.split('\n');
        lines.forEach((line, lineIndex) => {
            const placeholderRegex = /★[^★]+★|_{3,}/g;
            const matches = line.match(placeholderRegex);
            if (matches) {
                let currentIndex = 0;
                matches.forEach((match, matchIndex) => {
                    const fieldId = `field_${lineIndex}_${matchIndex}`;
                    const matchPosition = line.indexOf(match, currentIndex);
                    const beforePlaceholder = line.substring(0, matchPosition).toLowerCase();
                    const lastColonIndex = beforePlaceholder.lastIndexOf(':');
                    let label = '';
                    if (lastColonIndex !== -1) {
                        label = beforePlaceholder.substring(lastColonIndex + 1).trim();
                        const beforeColon = beforePlaceholder.substring(0, lastColonIndex).trim();
                        const lastWord = beforeColon.split(/\s+/).pop() || '';
                        label = lastWord.toLowerCase();
                    }

                    const placeholderContent = match.replace(/[★_]/g, '').toLowerCase().trim();

                    if (patientData) {
                        if (
                            ((label.includes('name') && !label.includes('doctor')) ||
                                (beforePlaceholder.endsWith('name:') && !beforePlaceholder.includes('doctor')) ||
                                beforePlaceholder.includes('patient name:')) &&
                            !placeholderContent.includes('doctor')
                        ) {
                            newFormData[fieldId] = patientData.name;
                        } else if (label === 'age' || beforePlaceholder.match(/age[:\s]*$/)) {
                            newFormData[fieldId] = patientData.age;
                        } else if (
                            label === 'sex' ||
                            label === 'gender' ||
                            beforePlaceholder.match(/(sex|gender)[:\s]*$/)
                        ) {
                            newFormData[fieldId] = patientData.gender;
                        } else if (
                            label === 'ipd' ||
                            label.includes('ipd') ||
                            beforePlaceholder.match(/ipd\s*no[.:]?\s*$/i) ||
                            beforePlaceholder.match(/ip\s*no[.:]?\s*$/i)
                        ) {
                            newFormData[fieldId] = patientData.ipdNo;
                        }
                    }

                    if (latestVitals) {
                        if (
                            label === 'temp' ||
                            label === 'temperature' ||
                            beforePlaceholder.match(/(temp|temperature)[:\s]*$/)
                        ) {
                            newFormData[fieldId] = latestVitals.temperature || "";
                        } else if (label === 'pulse' || beforePlaceholder.match(/pulse[:\s]*$/)) {
                            newFormData[fieldId] = latestVitals.pulse || "";
                        } else if (label === 'bp' || beforePlaceholder.match(/bp[:\s]*$/)) {
                            newFormData[fieldId] = latestVitals.bp || "";
                        } else if (
                            label === 'spo2' ||
                            label === 'sp02' ||
                            beforePlaceholder.match(/spo2[:\s]*$/)
                        ) {
                            newFormData[fieldId] = latestVitals.spo2 || "";
                        } else if (label === 'weight' || beforePlaceholder.match(/weight[:\s]*$/)) {
                            newFormData[fieldId] = latestVitals.weight || "";
                        }
                    }

                    if (
                        (label === 'date' || beforePlaceholder.match(/date[:\s]*$/)) &&
                        !beforePlaceholder.includes('admission') &&
                        !beforePlaceholder.includes('operation') &&
                        !beforePlaceholder.includes('surgery')
                    ) {
                        const today = new Date().toLocaleDateString('en-IN');
                        newFormData[fieldId] = today;
                    }

                    currentIndex = matchPosition + match.length;
                });
            }

            if (patientData && (line.includes('☐') || line.includes('[CHECKBOX'))) {
                const checkboxSymbolRegex = /☐/g;
                const checkboxBracketRegex = /\[CHECKBOX_[a-z0-9]+\]/gi;
                let checkboxIndex = 0;
                let allMatches = [];
                let symbolMatch;
                while ((symbolMatch = checkboxSymbolRegex.exec(line)) !== null) {
                    allMatches.push({ index: symbolMatch.index, length: 1, type: 'symbol' });
                }
                let bracketMatch;
                while ((bracketMatch = checkboxBracketRegex.exec(line)) !== null) {
                    allMatches.push({ index: bracketMatch.index, length: bracketMatch[0].length, type: 'bracket' });
                }
                allMatches.sort((a, b) => a.index - b.index);
                allMatches.forEach((match) => {
                    const checkboxId = `checkbox_${lineIndex}_${checkboxIndex}`;
                    const afterCheckbox = line.substring(match.index + match.length, match.index + match.length + 5).trim();
                    if ((afterCheckbox.startsWith('M') || afterCheckbox === 'M') && (patientData.gender === 'MALE' || patientData.gender === 'M')) {
                        newFormData[checkboxId] = 'true';
                    } else if ((afterCheckbox.startsWith('F') || afterCheckbox === 'F') && (patientData.gender === 'FEMALE' || patientData.gender === 'F')) {
                        newFormData[checkboxId] = 'true';
                    }
                    checkboxIndex++;
                });
            }
        });
        return newFormData;
    };

    const handleTemplateChange = (templateId: string) => {
        setSelectedTemplateId(templateId);
        const template = templates.find(t => t.id.toString() === templateId);
        if (template) {
            setTemplateContent(template.templateContent);
            const newFormData = autoFillTemplate(template.templateContent);
            setFormData(newFormData);
        } else {
            setTemplateContent("");
            setFormData({});
        }
    };

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const getFieldSuggestions = (fieldLabel: string): string[] | null => {
        if (!fieldLabel) return null;
        const patientFields = ['name', 'age', 'gender', 'sex', 'ipd', 'ipd no', 'ip no', 'temperature', 'temp', 'pulse', 'bp', 'spo2', 'sp02', 'weight', 'date'];
        const examinationFields = ['cvs', 'rs', 'abd', 'spine', 'neuro', 'tm_joint', 'tm joint'];
        const normalizedLabel = fieldLabel.toLowerCase().trim();
        for (const patientField of patientFields) {
            if (normalizedLabel.includes(patientField) || patientField.includes(normalizedLabel)) {
                return null;
            }
        }
        for (const examField of examinationFields) {
            if (normalizedLabel.includes(examField) || examField.includes(normalizedLabel)) {
                return null;
            }
        }
        for (const [key, suggestions] of Object.entries(FIELD_SUGGESTIONS)) {
            if (normalizedLabel.includes(key) || key.includes(normalizedLabel)) {
                return suggestions;
            }
        }
        return null;
    };

    const fetchPhysicalExamConfig = async () => {
        try {
            const physicalExamResponse = await fetcher(
                { path: "/physical-examination/get" },
                { json: { userId: 1 } }
            );
            if (physicalExamResponse?.access) {
                setPhysicalExamConfig(physicalExamResponse.access);
            }
        } catch (error) {
            console.error("Error fetching physical exam config:", error);
        }
    };

    const isExaminationField = (fieldLabel: string): boolean => {
        const examFields = ['cvs', 'rs', 'abd', 'spine', 'neuro', 'tm_joint', 'tm joint'];
        const normalizedLabel = fieldLabel.toLowerCase().trim();
        return examFields.some(field => normalizedLabel.includes(field) || field.includes(normalizedLabel));
    };

    const handleExaminationFieldClick = async (fieldId: string, fieldLabel: string) => {
        setCurrentExamField(fieldId);
        if (!physicalExamConfig) {
            await fetchPhysicalExamConfig();
        }
        setShowPhysicalExamModal(true);
    };

    const updatePhysicalExam = (sectionId: string, finding: string, status: "normal" | "abnormal") => {
        setPhysicalExamData(prev => ({
            ...prev,
            [sectionId]: {
                ...prev[sectionId],
                [finding]: status,
            },
        }));
    };

    const handleSavePhysicalExam = () => {
        if (!currentExamField) return;
        const findings: string[] = [];
        Object.entries(physicalExamData).forEach(([section, data]) => {
            Object.entries(data).forEach(([finding, status]) => {
                findings.push(`${finding} (${status})`);
            });
        });
        if (otherFindings.trim()) {
            findings.push(otherFindings.trim());
        }
        const summary = findings.join(', ');
        handleInputChange(currentExamField, summary);
        setShowPhysicalExamModal(false);
        setPhysicalExamData({});
        setOtherFindings("");
        setCurrentExamField(null);
    };

    const getActivePhysicalExams = () => {
        if (!physicalExamConfig) return [];
        const examLabels: Record<string, string> = {
            pulmonary: "Pulmonary",
            cardiovascular: "Cardiovascular",
            neurological: "Neurological",
            abdominal: "Abdominal",
        };
        return Object.entries(physicalExamConfig)
            .filter(([_, data]) => data.enabled)
            .map(([key, data]) => ({
                id: key,
                label: examLabels[key],
                findings: data.findings,
            }));
    };

    const parseTemplate = (content: string) => {
        const lines = content.split(/\r?\n/);
        const elements: JSX.Element[] = [];
        lines.forEach((line, index) => {
            if (!line.trim()) {
                elements.push(<Box key={`empty-${index}`} h={2} />);
                return;
            }
            const checkboxRegex = /☐|\[CHECKBOX_[a-z0-9]+\]/gi;
            const hasCheckbox = checkboxRegex.test(line);
            const placeholderRegex = /★[^★]+★|_{3,}/g;
            const matches = line.match(placeholderRegex);
            const recordingRegex = /\*{3,}/g;
            const hasRecording = recordingRegex.test(line);

            if (hasCheckbox || matches || hasRecording) {
                const lineElements: (string | JSX.Element)[] = [];
                let remainingLine = line;
                let placeholderKey = 0;
                let checkboxKey = 0;
                let recordingKey = 0;

                while (remainingLine.length > 0) {
                    const checkboxSymbolIndex = remainingLine.indexOf('☐');
                    const checkboxBracketMatch = remainingLine.match(/\[CHECKBOX_[a-z0-9]+\]/i);
                    const checkboxBracketIndex = checkboxBracketMatch ? remainingLine.indexOf(checkboxBracketMatch[0]) : -1;
                    let checkboxIndex = -1;
                    let checkboxLength = 1;
                    if (checkboxSymbolIndex !== -1 && checkboxBracketIndex !== -1) {
                        checkboxIndex = Math.min(checkboxSymbolIndex, checkboxBracketIndex);
                        checkboxLength = checkboxIndex === checkboxBracketIndex ? checkboxBracketMatch![0].length : 1;
                    } else if (checkboxSymbolIndex !== -1) {
                        checkboxIndex = checkboxSymbolIndex;
                    } else if (checkboxBracketIndex !== -1) {
                        checkboxIndex = checkboxBracketIndex;
                        checkboxLength = checkboxBracketMatch![0].length;
                    }

                    const placeholderMatch = remainingLine.match(placeholderRegex);
                    const placeholderIndex = placeholderMatch ? remainingLine.indexOf(placeholderMatch[0]) : -1;
                    const recordingMatch = remainingLine.match(/\*{3,}/);
                    const recordingIndex = recordingMatch ? remainingLine.indexOf(recordingMatch[0]) : -1;
                    const recordingLength = recordingMatch ? recordingMatch[0].length : 0;

                    if (
                        checkboxIndex !== -1 &&
                        (placeholderIndex === -1 || checkboxIndex < placeholderIndex) &&
                        (recordingIndex === -1 || checkboxIndex < recordingIndex)
                    ) {
                        if (checkboxIndex > 0) {
                            lineElements.push(remainingLine.substring(0, checkboxIndex));
                        }
                        const checkboxId = `checkbox_${index}_${checkboxKey}`;
                        const isChecked = formData[checkboxId] === 'true';
                        lineElements.push(
                            <Checkbox
                                key={checkboxId}
                                size="sm"
                                mx={1}
                                isChecked={isChecked}
                                onChange={(e) => handleInputChange(checkboxId, e.target.checked.toString())}
                            />
                        );
                        remainingLine = remainingLine.substring(checkboxIndex + checkboxLength);
                        checkboxKey++;
                    } else if (
                        recordingIndex !== -1 &&
                        (placeholderIndex === -1 || recordingIndex < placeholderIndex)
                    ) {
                        if (recordingIndex > 0) {
                            lineElements.push(remainingLine.substring(0, recordingIndex));
                        }
                        const recordingId = `recording_${index}_${recordingKey}`;
                        const recordingContent = formData[recordingId] || "";
                        lineElements.push(
                            <Text
                                key={recordingId}
                                as="span"
                                color={selectedField === recordingId && isRecording ? "red.500" : "gray.700"}
                                fontWeight={"normal"}
                                cursor="pointer"
                                textDecoration={"none"}
                                onClick={() => startRecording(recordingId)}
                                title="Click to record"
                                px={1}
                                _hover={{ bg: "blue.50" }}
                                display="inline"
                            >
                                {recordingContent || recordingMatch![0]}
                            </Text>
                        );
                        remainingLine = remainingLine.substring(recordingIndex + recordingLength);
                        recordingKey++;
                    } else if (placeholderIndex !== -1) {
                        if (placeholderIndex > 0) {
                            lineElements.push(remainingLine.substring(0, placeholderIndex));
                        }
                        const match = placeholderMatch![0];
                        const fieldId = `field_${index}_${placeholderKey}`;
                        const beforeField = line.substring(0, line.indexOf(match)).toLowerCase();
                        const lastColonIndex = beforeField.lastIndexOf(':');
                        let fieldLabel = '';
                        if (lastColonIndex !== -1) {
                            fieldLabel = beforeField.substring(lastColonIndex + 1).trim();
                            if (!fieldLabel) {
                                const beforeColon = beforeField.substring(0, lastColonIndex).trim();
                                const words = beforeColon.split(/\s+/);
                                fieldLabel = words[words.length - 1] || '';
                            }
                        }

                        const suggestions = getFieldSuggestions(fieldLabel);
                        const fieldValue = formData[fieldId] || "";
                        if (suggestions && suggestions.length > 0) {
                            lineElements.push(
                                <Box
                                    key={fieldId}
                                    as="span"
                                    display="inline"
                                    color="gray.700"
                                    textDecoration="none"
                                    cursor="pointer"
                                    px={1}
                                    _hover={{ bg: "blue.50" }}
                                >
                                    <Select
                                        size="xs"
                                        variant="unstyled"
                                        display="inline-block"
                                        width="auto"
                                        minW={fieldValue ? `${fieldValue.length * 8 + 20}px` : `${match.length * 8}px`}
                                        height="auto"
                                        value={fieldValue}
                                        onChange={(e) => handleInputChange(fieldId, e.target.value)}
                                        icon={<></>}
                                        sx={{
                                            appearance: 'none',
                                            padding: '0 4px',
                                            cursor: 'pointer',
                                            color: 'gray.700',
                                            verticalAlign: 'baseline',
                                        }}
                                    >
                                        <option value="">{match}</option>
                                        {suggestions.map((suggestion, idx) => (
                                            <option key={idx} value={suggestion}>
                                                {suggestion}
                                            </option>
                                        ))}
                                    </Select>
                                </Box>
                            );
                        } else {
                            const isExamField = isExaminationField(fieldLabel);
                            lineElements.push(
                                <Text
                                    key={fieldId}
                                    as="span"
                                    color={"gray.700"}
                                    textDecoration={"none"}
                                    cursor={isExamField ? "pointer" : "text"}
                                    px={1}
                                    _hover={{ bg: "blue.50" }}
                                    display="inline"
                                    position="relative"
                                    minW="50px"
                                    onClick={isExamField ? () => handleExaminationFieldClick(fieldId, fieldLabel) : undefined}
                                >
                                    <Input
                                        size="xs"
                                        variant="unstyled"
                                        display="inline"
                                        width={fieldValue ? `${fieldValue.length * 8 + 20}px` : `${match.length * 8}px`}
                                        minW="50px"
                                        maxW="300px"
                                        height="auto"
                                        value={fieldValue}
                                        placeholder={match}
                                        onChange={(e) => handleInputChange(fieldId, e.target.value)}
                                        onFocus={(e) => {
                                            if (!isExamField) {
                                                e.target.select();
                                            }
                                        }}
                                        readOnly={isExamField}
                                        sx={{
                                            padding: '0 4px',
                                            color: 'gray.700',
                                            textDecoration: 'none',
                                            '::placeholder': {
                                                color: 'gray.700'
                                            }
                                        }}
                                    />
                                </Text>
                            );
                        }
                        remainingLine = remainingLine.substring(placeholderIndex + match.length);
                        placeholderKey++;
                    } else {
                        lineElements.push(remainingLine);
                        break;
                    }
                }
                elements.push(
                    <Text key={`line-${index}`} mb={1} fontSize="sm" display="block" whiteSpace="pre-wrap">
                        {lineElements}
                    </Text>
                );
            } else {
                const isHeader = line === line.toUpperCase() || line.trim().endsWith(':');
                elements.push(
                    <Text
                        key={`text-${index}`}
                        mb={isHeader ? 1 : 1}
                        fontSize="sm"
                        fontWeight={isHeader ? "bold" : "normal"}
                        whiteSpace="pre-wrap"
                    >
                        {line}
                    </Text>
                );
            }
        });
        return elements;
    };

    const startRecording = async (fieldId?: string) => {
        try {
            if (fieldId) setSelectedField(fieldId);
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            const chunks: Blob[] = [];
            recorder.ondataavailable = (e) => {
                chunks.push(e.data);
            };
            recorder.onstop = async () => {
                const audioBlob = new Blob(chunks, { type: "audio/wav" });
                stream.getTracks().forEach((track) => track.stop());
                await sendAudioToServer(audioBlob);
            };
            recorder.start();
            setMediaRecorder(recorder);
            setAudioChunks(chunks);
            setIsRecording(true);
        } catch (err) {
            toast({
                title: "Error",
                description: "Microphone access denied or not available",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
            console.error(err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop();
            setIsRecording(false);
            setShowSpeechModal(true);
            setIsProcessingSpeech(true);
        }
    };

    const sendAudioToServer = async (audioBlob: Blob) => {
        try {
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = async () => {
                const base64Audio = reader.result?.toString().split(",")[1];
                if (!base64Audio) {
                    toast({
                        title: "Error",
                        description: "Failed to process audio",
                        status: "error",
                        duration: 3000,
                        isClosable: true,
                    });
                    setIsProcessingSpeech(false);
                    return;
                }
                const res = await fetcher(
                    { path: "/user/speech-to-text" },
                    { json: { audioBase64: base64Audio } }
                );
                setIsProcessingSpeech(false);
                if (res.success && res.text) {
                    setTranscribedText(res.text);
                } else {
                    toast({
                        title: "Error",
                        description: res.message || "Speech processing failed",
                        status: "error",
                        duration: 3000,
                        isClosable: true,
                    });
                }
            };
            reader.onerror = () => {
                toast({
                    title: "Error",
                    description: "Failed to read audio file",
                    status: "error",
                    duration: 3000,
                    isClosable: true,
                });
                setIsProcessingSpeech(false);
                setShowSpeechModal(false);
            };
        } catch (err: any) {
            toast({
                title: "Error",
                description: err.message || "Failed to send audio",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
            setIsProcessingSpeech(false);
            setShowSpeechModal(false);
            console.error(err);
        }
    };

    const handleUseSpeech = async () => {
        if (!transcribedText.trim()) {
            toast({
                title: "Error",
                description: "No transcription available",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
            return;
        }

        // ✅ ONLY for templateId == "3"
        if (selectedTemplateId === "3") {
            try {
                setIsProcessingSpeech(true);

                // Call bifurcation API
                const res = await fetcher(
                    { path: "/user/transcription-bifurcate" },
                    { json: { transcriptionText: transcribedText } }
                );

                if (res?.success && res.data) {
                    const { chief_complaint, clinical_summary } = res.data;

                    // Parse template to find Chief Complaint & Clinical Summary lines
                    const lines = templateContent.split(/\r?\n/);
                    const updatedFormData = { ...formData };

                    lines.forEach((line, lineIndex) => {
                        const lowerLine = line.toLowerCase();
                        const recordingRegex = /\*{3,}/g; // Match *** or **** etc.
                        const matches = line.match(recordingRegex);

                        if (!matches) return;

                        matches.forEach((_, matchIndex) => {
                            const fieldId = `recording_${lineIndex}_${matchIndex}`;

                            // Detect Chief Complaint
                            if (
                                (lowerLine.includes('chief') && lowerLine.includes('complaint')) ||
                                lowerLine.includes('presenting complaint')
                            ) {
                                updatedFormData[fieldId] = chief_complaint || "";
                            }
                            // Detect Clinical Summary
                            else if (
                                lowerLine.includes('clinical') &&
                                (lowerLine.includes('summary') || lowerLine.includes('note'))
                            ) {
                                updatedFormData[fieldId] = clinical_summary || "";
                            }
                        });
                    });

                    setFormData(updatedFormData);

                    toast({
                        title: "Success",
                        description: "Chief complaint and clinical summary auto-filled",
                        status: "success",
                        duration: 2000,
                        isClosable: true,
                    });
                } else {
                    throw new Error(res?.message || "Bifurcation failed");
                }
            } catch (err: any) {
                console.error("Bifurcation error:", err);
                toast({
                    title: "Error",
                    description: err.message || "Failed to process speech",
                    status: "error",
                    duration: 3000,
                    isClosable: true,
                });
            } finally {
                setIsProcessingSpeech(false);
                setShowSpeechModal(false);
                setTranscribedText("");
                setSelectedField(null);
            }
        }
        // ✅ Fallback: original behavior for other templates
        else {
            if (selectedField) {
                handleInputChange(selectedField, transcribedText);
                setShowSpeechModal(false);
                setTranscribedText("");
                setSelectedField(null);
                toast({
                    title: "Success",
                    description: "Text inserted successfully",
                    status: "success",
                    duration: 2000,
                    isClosable: true,
                });
            }
        }
    };
    const handleSave = async () => {
        if (!selectedTemplateId) {
            toast({
                title: "Error",
                description: "Please select a template",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
            return;
        }
        setIsSaving(true);
        try {
            const selectedTemplate = templates.find(t => t.id.toString() === selectedTemplateId);
            let filledContent = templateContent;
            const placeholderRegex = /★[^★]+★|_{3,}/g;
            const recordingRegex = /\*{3,}/g;
            const lines = filledContent.split('\n');
            const filledLines = lines.map((line, lineIndex) => {
                let filledLine = line;
                const matches = filledLine.match(placeholderRegex);
                if (matches) {
                    matches.forEach((match, matchIndex) => {
                        const fieldId = `field_${lineIndex}_${matchIndex}`;
                        let value = formData[fieldId] || '';
                        if (!value && latestVitals) {
                            const placeholder = match.replace(/★/g, '').trim();
                            if (placeholder === 'temp') value = latestVitals.temperature || '';
                            else if (placeholder === 'pulse') value = latestVitals.pulse || '';
                            else if (placeholder === 'bp') value = latestVitals.bp || '';
                            else if (placeholder === 'spo2') value = latestVitals.spo2 || '';
                            else if (placeholder === 'weight') value = latestVitals.weight || '';
                        }
                        filledLine = filledLine.replace(match, value || 'N/A');
                    });
                }
                let recordingIndex = 0;
                filledLine = filledLine.replace(recordingRegex, (match) => {
                    const recordingId = `recording_${lineIndex}_${recordingIndex}`;
                    const value = formData[recordingId] || 'N/A';
                    recordingIndex++;
                    return value;
                });
                return filledLine;
            });

            const response = await fetcher(
                { path: "/user/add-ipd-note" },
                {
                    json: {
                        patientId,
                        admissionId,
                        templateId: selectedTemplateId,
                        templateName: selectedTemplate?.templateName,
                        templateContent: filledLines.join('\n'),
                        formData: formData,
                    },
                }
            );

            if (response.status === "success" || response.success) {
                toast({
                    title: "Success",
                    description: "Note added successfully",
                    status: "success",
                    duration: 3000,
                    isClosable: true,
                });
                setSelectedTemplateId("");
                setTemplateContent("");
                setFormData({});
                onSave?.();
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message || "Failed to add note",
                status: "error",
                duration: 5000,
                isClosable: true,
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <Center h="200px">
                <Spinner size="lg" color="teal.500" />
            </Center>
        );
    }

    return (
        <VStack spacing={4} align="stretch">
            {/* --- NEW HEADER WITH STOP RECORDING --- */}
            <HStack justify="space-between" align="center" pt={2}>
                <FormControl flex={1}>
                    <HStack spacing={2}>
                        <FormLabel fontSize="sm" fontWeight="semibold" mb={0}>
                            Select Note
                        </FormLabel>
                        {isRecording && (
                            <HStack mb={1}spacing={2}>
                                <Box w={2} h={2} bg="red.500" borderRadius="full" animation="pulse 1s infinite" />
                                <Text mb={0} fontSize="xs" color="red.500">Recording...</Text>
                                <Button colorScheme="red" size="xs" onClick={stopRecording}>
                                    Stop Recording
                                </Button>
                            </HStack>
                        )}

                    </HStack>
                    <Select
                        placeholder="-- Choose Note --"
                        size="sm"
                        value={selectedTemplateId}
                        onChange={(e) => handleTemplateChange(e.target.value)}
                    >
                        {templates.map((template) => (
                            <option key={template.id} value={template.id}>
                                {template.templateName}
                            </option>
                        ))}
                    </Select>
                </FormControl>

            </HStack>

            {selectedTemplateId && (
                <Box
                    border="1px"
                    borderColor="gray.200"
                    borderRadius="md"
                    p={4}
                    bg="white"
                    maxH="500px"
                    overflowY="auto"
                >
                    {parseTemplate(templateContent)}
                </Box>
            )}

            {!selectedTemplateId && (
                <Box
                    p={8}
                    textAlign="center"
                    bg="gray.50"
                    borderRadius="md"
                    border="2px dashed"
                    borderColor="gray.300"
                >
                    <Text color="gray.500" fontSize="sm">
                        Please select a note to begin
                    </Text>
                </Box>
            )}

            <HStack justify="flex-end" pt={4}>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onCancel}
                    isDisabled={isSaving || isRecording}
                >
                    Cancel
                </Button>
                <Button
                    colorScheme="teal"
                    size="sm"
                    onClick={handleSave}
                    isLoading={isSaving}
                    isDisabled={!selectedTemplateId || isRecording}
                >
                    Save Note
                </Button>
            </HStack>

            {/* Speech Modal */}
            <Modal
                isOpen={showSpeechModal}
                onClose={() => {
                    setShowSpeechModal(false);
                    setTranscribedText("");
                    setIsProcessingSpeech(false);
                }}
                size="lg"
            >
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>Speech Transcription</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody>
                        {isProcessingSpeech ? (
                            <Center py={8}>
                                <VStack spacing={4}>
                                    <Spinner size="lg" color="teal.500" />
                                    <Text fontSize="sm" color="gray.600">
                                        Processing speech...
                                    </Text>
                                </VStack>
                            </Center>
                        ) : (
                            <VStack spacing={4} align="stretch">
                                <Box
                                    p={4}
                                    bg="gray.50"
                                    borderRadius="md"
                                    borderLeft="4px"
                                    borderColor="teal.500"
                                >
                                    <Text fontSize="sm" fontWeight="semibold" mb={2}>
                                        Transcribed Text:
                                    </Text>
                                    <Textarea
                                        size="sm"
                                        value={transcribedText}
                                        onChange={(e) => setTranscribedText(e.target.value)}
                                        placeholder="Transcribed text will appear here..."
                                        minH="100px"
                                    />
                                </Box>
                            </VStack>
                        )}
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="ghost"
                            mr={3}
                            onClick={() => {
                                setShowSpeechModal(false);
                                setTranscribedText("");
                                setSelectedField(null);
                            }}
                            isDisabled={isProcessingSpeech}
                        >
                            Cancel
                        </Button>
                        <Button
                            colorScheme="teal"
                            onClick={async () => {
                                await handleUseSpeech();
                            }}
                            isDisabled={!transcribedText.trim() || isProcessingSpeech}
                            isLoading={isProcessingSpeech}
                        >
                            Insert Text
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* Physical Examination Modal */}
            <Modal
                isOpen={showPhysicalExamModal}
                onClose={() => {
                    setShowPhysicalExamModal(false);
                    setPhysicalExamData({});
                    setOtherFindings("");
                    setCurrentExamField(null);
                }}
                size="4xl"
            >
                <ModalOverlay />
                <ModalContent maxH="90vh" overflowY="auto">
                    <ModalHeader>
                        <Text fontSize="lg" fontWeight="bold" color="teal.700">
                            Physical Examination
                        </Text>
                    </ModalHeader>
                    <ModalCloseButton />
                    <ModalBody pb={6}>
                        <VStack spacing={4} align="stretch">
                            {physicalExamConfig && getActivePhysicalExams().length > 0 && (
                                <Card boxShadow="sm">
                                    <CardBody>
                                        <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={3}>
                                            Select Findings
                                        </Text>
                                        <Box display="grid" gridTemplateColumns="repeat(2, 1fr)" gap={3}>
                                            {getActivePhysicalExams().map((section) => (
                                                <Box
                                                    key={section.id}
                                                    bg="white"
                                                    p={3}
                                                    borderRadius="md"
                                                    borderWidth={1}
                                                    borderColor="gray.200"
                                                >
                                                    <Text fontWeight="semibold" fontSize="xs" color="teal.600" mb={2}>
                                                        {section.label}
                                                    </Text>
                                                    <Wrap spacing={1.5}>
                                                        {section.findings.map((finding: string) => {
                                                            const status = physicalExamData[section.id]?.[finding];
                                                            let bgColor = "white";
                                                            if (status === "normal") {
                                                                bgColor = "green.50";
                                                            } else if (status === "abnormal") {
                                                                bgColor = "red.50";
                                                            }
                                                            return (
                                                                <WrapItem key={finding}>
                                                                    <Box position="relative" role="group">
                                                                        <Button
                                                                            size="xs"
                                                                            fontSize="9px"
                                                                            colorScheme={status === "normal" ? "green" : status === "abnormal" ? "red" : "gray"}
                                                                            variant="outline"
                                                                            bg={status ? bgColor : "white"}
                                                                            onClick={() => {
                                                                                let newStatus: "normal" | "abnormal" | undefined;
                                                                                if (!status) {
                                                                                    newStatus = "normal";
                                                                                } else if (status === "normal") {
                                                                                    newStatus = "abnormal";
                                                                                } else {
                                                                                    newStatus = undefined;
                                                                                }
                                                                                setPhysicalExamData(prev => ({
                                                                                    ...prev,
                                                                                    [section.id]: {
                                                                                        ...prev[section.id],
                                                                                        ...(newStatus ? { [finding]: newStatus } :
                                                                                            (() => {
                                                                                                const { [finding]: removed, ...rest } = prev[section.id] || {};
                                                                                                return rest;
                                                                                            })()
                                                                                        ),
                                                                                    },
                                                                                }));
                                                                            }}
                                                                            px={1}
                                                                            minW="50px"
                                                                            position="relative"
                                                                            _hover={{ transform: "scale(1.02)" }}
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
                                                                                display="flex"
                                                                                alignItems="center"
                                                                                justifyContent="center"
                                                                                cursor="pointer"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    updatePhysicalExam(section.id, finding, "normal");
                                                                                }}
                                                                                _hover={{ bg: "green.500" }}
                                                                                transition="background 0.2s"
                                                                            />
                                                                            <Box
                                                                                flex="1"
                                                                                bg="red.400"
                                                                                display="flex"
                                                                                alignItems="center"
                                                                                justifyContent="center"
                                                                                cursor="pointer"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    updatePhysicalExam(section.id, finding, "abnormal");
                                                                                }}
                                                                                _hover={{ bg: "red.500" }}
                                                                                transition="background 0.2s"
                                                                            />
                                                                        </Box>
                                                                    </Box>
                                                                </WrapItem>
                                                            );
                                                        })}
                                                    </Wrap>
                                                </Box>
                                            ))}
                                        </Box>
                                    </CardBody>
                                </Card>
                            )}
                        </VStack>
                    </ModalBody>
                    <ModalFooter>
                        <Button
                            variant="ghost"
                            mr={3}
                            onClick={() => {
                                setShowPhysicalExamModal(false);
                                setPhysicalExamData({});
                                setOtherFindings("");
                                setCurrentExamField(null);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button colorScheme="teal" onClick={handleSavePhysicalExam}>
                            Apply Findings
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </VStack>
    );
};