import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Heading,
  HStack,
  Switch,
  VStack,
  Wrap,
  WrapItem,
  Spinner,
  Center,
  Grid,
  GridItem,
} from "@chakra-ui/react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

// ✅ Define examSections as const so TS knows exact IDs
const examSections = [
  {
    id: "pulmonary",
    label: "Pulmonary",
    options: ["Breath sounds nl", "Wheezes", "Stridor", "Crackles", "Rhonchi"],
  },
  {
    id: "cardiovascular",
    label: "Cardiovascular",
    options: [
      "Normal rate",
      "Heart sounds nl",
      "Regular rhythm",
      "Murmur",
      "Gallop",
    ],
  },
  {
    id: "neurological",
    label: "Neurological",
    options: [
      "Oriented x3",
      "No focal deficit",
      "Reflexes nl",
      "Cranial nerves intact",
    ],
  },
  {
    id: "abdominal",
    label: "Abdominal",
    options: [
      "Guarding",
      "Tenderness",
      "Bowel sounds nl",
      "Soft",
      "Non-distended",
    ],
  },
  {
    id: "musculoskeletal",
    label: "Musculoskeletal",
    options: [
      "Normal range of motion",
      "No deformities",
      "No swelling",
      "No tenderness",
      "Strength nl",
    ],
  },
  {
    id: "skin",
    label: "Skin",
    options: [
      "No rashes",
      "No lesions",
      "No ulcers",
      "No cyanosis",
      "No pallor",
    ],
  },
  {
    id: "lymphatic",
    label: "Lymphatic",
    options: ["No lymphadenopathy", "No swelling", "No tenderness"],
  },
  {
    id: "genitourinary",
    label: "Genitourinary",
    options: ["No abnormalities", "No tenderness", "No masses"],
  },
  {
    id: "psychiatric",
    label: "Psychiatric",
    options: ["No abnormalities", "No mood swings", "No hallucinations"],
  },
  {
    id: "headAndNeck",
    label: "Head and Neck",
    options: ["No abnormalities", "No tenderness", "No masses"],
  },
  {
    id: "eyes",
    label: "Eyes",
    options: [
      "No abnormalities",
      "No redness",
      "No discharge",
      "Pupils equal and reactive",
    ],
  },
  {
    id: "earsNoseThroat",
    label: "Ears, Nose, and Throat",
    options: ["No abnormalities", "No tenderness", "No masses"],
  },
  {
    id: "vitalSigns",
    label: "Vital Signs",
    options: [
      "Blood pressure nl",
      "Heart rate nl",
      "Respiratory rate nl",
      "Temperature nl",
      "Oxygen saturation nl",
    ],
  },
] as const; // 🔑 Critical: preserve literal types

// ✅ Extract section IDs as union type
type SectionId = (typeof examSections)[number]["id"];

// ✅ Build Zod schema using mapped type
const physicalExamSchema = z.object({
  ...examSections.reduce(
    (acc, section) => ({
      ...acc,
      [section.id]: z.object({
        enabled: z.boolean(),
        findings: z.array(z.string()),
      }),
    }),
    {} as Record<SectionId, z.ZodObject<{ enabled: z.ZodBoolean; findings: z.ZodArray<z.ZodString> }>>
  ),
});

type PhysicalExamFormData = z.infer<typeof physicalExamSchema>;

// ✅ Helper to generate default values with full type safety
const generateDefaultValues = (): PhysicalExamFormData => {
  const defaults = {} as PhysicalExamFormData;
  for (const section of examSections) {
    defaults[section.id] = {
      enabled: false,
      findings: [],
    };
  }
  return defaults;
};

const PhysicalExamAPI = {
  async get(userId: number) {
    const response = await fetcher(
      { path: "/physical-examination/get" },
      {
        json: { userId },
      }
    );
    return response;
  },

  async save(userId: number, data: PhysicalExamFormData) {
    const response = await fetcher(
      { path: "/physical-examination/save" },
      {
        json: { userId, data },
      }
    );
    return response;
  },
};

