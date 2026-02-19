import React, { useState } from 'react';
import {
    Box,
    Button,
    Container,
    Flex,
    Grid,
    Heading,
    Text,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalCloseButton,
    Radio,
    RadioGroup,
    Stack,
    Input,
    FormControl,
    FormLabel,
    FormErrorMessage,
    Badge,
    Icon,
    VStack,
    HStack,
    Divider,
    useDisclosure,
    Spinner,
} from '@chakra-ui/react';

interface NIHSSFormData {
    loc?: number;
    gaze?: number;
    visual?: number;
    facial?: number;
    armLeft?: number;
    armRight?: number;
    legLeft?: number;
    legRight?: number;
    ataxia?: number;
    sensory?: number;
    language?: number;
    dysarthria?: number;
    extinction?: number;
}

interface NIHSSFormProps {
    formData: NIHSSFormData;
    setFormData: (data: NIHSSFormData) => void;
}

const NIHSSForm: React.FC<NIHSSFormProps> = ({ formData, setFormData }) => {
    return (
        <VStack spacing={3} align="stretch">
            <ScoreRadioGroup
                label="LOC (0-3)"
                max={3}
                value={formData.loc}
                onChange={(v) => setFormData({ ...formData, loc: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Gaze (0-2)"
                max={2}
                value={formData.gaze}
                onChange={(v) => setFormData({ ...formData, gaze: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Visual (0-3)"
                max={3}
                value={formData.visual}
                onChange={(v) => setFormData({ ...formData, visual: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Facial (0-3)"
                max={3}
                value={formData.facial}
                onChange={(v) => setFormData({ ...formData, facial: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Arm (Left) (0-4)"
                max={4}
                value={formData.armLeft}
                onChange={(v) => setFormData({ ...formData, armLeft: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Arm (Right) (0-4)"
                max={4}
                value={formData.armRight}
                onChange={(v) => setFormData({ ...formData, armRight: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Leg (Left) (0-4)"
                max={4}
                value={formData.legLeft}
                onChange={(v) => setFormData({ ...formData, legLeft: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Leg (Right) (0-4)"
                max={4}
                value={formData.legRight}
                onChange={(v) => setFormData({ ...formData, legRight: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Ataxia (0-2)"
                max={2}
                value={formData.ataxia}
                onChange={(v) => setFormData({ ...formData, ataxia: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Sensory (0-2)"
                max={2}
                value={formData.sensory}
                onChange={(v) => setFormData({ ...formData, sensory: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Language (0-3)"
                max={3}
                value={formData.language}
                onChange={(v) => setFormData({ ...formData, language: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Dysarthria (0-2)"
                max={2}
                value={formData.dysarthria}
                onChange={(v) => setFormData({ ...formData, dysarthria: v })}
                isRequired={true}
            />
            <ScoreRadioGroup
                label="Extinction (0-2)"
                max={2}
                value={formData.extinction}
                onChange={(v) => setFormData({ ...formData, extinction: v })}
                isRequired={true}
            />
        </VStack>
    );
};

const calculatorData = [
    {
        name: "NIHSS",
        description: "Stroke severity assessment scale",
        range: "0-42",
        color: "blue",
        icon: "🧠",
    },
    {
        name: "CHA₂DS₂-VASc Score",
        description: "Stroke risk in atrial fibrillation",
        range: "0-9",
        color: "red",
        icon: "❤️",
    },
    {
        name: "HAS-BLED Score",
        description: "Bleeding risk on anticoagulation",
        range: "0-9",
        color: "orange",
        icon: "💧",
    },
    {
        name: "Wells Score for DVT",
        description: "Deep vein thrombosis probability",
        range: "0-8",
        color: "purple",
        icon: "🚶",
    },
    {
        name: "QSOFA",
        description: "Quick sepsis-related organ failure",
        range: "0-3",
        color: "pink",
        icon: "⚡",
    },
    {
        name: "GCS",
        description: "Consciousness level evaluation",
        range: "3-15",
        color: "cyan",
        icon: "👁️",
    },
    {
        name: "CURB-65",
        description: "Pneumonia severity indicator",
        range: "0-5",
        color: "green",
        icon: "💨",
    },
    {
        name: "APGAR Score",
        description: "Newborn condition assessment",
        range: "0-10",
        color: "pink",
        icon: "👶",
    },
    {
        name: "Framingham Risk Score",
        description: "10-year cardiovascular risk",
        range: "0-30%",
        color: "orange",
        icon: "📊",
    },
    {
        name: "PERC Rule",
        description: "Pulmonary embolism rule-out",
        range: "0-8",
        color: "yellow",
        icon: "⚠️",
    },
    {
        name: "SOFA",
        description: "Sequential organ failure assessment",
        range: "0-24",
        color: "teal",
        icon: "🏥",
    },
];

interface ScoreRadioGroupProps {
    label: string;
    max: number;
    value?: number;
    onChange: (value: number) => void;
    isRequired?: boolean;
}

const ScoreRadioGroup: React.FC<ScoreRadioGroupProps> = ({ label, max, value, onChange, isRequired }) => {
    return (
        <FormControl isRequired={isRequired}>
            <FormLabel fontWeight="semibold" textAlign="left">{label}</FormLabel>
            <RadioGroup value={value?.toString()} onChange={(v) => onChange(parseInt(v))}>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                    {[...Array(max + 1)].map((_, i) => (
                        <Box
                            key={i}
                            as="label"
                            cursor="pointer"
                            borderWidth="2px"
                            borderColor={value === i ? '#1b6b52' : 'gray.200'}
                            borderRadius="lg"
                            bg={value === i ? 'teal.50' : 'white'}
                            transition="all 0.2s"
                            _hover={{ borderColor: '#165843', transform: 'scale(1.05)' }}
                            display="flex"
                            justifyContent="center"
                            alignItems="center"
                            w="44px"
                            h="44px"
                        >
                            <Radio value={i.toString()} display="none" />
                            <Text fontSize="md" lineHeight="1" fontWeight="medium" m={0} p={0} color={value === i ? '#1b6b52' : 'gray.700'}>{i}</Text>
                        </Box>
                    ))}
                </Stack>
            </RadioGroup>
        </FormControl>
    );
};

interface BooleanFieldProps {
    label: string;
    value?: boolean;
    onChange: (value: boolean) => void;
}

const BooleanField: React.FC<BooleanFieldProps> = ({ label, value, onChange }) => {
    return (
        <FormControl isRequired>
            <FormLabel fontWeight="semibold" mb={3}>{label}</FormLabel>
            <HStack spacing={3} mt={2}>
                <Box
                    cursor="pointer"
                    borderWidth="2px"
                    borderColor={value === true ? '#1b6b52' : 'gray.200'}
                    borderRadius="lg"
                    px={4}
                    py={2}
                    bg={value === true ? 'teal.50' : 'white'}
                    transition="all 0.2s"
                    flex={1}
                    textAlign="center"
                    minH="40px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    _hover={{ borderColor: '#165843', transform: 'scale(1.02)' }}
                    onClick={() => onChange(true)}
                >
                    <Text
                        color={value === true ? '#1b6b52' : 'gray.700'}
                        fontWeight={value === true ? 'semibold' : 'normal'}
                        lineHeight="1"
                        m={0}
                        p={0}
                    >
                        Yes
                    </Text>
                </Box>
                <Box
                    cursor="pointer"
                    borderWidth="2px"
                    borderColor={value === false ? 'red.500' : 'gray.200'}
                    borderRadius="lg"
                    px={4}
                    py={2}
                    bg={value === false ? 'red.50' : 'white'}
                    transition="all 0.2s"
                    flex={1}
                    textAlign="center"
                    minH="40px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    _hover={{ borderColor: 'red.400', transform: 'scale(1.02)' }}
                    onClick={() => onChange(false)}
                >
                    <Text
                        color={value === false ? 'red.600' : 'gray.700'}
                        fontWeight={value === false ? 'semibold' : 'normal'}
                        lineHeight="1"
                        m={0}
                        p={0}
                    >
                        No
                    </Text>
                </Box>
            </HStack>
        </FormControl>
    );
};

interface Calculator {
    name: string;
    description: string;
    range: string;
    color: string;
    icon: string;
}

interface CalculatorCardProps {
    calculator: Calculator;
    onClick: () => void;
}

const CalculatorCard: React.FC<CalculatorCardProps> = ({ calculator, onClick }) => {
    return (
        <Box
            bg="white"
            borderRadius="xl"
            p={6}
            cursor="pointer"
            boxShadow="md"
            onClick={onClick}
            borderWidth="2px"
            borderColor="transparent"
            position="relative"
            overflow="hidden"
            h="full"
            display="flex"
            flexDirection="column"
        >
            <VStack spacing={4} align="center" position="relative" zIndex={1} flex="1" justify="space-between">
                <VStack spacing={4} align="center">
                    {/* Icon with gradient background */}
                    <Box
                        p={4}
                        bgGradient="linear(135deg, #1b6b52, #165843)"
                        borderRadius="2xl"
                        fontSize="3xl"
                        boxShadow="lg"
                    >
                        {calculator.icon}
                    </Box>

                    <VStack spacing={1} align="center" textAlign="center" w="full">
                        <Heading size="md" color="gray.800" lineHeight="1.3" display="flex" alignItems="center">
                            {calculator.name}
                        </Heading>
                    </VStack>
                </VStack>

                {/* Range Badge */}
                <Badge
                    colorScheme="teal"
                    fontSize="xs"
                    px={3}
                    py={1}
                    borderRadius="full"
                    fontWeight="semibold"
                >
                    Range: {calculator.range}
                </Badge>
            </VStack>
        </Box>
    );
};

interface CHA2DS2VAScFormData {
    age?: string;
    sex?: string;
    chf?: boolean;
    htn?: boolean;
    diabetes?: boolean;
    stroke?: boolean;
    vascular?: boolean;
}

interface CHA2DS2VAScFormProps {
    formData: CHA2DS2VAScFormData;
    setFormData: (data: CHA2DS2VAScFormData) => void;
}

const CHA2DS2VAScForm: React.FC<CHA2DS2VAScFormProps> = ({ formData, setFormData }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Age</FormLabel>
                <Input
                    type="number"
                    value={formData.age || ''}
                    min={0}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="Enter age"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Sex</FormLabel>
                <Stack direction="row" spacing={3}>
                    {['male', 'female'].map((sex) => (
                        <Box
                            key={sex}
                            cursor="pointer"
                            borderWidth="2px"
                            borderColor={formData.sex === sex ? '#1b6b52' : 'gray.200'}
                            borderRadius="lg"
                            px={4}
                            py={2}
                            bg={formData.sex === sex ? 'teal.50' : 'white'}
                            flex={1}
                            textAlign="center"
                            transition="all 0.2s"
                            _hover={{ borderColor: '#165843' }}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            onClick={() => setFormData({ ...formData, sex: sex })}
                        >

                            <Text
                                textTransform="capitalize"
                                color={formData.sex === sex ? '#1b6b52' : 'gray.700'}
                                fontWeight={formData.sex === sex ? 'semibold' : 'normal'}
                                lineHeight="1"
                                m={0}
                                p={0}
                            >
                                {sex}
                            </Text>
                        </Box>
                    ))}
                </Stack>
            </FormControl>

            <BooleanField
                label="Congestive Heart Failure (CHF)"
                value={formData.chf}
                onChange={(v) => setFormData({ ...formData, chf: v })}
            />

            <BooleanField
                label="Hypertension (HTN)"
                value={formData.htn}
                onChange={(v) => setFormData({ ...formData, htn: v })}
            />

            <BooleanField
                label="Diabetes Mellitus"
                value={formData.diabetes}
                onChange={(v) => setFormData({ ...formData, diabetes: v })}
            />

            <BooleanField
                label="Prior Stroke / TIA"
                value={formData.stroke}
                onChange={(v) => setFormData({ ...formData, stroke: v })}
            />

            <BooleanField
                label="Vascular Disease"
                value={formData.vascular}
                onChange={(v) => setFormData({ ...formData, vascular: v })}
            />
        </VStack>
    );
};

interface HASBLEDFormData {
    age?: string;
    hypertension?: boolean;
    abnormalRenalFunction?: boolean;
    abnormalLiverFunction?: boolean;
    strokeHistory?: boolean;
    bleedingHistory?: boolean;
    labileINR?: boolean;
    medicationUsage?: boolean;
    alcoholUse?: boolean;
}

interface HASBLEDFormProps {
    formData: HASBLEDFormData;
    setFormData: (data: HASBLEDFormData) => void;
    showValidation?: boolean;
}

const HASBLEDForm: React.FC<HASBLEDFormProps> = ({ formData, setFormData, showValidation }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired isInvalid={showValidation && !formData.age}>
                <FormLabel fontWeight="semibold">Age</FormLabel>
                <Input
                    type="number"
                    value={formData.age || ''}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="Enter age"
                    required
                />
                {showValidation && !formData.age && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <BooleanField
                label="Hypertension (HTN)"
                value={formData.hypertension}
                onChange={(v) => setFormData({ ...formData, hypertension: v })}
            />

            <BooleanField
                label="Liver Disease"
                value={formData.abnormalLiverFunction}
                onChange={(v) => setFormData({ ...formData, abnormalLiverFunction: v })}
            />

            <BooleanField
                label="Renal Disease"
                value={formData.abnormalRenalFunction}
                onChange={(v) => setFormData({ ...formData, abnormalRenalFunction: v })}
            />

            <BooleanField
                label="Stroke"
                value={formData.strokeHistory}
                onChange={(v) => setFormData({ ...formData, strokeHistory: v })}
            />

            <BooleanField
                label="Bleeding History"
                value={formData.bleedingHistory}
                onChange={(v) => setFormData({ ...formData, bleedingHistory: v })}
            />

            <BooleanField
                label="Labile INR"
                value={formData.labileINR}
                onChange={(v) => setFormData({ ...formData, labileINR: v })}
            />

            <BooleanField
                label="Drug/Medication Usage"
                value={formData.medicationUsage}
                onChange={(v) => setFormData({ ...formData, medicationUsage: v })}
            />

            <BooleanField
                label="Alcohol"
                value={formData.alcoholUse}
                onChange={(v) => setFormData({ ...formData, alcoholUse: v })}
            />
        </VStack>
    );
};

interface WellsDVTFormData {
    activeCancer?: boolean;
    paralysisParesis?: boolean;
    bedridden?: boolean;
    localizedTenderness?: boolean;
    entireLegSwollen?: boolean;
    calfSwelling?: boolean;
    pittingEdema?: boolean;
    collateralVeins?: boolean;
    previousDVT?: boolean;
    alternativeDiagnosis?: boolean;
}

interface WellsDVTFormProps {
    formData: WellsDVTFormData;
    setFormData: (data: WellsDVTFormData) => void;
}

const WellsDVTForm: React.FC<WellsDVTFormProps> = ({ formData, setFormData }) => {
    return (
        <VStack spacing={3} align="stretch">
            <BooleanField
                label="Active Cancer"
                value={formData.activeCancer}
                onChange={(v) => setFormData({ ...formData, activeCancer: v })}
            />

            <BooleanField
                label="Paralysis or Recent Cast"
                value={formData.paralysisParesis}
                onChange={(v) => setFormData({ ...formData, paralysisParesis: v })}
            />

            <BooleanField
                label="Bedridden or Recent Surgery"
                value={formData.bedridden}
                onChange={(v) => setFormData({ ...formData, bedridden: v })}
            />

            <BooleanField
                label="Localized Tenderness"
                value={formData.localizedTenderness}
                onChange={(v) => setFormData({ ...formData, localizedTenderness: v })}
            />

            <BooleanField
                label="Leg Swelling"
                value={formData.entireLegSwollen}
                onChange={(v) => setFormData({ ...formData, entireLegSwollen: v })}
            />

            <BooleanField
                label="Calf Swelling"
                value={formData.calfSwelling}
                onChange={(v) => setFormData({ ...formData, calfSwelling: v })}
            />

            <BooleanField
                label="Pitting Edema"
                value={formData.pittingEdema}
                onChange={(v) => setFormData({ ...formData, pittingEdema: v })}
            />

            <BooleanField
                label="Collateral Superficial Veins"
                value={formData.collateralVeins}
                onChange={(v) => setFormData({ ...formData, collateralVeins: v })}
            />

            <BooleanField
                label="Previous DVT"
                value={formData.previousDVT}
                onChange={(v) => setFormData({ ...formData, previousDVT: v })}
            />

            <BooleanField
                label="Alternate Diagnosis Likely"
                value={formData.alternativeDiagnosis}
                onChange={(v) => setFormData({ ...formData, alternativeDiagnosis: v })}
            />
        </VStack>
    );
};

interface CURB65FormData {
    confusion?: boolean;
    bun?: string;
    respiratoryRate?: string;
    systolicBP?: string;
    diastolicBP?: string;
    age?: string;
}

interface CURB65FormProps {
    formData: CURB65FormData;
    setFormData: (data: CURB65FormData) => void;
    showValidation?: boolean;
}

const CURB65Form: React.FC<CURB65FormProps> = ({ formData, setFormData, showValidation }) => {
    return (
        <VStack spacing={3} align="stretch">
            <BooleanField
                label="Confusion"
                value={formData.confusion}
                onChange={(v) => setFormData({ ...formData, confusion: v })}
            />

            <FormControl isRequired isInvalid={showValidation && !formData.bun}>
                <FormLabel fontWeight="semibold">Urea (mg/dL)</FormLabel>
                <Input
                    type="number"
                    value={formData.bun || ''}
                    onChange={(e) => setFormData({ ...formData, bun: e.target.value })}
                    placeholder="Enter urea level"
                    required
                />
                {showValidation && !formData.bun && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.respiratoryRate}>
                <FormLabel fontWeight="semibold">Respiratory Rate</FormLabel>
                <Input
                    type="number"
                    value={formData.respiratoryRate || ''}
                    onChange={(e) => setFormData({ ...formData, respiratoryRate: e.target.value })}
                    placeholder="Enter RR"
                    required
                />
                {showValidation && !formData.respiratoryRate && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.systolicBP}>
                <FormLabel fontWeight="semibold">Systolic BP</FormLabel>
                <Input
                    type="number"
                    value={formData.systolicBP || ''}
                    onChange={(e) => setFormData({ ...formData, systolicBP: e.target.value })}
                    placeholder="Enter SBP"
                    required
                />
                {showValidation && !formData.systolicBP && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.diastolicBP}>
                <FormLabel fontWeight="semibold">Diastolic BP</FormLabel>
                <Input
                    type="number"
                    value={formData.diastolicBP || ''}
                    onChange={(e) => setFormData({ ...formData, diastolicBP: e.target.value })}
                    placeholder="Enter DBP"
                    required
                />
                {showValidation && !formData.diastolicBP && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.age}>
                <FormLabel fontWeight="semibold">Age</FormLabel>
                <Input
                    type="number"
                    value={formData.age || ''}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="Enter age"
                    required
                />
                {showValidation && !formData.age && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>
        </VStack>
    );
};

interface APGARFormData {
    timePoint?: string;
    appearance?: number;
    pulse?: number;
    grimace?: number;
    activity?: number;
    respiration?: number;
}

interface APGARFormProps {
    formData: APGARFormData;
    setFormData: (data: APGARFormData) => void;
    showValidation?: boolean;
}

const APGARForm: React.FC<APGARFormProps> = ({ formData, setFormData, showValidation }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired isInvalid={showValidation && !formData.timePoint}>
                <FormLabel fontWeight="semibold">Time Point</FormLabel>
                <Input
                    type="text"
                    value={formData.timePoint || ''}
                    onChange={(e) => setFormData({ ...formData, timePoint: e.target.value })}
                    placeholder="e.g. 1_min or 5_min"
                    required
                />
                {showValidation && !formData.timePoint && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <ScoreRadioGroup
                label="Appearance (0-2)"
                max={2}
                value={formData.appearance}
                onChange={(v) => setFormData({ ...formData, appearance: v })}
                isRequired={true}
            />

            <ScoreRadioGroup
                label="Pulse (0-2)"
                max={2}
                value={formData.pulse}
                onChange={(v) => setFormData({ ...formData, pulse: v })}
                isRequired={true}
            />

            <ScoreRadioGroup
                label="Grimace (Reflex Irritability) (0-2)"
                max={2}
                value={formData.grimace}
                onChange={(v) => setFormData({ ...formData, grimace: v })}
                isRequired={true}
            />

            <ScoreRadioGroup
                label="Activity (Muscle Tone) (0-2)"
                max={2}
                value={formData.activity}
                onChange={(v) => setFormData({ ...formData, activity: v })}
                isRequired={true}
            />

            <ScoreRadioGroup
                label="Respiration (0-2)"
                max={2}
                value={formData.respiration}
                onChange={(v) => setFormData({ ...formData, respiration: v })}
                isRequired={true}
            />
        </VStack>
    );
};

interface FraminghamFormData {
    age?: string;
    sex?: string;
    totalCholesterol?: string;
    hdlCholesterol?: string;
    systolicBP?: string;
    onBPTreatment?: boolean;
    smoker?: boolean;
    diabetic?: boolean;
}

interface FraminghamFormProps {
    formData: FraminghamFormData;
    setFormData: (data: FraminghamFormData) => void;
    showValidation?: boolean;
}

const FraminghamForm: React.FC<FraminghamFormProps> = ({ formData, setFormData, showValidation }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Age</FormLabel>
                <Input
                    type="number"
                    value={formData.age || ''}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="Enter age"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Sex</FormLabel>
                <Stack direction="row" spacing={3} justifyContent="flex-start">
                    {['male', 'female'].map((sex) => (
                        <Box
                            key={sex}
                            cursor="pointer"
                            borderWidth="2px"
                            borderColor={formData.sex === sex ? '#1b6b52' : 'gray.200'}
                            borderRadius="lg"
                            px={4}
                            py={2}
                            bg={formData.sex === sex ? 'teal.50' : 'white'}
                            textAlign="center"
                            transition="all 0.2s"
                            _hover={{ borderColor: '#165843' }}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            onClick={() => setFormData({ ...formData, sex: sex })}
                            ml={sex === 'female' ? 4 : 0}
                            minW="120px"
                        >
                            <Text
                                textTransform="capitalize"
                                color={formData.sex === sex ? '#1b6b52' : 'gray.700'}
                                fontWeight={formData.sex === sex ? 'semibold' : 'normal'}
                                lineHeight="1"
                                m={0}
                                p={0}
                            >
                                {sex}
                            </Text>
                        </Box>
                    ))}
                </Stack>
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Total Cholesterol (mg/dL)</FormLabel>
                <Input
                    type="number"
                    value={formData.totalCholesterol || ''}
                    onChange={(e) => setFormData({ ...formData, totalCholesterol: e.target.value })}
                    placeholder="e.g. 200"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">HDL Cholesterol (mg/dL)</FormLabel>
                <Input
                    type="number"
                    value={formData.hdlCholesterol || ''}
                    onChange={(e) => setFormData({ ...formData, hdlCholesterol: e.target.value })}
                    placeholder="e.g. 55"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Systolic BP (SBP)</FormLabel>
                <Input
                    type="number"
                    value={formData.systolicBP || ''}
                    onChange={(e) => setFormData({ ...formData, systolicBP: e.target.value })}
                    placeholder="e.g. 120"
                />
            </FormControl>

            <BooleanField
                label="BP Treated"
                value={formData.onBPTreatment}
                onChange={(v) => setFormData({ ...formData, onBPTreatment: v })}
            />

            <BooleanField
                label="Smoker"
                value={formData.smoker}
                onChange={(v) => setFormData({ ...formData, smoker: v })}
            />

            <BooleanField
                label="Diabetes"
                value={formData.diabetic}
                onChange={(v) => setFormData({ ...formData, diabetic: v })}
            />
        </VStack>
    );
};

interface PERCFormData {
    age?: string;
    heartRate?: string;
    oxygenSaturation?: string;
    hemoptysis?: boolean;
    hormoneUse?: boolean;
    priorPEorDVT?: boolean;
    unilateralLegSwelling?: boolean;
    recentSurgeryTrauma?: boolean;
}

interface PERCFormProps {
    formData: PERCFormData;
    setFormData: (data: PERCFormData) => void;
}

const PERCForm: React.FC<PERCFormProps> = ({ formData, setFormData }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Age</FormLabel>
                <Input
                    type="number"
                    value={formData.age || ''}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="Enter patient age"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Heart Rate (HR)</FormLabel>
                <Input
                    type="number"
                    value={formData.heartRate || ''}
                    onChange={(e) => setFormData({ ...formData, heartRate: e.target.value })}
                    placeholder="e.g. 85"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">O₂ Saturation (%)</FormLabel>
                <Input
                    type="number"
                    value={formData.oxygenSaturation || ''}
                    onChange={(e) => setFormData({ ...formData, oxygenSaturation: e.target.value })}
                    placeholder="e.g. 98"
                />
            </FormControl>

            <BooleanField
                label="Hemoptysis"
                value={formData.hemoptysis}
                onChange={(v) => setFormData({ ...formData, hemoptysis: v })}
            />

            <BooleanField
                label="Estrogen Use"
                value={formData.hormoneUse}
                onChange={(v) => setFormData({ ...formData, hormoneUse: v })}
            />

            <BooleanField
                label="Prior DVT or PE"
                value={formData.priorPEorDVT}
                onChange={(v) => setFormData({ ...formData, priorPEorDVT: v })}
            />

            <BooleanField
                label="Unilateral Leg Swelling"
                value={formData.unilateralLegSwelling}
                onChange={(v) => setFormData({ ...formData, unilateralLegSwelling: v })}
            />

            <BooleanField
                label="Recent Trauma or Surgery"
                value={formData.recentSurgeryTrauma}
                onChange={(v) => setFormData({ ...formData, recentSurgeryTrauma: v })}
            />
        </VStack>
    );
};

interface SOFAFormData {
    pao2fio2Ratio?: string;
    plateletCount?: string;
    bilirubin?: string;
    map?: string;
    onVasopressor?: boolean;
    creatinine?: string;
    gcs?: string;
}

interface SOFAFormProps {
    formData: SOFAFormData;
    setFormData: (data: SOFAFormData) => void;
    showValidation?: boolean;
}

const SOFAForm: React.FC<SOFAFormProps> = ({ formData, setFormData, showValidation }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired isInvalid={showValidation && !formData.pao2fio2Ratio}>
                <FormLabel fontWeight="semibold">PaO₂/FiO₂ Ratio</FormLabel>
                <Input
                    type="number"
                    value={formData.pao2fio2Ratio || ''}
                    onChange={(e) => setFormData({ ...formData, pao2fio2Ratio: e.target.value })}
                    placeholder="Enter ratio"
                    required
                />
                {showValidation && !formData.pao2fio2Ratio && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.plateletCount}>
                <FormLabel fontWeight="semibold">Platelet Count (×10³/μL)</FormLabel>
                <Input
                    type="number"
                    value={formData.plateletCount || ''}
                    onChange={(e) => setFormData({ ...formData, plateletCount: e.target.value })}
                    placeholder="Enter platelet count"
                    required
                />
                {showValidation && !formData.plateletCount && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.bilirubin}>
                <FormLabel fontWeight="semibold">Bilirubin (mg/dL)</FormLabel>
                <Input
                    type="number"
                    step="0.1"
                    value={formData.bilirubin || ''}
                    onChange={(e) => setFormData({ ...formData, bilirubin: e.target.value })}
                    placeholder="e.g., 2.5"
                    required
                />
                {showValidation && !formData.bilirubin && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.map}>
                <FormLabel fontWeight="semibold">MAP (Mean Arterial Pressure)</FormLabel>
                <Input
                    type="number"
                    value={formData.map || ''}
                    onChange={(e) => setFormData({ ...formData, map: e.target.value })}
                    placeholder="Enter MAP"
                    required
                />
                {showValidation && !formData.map && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <BooleanField
                label="On Vasopressor"
                value={formData.onVasopressor}
                onChange={(v) => setFormData({ ...formData, onVasopressor: v })}
            />

            <FormControl isRequired isInvalid={showValidation && !formData.creatinine}>
                <FormLabel fontWeight="semibold">Creatinine (mg/dL)</FormLabel>
                <Input
                    type="number"
                    step="0.1"
                    value={formData.creatinine || ''}
                    onChange={(e) => setFormData({ ...formData, creatinine: e.target.value })}
                    placeholder="e.g., 2.8"
                    required
                />
                {showValidation && !formData.creatinine && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>

            <FormControl isRequired isInvalid={showValidation && !formData.gcs}>
                <FormLabel fontWeight="semibold">Glasgow Coma Scale</FormLabel>
                <Input
                    type="number"
                    value={formData.gcs || ''}
                    onChange={(e) => setFormData({ ...formData, gcs: e.target.value })}
                    placeholder="Enter GCS (3-15)"
                    min={3}
                    max={15}
                    required
                />
                {showValidation && !formData.gcs && (
                    <FormErrorMessage>Please fill in this field.</FormErrorMessage>
                )}
            </FormControl>
        </VStack>
    );
};

interface QSOFAFormData {
    gcs?: string;
    rr?: string;
    sbp?: string;
}

interface QSOFAFormProps {
    formData: QSOFAFormData;
    setFormData: (data: QSOFAFormData) => void;
}

const QSOFAForm: React.FC<QSOFAFormProps> = ({ formData, setFormData }) => {
    return (
        <VStack spacing={3} align="stretch">
            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Glasgow Coma Scale (GCS)</FormLabel>
                <Input
                    type="number"
                    value={formData.gcs || ''}
                    onChange={(e) => setFormData({ ...formData, gcs: e.target.value })}
                    placeholder="Enter GCS"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Respiratory Rate</FormLabel>
                <Input
                    type="number"
                    value={formData.rr || ''}
                    onChange={(e) => setFormData({ ...formData, rr: e.target.value })}
                    placeholder="Enter RR"
                />
            </FormControl>

            <FormControl isRequired>
                <FormLabel fontWeight="semibold">Systolic BP (SBP)</FormLabel>
                <Input
                    type="number"
                    value={formData.sbp || ''}
                    onChange={(e) => setFormData({ ...formData, sbp: e.target.value })}
                    placeholder="Enter SBP"
                />
            </FormControl>
        </VStack>
    );
};

interface GCSFormData {
    eye?: number;
    verbal?: number;
    motor?: number;
}

interface GCSFormProps {
    formData: GCSFormData;
    setFormData: (data: GCSFormData) => void;
}

const GCSForm: React.FC<GCSFormProps> = ({ formData, setFormData }) => {
    return (
        <VStack spacing={3} align="stretch">
            <ScoreRadioGroup
                label="Eye Opening"
                max={4}
                value={formData.eye}
                onChange={(v) => setFormData({ ...formData, eye: v })}
                isRequired={true}
            />

            <ScoreRadioGroup
                label="Verbal Response"
                max={5}
                value={formData.verbal}
                onChange={(v) => setFormData({ ...formData, verbal: v })}
                isRequired={true}
            />

            <ScoreRadioGroup
                label="Motor Response"
                max={6}
                value={formData.motor}
                onChange={(v) => setFormData({ ...formData, motor: v })}
                isRequired={true}
            />
        </VStack>
    );
};

interface Result {
    score: number | string;
    interpretation: string;
}

interface ResultCardProps {
    result: Result | null;
    calculator: Calculator;
    onReset: () => void;
    onClose: () => void;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, calculator, onReset, onClose }) => {
    const score = result?.score || 'N/A';
    const interpretation = result?.interpretation || '';

    const getCategory = () => {
        const numScore = parseFloat(String(score));
        if (isNaN(numScore)) return 'N/A';
        if (numScore === 0) return 'Minimal';
        if (numScore <= 2) return 'Low';
        if (numScore <= 5) return 'Moderate';
        if (numScore <= 10) return 'High';
        return 'Very High';
    };

    const getCategoryColorScheme = () => {
        const category = getCategory().toLowerCase();
        const colors: Record<string, string> = {
            minimal: 'green',
            low: 'green',
            moderate: 'orange',
            high: 'red',
            'very high': 'red',
            'n/a': 'gray',
        };
        return colors[category] || 'gray';
    };

    const category = getCategory();
    const categoryColorScheme = getCategoryColorScheme();

    return (
        <VStack spacing={3} align="stretch">
            {/* Score Display Card */}
            <Box
                bgGradient="linear(135deg, #1b6b52, #165843)"
                p={4}
                borderRadius="2xl"
                textAlign="center"
                boxShadow="xl"
                position="relative"
                overflow="hidden"
            >
                {/* Decorative elements */}
                <Box
                    position="absolute"
                    top="-20%"
                    right="-10%"
                    width="200px"
                    height="200px"
                    borderRadius="full"
                    bg="whiteAlpha.100"
                    filter="blur(40px)"
                />

                <Flex justify="center" mb={4} position="relative" zIndex={1}>
                    <Box
                        w="64px"
                        h="64px"
                        bg="white"
                        borderRadius="full"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        fontSize="3xl"
                        boxShadow="lg"
                        color="#1b6b52"
                    >
                        ✓
                    </Box>
                </Flex>

                <Heading size="md" color="white" mb={2} position="relative" zIndex={1}>
                    Calculation Complete!
                </Heading>
                <Text fontSize="sm" color="whiteAlpha.900" mb={6} position="relative" zIndex={1}>
                    {calculator.name}
                </Text>

                <Divider mb={6} borderColor="whiteAlpha.300" />

                <Text fontSize="xs" fontWeight="semibold" color="whiteAlpha.800" letterSpacing="wider" mb={3} position="relative" zIndex={1}>
                    SCORE
                </Text>
                <Heading size="3xl" color="white" mb={4} position="relative" zIndex={1}>
                    {score}
                </Heading>

                <Badge
                    colorScheme={categoryColorScheme}
                    fontSize="sm"
                    px={4}
                    py={1}
                    borderRadius="full"
                    position="relative"
                    zIndex={1}
                >
                    {category}
                </Badge>
            </Box>

            {/* Interpretation Card */}
            {interpretation && (
                <Box bg="white" p={3} borderRadius="xl" borderWidth="2px" borderColor="teal.100" boxShadow="md">
                    <HStack spacing={2} mb={2}>
                        <Box
                            bg="teal.50"
                            w="36px"
                            h="36px"
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            borderRadius="md"
                            flexShrink={0}
                        >
                            <Text fontSize="lg" m={0.5} p={0}>ℹ️</Text>
                        </Box>
                        <Heading size="sm" color="teal.800" m={0} p={0}>
                            Clinical Interpretation
                        </Heading>
                    </HStack>

                    <VStack spacing={2} align="stretch">
                        {interpretation
                            .split('.')
                            .filter((s) => s.trim())
                            .map((sentence, idx) => (
                                <Box
                                    key={idx}
                                    bg="teal.50"
                                    p={2}
                                    borderRadius="lg"
                                    borderWidth="1px"
                                    borderColor="teal.200"
                                >
                                    <HStack spacing={3} align="start">
                                        <Box
                                            w="8px"
                                            h="8px"
                                            bg="teal.500"
                                            borderRadius="full"
                                            mt={1.5}
                                            flexShrink={0}
                                        />
                                        <Text fontSize="sm" color="gray.800" lineHeight="1.6">
                                            {sentence.trim()}
                                        </Text>
                                    </HStack>
                                </Box>
                            ))}
                    </VStack>
                </Box>
            )}

            {/* Action Buttons */}
            <HStack spacing={2}>
                <Button
                    flex={1}
                    variant="outline"
                    borderColor="#1b6b52"
                    color="#1b6b52"
                    onClick={onReset}
                    leftIcon={<span>✏️</span>}
                    _hover={{ bg: "teal.50" }}
                >
                    Calculate Again
                </Button>
                <Button
                    flex={1}
                    bg="#1b6b52"
                    color="white"
                    _hover={{ bg: "#165843" }}
                    onClick={onClose}
                    rightIcon={<span>✕</span>}
                >
                    Close
                </Button>
            </HStack>
        </VStack>
    );
};

// Union type for all possible form data types
type FormData = NIHSSFormData | CHA2DS2VAScFormData | HASBLEDFormData | WellsDVTFormData | QSOFAFormData | GCSFormData | CURB65FormData | APGARFormData | FraminghamFormData | PERCFormData | SOFAFormData;

export default function SmartCalculator() {
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [selectedCalculator, setSelectedCalculator] = useState<(Calculator & { index: number }) | null>(null);
    const [formData, setFormData] = useState<FormData>({});
    const [result, setResult] = useState<Result | null>(null);
    const [loading, setLoading] = useState(false);
    const [showValidation, setShowValidation] = useState(false);

    const handleCalculatorClick = (calculator: Calculator, index: number) => {
        setSelectedCalculator({ ...calculator, index });
        setFormData({});
        setResult(null);
        setShowValidation(false);
        onOpen();
    };

    const handleCalculate = async () => {
        // Validate that all required fields are filled
        const validateForm = (): boolean => {
            switch (selectedCalculator?.index) {
                case 0: { // NIHSS
                    const data = formData as NIHSSFormData;
                    if (data.loc === undefined || data.gaze === undefined ||
                        data.visual === undefined || data.facial === undefined ||
                        data.armLeft === undefined || data.armRight === undefined ||
                        data.legLeft === undefined || data.legRight === undefined ||
                        data.ataxia === undefined || data.sensory === undefined ||
                        data.language === undefined || data.dysarthria === undefined ||
                        data.extinction === undefined) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 2: { // HAS-BLED
                    const data = formData as HASBLEDFormData;
                    if (!data.age || data.hypertension === undefined ||
                        data.abnormalRenalFunction === undefined ||
                        data.abnormalLiverFunction === undefined ||
                        data.strokeHistory === undefined ||
                        data.bleedingHistory === undefined ||
                        data.labileINR === undefined ||
                        data.medicationUsage === undefined ||
                        data.alcoholUse === undefined) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 3: { // Wells DVT
                    const data = formData as WellsDVTFormData;
                    if (data.activeCancer === undefined || data.paralysisParesis === undefined ||
                        data.bedridden === undefined || data.localizedTenderness === undefined ||
                        data.entireLegSwollen === undefined || data.calfSwelling === undefined ||
                        data.pittingEdema === undefined || data.collateralVeins === undefined ||
                        data.previousDVT === undefined || data.alternativeDiagnosis === undefined) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 6: { // CURB-65
                    const data = formData as CURB65FormData;
                    if (data.confusion === undefined || !data.bun || !data.respiratoryRate ||
                        !data.systolicBP || !data.diastolicBP || !data.age) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 7: { // APGAR
                    const data = formData as APGARFormData;
                    if (!data.timePoint || data.appearance === undefined ||
                        data.pulse === undefined || data.grimace === undefined ||
                        data.activity === undefined || data.respiration === undefined) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 8: { // Framingham
                    const data = formData as FraminghamFormData;
                    if (!data.age || !data.sex || !data.totalCholesterol ||
                        !data.hdlCholesterol || !data.systolicBP ||
                        data.onBPTreatment === undefined ||
                        data.smoker === undefined || data.diabetic === undefined) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 9: { // PERC
                    const data = formData as PERCFormData;
                    if (!data.age || !data.heartRate || !data.oxygenSaturation ||
                        data.hemoptysis === undefined || data.hormoneUse === undefined ||
                        data.priorPEorDVT === undefined ||
                        data.unilateralLegSwelling === undefined ||
                        data.recentSurgeryTrauma === undefined) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
                case 10: { // SOFA
                    const data = formData as SOFAFormData;
                    if (!data.pao2fio2Ratio || !data.plateletCount || !data.bilirubin ||
                        !data.map || data.onVasopressor === undefined ||
                        !data.creatinine || !data.gcs) {
                        alert('Please fill in all fields before calculating.');
                        return false;
                    }
                    break;
                }
            }
            return true;
        };

        if (!validateForm()) {
            setShowValidation(true);
            return;
        }

        setShowValidation(false);
        setLoading(true);

        try {
            let apiResponse;

            switch (selectedCalculator?.index) {
                case 0: { // NIHSS
                    const nihssData = formData as NIHSSFormData;
                    const { calculateNIHSS } = await import('@/services/calculator');
                    apiResponse = await calculateNIHSS({
                        levelOfConsciousness: nihssData.loc!,
                        locQuestions: 0, // Not collected in frontend, default to 0
                        locCommands: 0, // Not collected in frontend, default to 0
                        bestGaze: nihssData.gaze!,
                        visualFields: nihssData.visual!,
                        facialPalsy: nihssData.facial!,
                        leftArmMotor: nihssData.armLeft!,
                        rightArmMotor: nihssData.armRight!,
                        leftLegMotor: nihssData.legLeft!,
                        rightLegMotor: nihssData.legRight!,
                        limbAtaxia: nihssData.ataxia!,
                        sensory: nihssData.sensory!,
                        language: nihssData.language!,
                        dysarthria: nihssData.dysarthria!,
                        extinctionInattention: nihssData.extinction!,
                    });
                    break;
                }
                case 1: { // CHA2DS2-VASc
                    const cha2ds2Data = formData as CHA2DS2VAScFormData;
                    const { calculateCHA2DS2VASc } = await import('@/services/calculator');
                    apiResponse = await calculateCHA2DS2VASc({
                        age: parseInt(cha2ds2Data.age || '0'),
                        sex: cha2ds2Data.sex,
                        congestiveHeartFailure: cha2ds2Data.chf || false,
                        hypertension: cha2ds2Data.htn || false,
                        diabetes: cha2ds2Data.diabetes || false,
                        strokeTiaHistory: cha2ds2Data.stroke || false,
                        vascularDisease: cha2ds2Data.vascular || false,
                    });
                    break;
                }
                case 2: { // HAS-BLED
                    const hasBledData = formData as HASBLEDFormData;
                    const { calculateHASBLED } = await import('@/services/calculator');
                    apiResponse = await calculateHASBLED({
                        age: parseInt(hasBledData.age || '0'),
                        hypertension: hasBledData.hypertension || false,
                        abnormalRenalFunction: hasBledData.abnormalRenalFunction || false,
                        abnormalLiverFunction: hasBledData.abnormalLiverFunction || false,
                        strokeHistory: hasBledData.strokeHistory || false,
                        bleedingHistory: hasBledData.bleedingHistory || false,
                        labileINR: hasBledData.labileINR || false,
                        medicationUsage: hasBledData.medicationUsage || false,
                        alcoholUse: hasBledData.alcoholUse || false,
                    });
                    break;
                }
                case 3: { // Wells DVT
                    const wellsData = formData as WellsDVTFormData;
                    const { calculateWellsDVT } = await import('@/services/calculator');
                    apiResponse = await calculateWellsDVT({
                        activeCancer: wellsData.activeCancer || false,
                        paralysisParesis: wellsData.paralysisParesis || false,
                        bedridden: wellsData.bedridden || false,
                        localizedTenderness: wellsData.localizedTenderness || false,
                        entireLegSwollen: wellsData.entireLegSwollen || false,
                        calfSwelling: wellsData.calfSwelling || false,
                        pittingEdema: wellsData.pittingEdema || false,
                        collateralVeins: wellsData.collateralVeins || false,
                        previousDVT: wellsData.previousDVT || false,
                        alternativeDiagnosis: wellsData.alternativeDiagnosis || false,
                    });
                    break;
                }
                case 4: { // QSOFA
                    const qsofaData = formData as QSOFAFormData;
                    const { calculateQSOFA } = await import('@/services/calculator');
                    apiResponse = await calculateQSOFA({
                        gcs: parseInt(qsofaData.gcs || '15'),
                        rr: parseInt(qsofaData.rr || '0'),
                        sbp: parseInt(qsofaData.sbp || '120'),
                    });
                    break;
                }
                case 5: { // GCS
                    const gcsData = formData as GCSFormData;
                    const { calculateGCS } = await import('@/services/calculator');
                    apiResponse = await calculateGCS({
                        eyeOpening: gcsData.eye!,
                        verbalResponse: gcsData.verbal!,
                        motorResponse: gcsData.motor!,
                    });
                    break;
                }
                case 6: { // CURB-65
                    const curb65Data = formData as CURB65FormData;
                    const { calculateCURB65 } = await import('@/services/calculator');
                    apiResponse = await calculateCURB65({
                        confusion: curb65Data.confusion || false,
                        bun: parseFloat(curb65Data.bun || '0'),
                        respiratoryRate: parseInt(curb65Data.respiratoryRate || '0'),
                        systolicBP: parseInt(curb65Data.systolicBP || '120'),
                        diastolicBP: parseInt(curb65Data.diastolicBP || '80'),
                        age: parseInt(curb65Data.age || '0'),
                    });
                    break;
                }
                case 7: { // APGAR
                    const apgarData = formData as APGARFormData;
                    const { calculateAPGAR } = await import('@/services/calculator');
                    apiResponse = await calculateAPGAR({
                        timePoint: apgarData.timePoint!,
                        appearance: apgarData.appearance!,
                        pulse: apgarData.pulse!,
                        grimace: apgarData.grimace!,
                        activity: apgarData.activity!,
                        respiration: apgarData.respiration!,
                    });
                    break;
                }
                case 8: { // Framingham
                    const framinghamData = formData as FraminghamFormData;
                    const { calculateFramingham } = await import('@/services/calculator');
                    apiResponse = await calculateFramingham({
                        age: parseInt(framinghamData.age || '0'),
                        sex: framinghamData.sex,
                        totalCholesterol: parseFloat(framinghamData.totalCholesterol || '0'),
                        hdlCholesterol: parseFloat(framinghamData.hdlCholesterol || '0'),
                        systolicBP: parseInt(framinghamData.systolicBP || '120'),
                        onBPTreatment: framinghamData.onBPTreatment || false,
                        smoker: framinghamData.smoker || false,
                        diabetic: framinghamData.diabetic || false,
                    });
                    break;
                }
                case 9: { // PERC
                    const percData = formData as PERCFormData;
                    const { calculatePERC } = await import('@/services/calculator');
                    apiResponse = await calculatePERC({
                        age: parseInt(percData.age || '0'),
                        heartRate: parseInt(percData.heartRate || '0'),
                        oxygenSaturation: parseInt(percData.oxygenSaturation || '100'),
                        hemoptysis: percData.hemoptysis || false,
                        hormoneUse: percData.hormoneUse || false,
                        priorPEorDVT: percData.priorPEorDVT || false,
                        unilateralLegSwelling: percData.unilateralLegSwelling || false,
                        recentSurgeryTrauma: percData.recentSurgeryTrauma || false,
                    });
                    break;
                }
                case 10: { // SOFA
                    const sofaData = formData as SOFAFormData;
                    const { calculateSOFA } = await import('@/services/calculator');
                    apiResponse = await calculateSOFA({
                        pao2fio2Ratio: parseFloat(sofaData.pao2fio2Ratio || '0'),
                        plateletCount: parseFloat(sofaData.plateletCount || '0'),
                        bilirubin: parseFloat(sofaData.bilirubin || '0'),
                        map: parseInt(sofaData.map || '0'),
                        onVasopressor: sofaData.onVasopressor || false,
                        creatinine: parseFloat(sofaData.creatinine || '0'),
                        gcs: parseInt(sofaData.gcs || '15'),
                    });
                    break;
                }
                default:
                    throw new Error('Unknown calculator');
            }

            if (apiResponse) {
                console.log('API Response:', apiResponse);
                setResult({
                    score: apiResponse.score,
                    interpretation: apiResponse.interpretation,
                });
            } else {
                console.error('No response from API');
                throw new Error('No response from API');
            }
        } catch (error: any) {
            console.error('Calculator API error:', error);

            // Show more detailed error message
            let errorMessage = 'Failed to calculate. ';
            if (error?.message) {
                errorMessage += error.message;
            } else if (error?.response) {
                errorMessage += 'Server error. Please check if the backend API is running.';
            } else {
                errorMessage += 'Please check your connection and try again.';
            }

            alert(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setResult(null);
        setFormData({});
    };

    const handleModalClose = () => {
        onClose();
        setTimeout(() => {
            setResult(null);
            setFormData({});
        }, 300);
    };

    const renderForm = () => {
        if (!selectedCalculator) return null;

        switch (selectedCalculator.index) {
            case 0:
                return <NIHSSForm formData={formData as NIHSSFormData} setFormData={setFormData as (data: NIHSSFormData) => void} />;
            case 1:
                return <CHA2DS2VAScForm formData={formData as CHA2DS2VAScFormData} setFormData={setFormData as (data: CHA2DS2VAScFormData) => void} />;
            case 2:
                return <HASBLEDForm formData={formData as HASBLEDFormData} setFormData={setFormData as (data: HASBLEDFormData) => void} showValidation={showValidation} />;
            case 3:
                return <WellsDVTForm formData={formData as WellsDVTFormData} setFormData={setFormData as (data: WellsDVTFormData) => void} />;
            case 4:
                return <QSOFAForm formData={formData as QSOFAFormData} setFormData={setFormData as (data: QSOFAFormData) => void} />;
            case 5:
                return <GCSForm formData={formData as GCSFormData} setFormData={setFormData as (data: GCSFormData) => void} />;
            case 6:
                return <CURB65Form formData={formData as CURB65FormData} setFormData={setFormData as (data: CURB65FormData) => void} showValidation={showValidation} />;
            case 7:
                return <APGARForm formData={formData as APGARFormData} setFormData={setFormData as (data: APGARFormData) => void} showValidation={showValidation} />;
            case 8:
                return <FraminghamForm formData={formData as FraminghamFormData} setFormData={setFormData as (data: FraminghamFormData) => void} showValidation={showValidation} />;
            case 9:
                return <PERCForm formData={formData as PERCFormData} setFormData={setFormData as (data: PERCFormData) => void} />;
            case 10:
                return <SOFAForm formData={formData as SOFAFormData} setFormData={setFormData as (data: SOFAFormData) => void} showValidation={showValidation} />;
            default:
                return (
                    <Box textAlign="center" py={10} color="gray.500">
                        Calculator form coming soon...
                    </Box>
                );
        }
    };

    return (
        <Box bg="gray.50" minH="100vh" py={8} px={4}>
            <Container maxW="container.xl">
                {/* Header Section */}
                <Box
                    mb={6}
                >
                    <VStack spacing={1} align="flex-start">
                        <Heading
                            textAlign="left"
                            size="lg"
                            lineHeight="1.2"
                            color="gray.800"
                            fontWeight="bold"
                        >
                            Medical Calculators
                        </Heading>
                    </VStack>
                </Box>

                {/* Calculator Grid */}
                <Grid
                    templateColumns={{ base: "repeat(2, 1fr)", md: "repeat(3, 1fr)", lg: "repeat(4, 1fr)", xl: "repeat(5, 1fr)" }}
                    gap={6}
                >
                    {calculatorData.map((calc, idx) => (
                        <CalculatorCard key={idx} calculator={calc} onClick={() => handleCalculatorClick(calc, idx)} />
                    ))}
                </Grid>
            </Container>

            <Modal isOpen={isOpen} onClose={handleModalClose} size="lg" scrollBehavior="outside">
                <ModalOverlay backdropFilter="blur(4px)" />
                <ModalContent borderRadius="2xl" overflow="hidden">
                    <ModalHeader
                        bgGradient="linear(135deg, #1b6b52, #165843)"
                        color="white"
                        py={2}
                        position="relative"
                    >
                        <VStack align="start" spacing={1}>
                            <HStack spacing={3}>
                                <Box
                                    bg="whiteAlpha.200"
                                    p={2}
                                    borderRadius="lg"
                                    fontSize="xl"
                                >
                                    {selectedCalculator?.icon}
                                </Box>
                                <VStack align="start" spacing={0}>
                                    <Heading
                                        size="sm"
                                        lineHeight="1.5"
                                        mt={selectedCalculator?.name.includes('CHA') ? 2 : 0}
                                    >
                                        {selectedCalculator?.name}
                                    </Heading>
                                    <Text fontSize="xs" color="whiteAlpha.900" fontWeight="normal" lineHeight="0">
                                        {selectedCalculator?.description}
                                    </Text>
                                </VStack>
                            </HStack>
                        </VStack>
                    </ModalHeader>
                    <ModalCloseButton color="white" />
                    <ModalBody py={2} bg="gray.50">
                        {result ? (
                            <ResultCard
                                result={result}
                                calculator={selectedCalculator! as Calculator}
                                onReset={handleReset}
                                onClose={handleModalClose}
                            />
                        ) : (
                            <form onSubmit={(e) => { e.preventDefault(); handleCalculate(); }}>
                                <VStack spacing={2} align="stretch">
                                    {renderForm()}

                                    <Button
                                        bg="#1b6b52"
                                        color="white"
                                        _hover={{ bg: "#165843" }}
                                        size="lg"
                                        isLoading={loading}
                                        loadingText="Calculating..."
                                        type="submit"
                                        w="full"
                                        fontWeight="bold"
                                        boxShadow="md"
                                        _active={{ transform: "scale(0.98)" }}
                                    >
                                        Calculate Score
                                    </Button>
                                </VStack>
                            </form>
                        )}
                    </ModalBody>
                </ModalContent>
            </Modal>
        </Box>
    );
}