const PhysicalExaminationPage = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [userId] = useState(1); // no setter needed if fixed

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
  } = useForm<PhysicalExamFormData>({
    resolver: zodResolver(physicalExamSchema),
    defaultValues: generateDefaultValues(),
  });

  const watchedValues = watch();

  useEffect(() => {
    fetchPhysicalExamData();
  }, [userId]);

  const fetchPhysicalExamData = async () => {
    try {
      setIsLoading(true);
      const response = await PhysicalExamAPI.get(userId);

      let savedData = response?.access || {};

      // Merge with defaults
      const merged = { ...generateDefaultValues(), ...savedData };

      // Ensure all sections are valid
      for (const section of examSections) {
        const id = section.id;
        if (!merged[id]) {
          merged[id] = { enabled: false, findings: [] };
        } else {
          if (!Array.isArray(merged[id].findings)) {
            merged[id].findings = [];
          }
        }
      }

      reset(merged);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load physical examination data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSectionToggle = (sectionId: SectionId, checked: boolean) => {
    const section = examSections.find((s) => s.id === sectionId);
    if (!section) return;

    setValue(`${sectionId}.enabled`, checked);
    if (checked) {
      setValue(`${sectionId}.findings`, [...section.options]);
    } else {
      setValue(`${sectionId}.findings`, []);
    }
  };

  const handleFindingToggle = (sectionId: SectionId, finding: string) => {
    const currentFindings = watchedValues[sectionId]?.findings || [];
    const isSelected = currentFindings.includes(finding);

    if (isSelected) {
      const newFindings = currentFindings.filter((f) => f !== finding);
      setValue(`${sectionId}.findings`, newFindings);
      if (newFindings.length === 0) {
        setValue(`${sectionId}.enabled`, false);
      }
    } else {
      setValue(`${sectionId}.findings`, [...currentFindings, finding]);
      setValue(`${sectionId}.enabled`, true);
    }
  };

  const onSubmit = async (data: PhysicalExamFormData) => {
    try {
      setIsSaving(true);

      // 💡 Enrich each section with its label from examSections
      const enrichedData = {} as Record<SectionId, {
        enabled: boolean;
        label: string;
        findings: string[];
      }>;

      for (const section of examSections) {
        enrichedData[section.id] = {
          ...data[section.id],
          label: section.label, // 👈 inject the label
        };
      }

      const res = await PhysicalExamAPI.save(userId, enrichedData);
      if (res === "Saved successfully") {
        toast.success("Physical examination data has been saved successfully.");
      }
    } catch (error) {
      console.error("Error saving data:", error);
      toast.error("Failed to save physical examination data");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Center h="400px">
        <Spinner size="xl" color="teal.500" />
      </Center>
    );
  }

  return (
    <Box className="mt-10" display="flex" justifyContent="center" alignItems="center">
      <Box maxW="7xl" p={2}>
        <VStack spacing={2} align="stretch">
          <Grid templateColumns="repeat(3, 1fr)" gap={2}>
            {examSections.map((section) => {
              const sectionData = watchedValues[section.id];
              const isEnabled = sectionData?.enabled || false;
              const selectedFindings = sectionData?.findings || [];

              return (
                <GridItem key={section.id}>
                  <Box className="border border-gray-200 rounded-lg p-2 bg-gray-50">
                    <HStack justify="space-between" mb={2}>
                      <Heading size="xs" color="gray.600">
                        {section.label}
                      </Heading>
                      <Controller
                        name={`${section.id}.enabled`}
                        control={control}
                        render={({ field }) => (
                          <Switch
                            colorScheme="teal"
                            size="sm"
                            isChecked={isEnabled}
                            onChange={(e) =>
                              handleSectionToggle(section.id, e.target.checked)
                            }
                          />
                        )}
                      />
                    </HStack>

                    <Wrap spacing={2}>
                      {section.options.map((option) => {
                        const isSelected = selectedFindings.includes(option);
                        return (
                          <WrapItem key={option}>
                            <Button
                              size="xs"
                              variant={isSelected ? "solid" : "outline"}
                              colorScheme={isSelected ? "teal" : "gray"}
                              bg={isSelected ? "teal.50" : "white"}
                              borderColor={isSelected ? "teal.400" : "gray.300"}
                              color={isSelected ? "teal.700" : "gray.700"}
                              _hover={{
                                bg: isSelected ? "teal.100" : "gray.50",
                              }}
                              onClick={() => handleFindingToggle(section.id, option)}
                              className="rounded-full"
                            >
                              {option}
                            </Button>
                          </WrapItem>
                        );
                      })}
                    </Wrap>
                  </Box>
                </GridItem>
              );
            })}
          </Grid>

          <Box pt={1} display="flex" justifyContent="center">
            <Button
              colorScheme="green"
              size="xs"
              px={8}
              isLoading={isSaving}
              loadingText="Saving..."
              onClick={handleSubmit(onSubmit)}
            >
              Save
            </Button>
          </Box>
        </VStack>
      </Box>
    </Box>
  );
};

export default PhysicalExaminationPage;