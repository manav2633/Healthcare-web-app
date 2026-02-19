import { useState, useEffect, useMemo } from "react";
import { fetcher } from "@/services/fetcher";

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

export const usePhysicalExamConfig = () => {
  const [physicalExamConfig, setPhysicalExamConfig] =
    useState<PhysicalExamConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPhysicalExamConfig = async () => {
      try {
        setIsLoading(true);
        const response = await fetcher(
          { path: "/physical-examination/get" },
          { json: { userId: 1 } }
        );

        if (response?.access) {
          setPhysicalExamConfig(response.access);
        }
      } catch (err) {
        console.error("Error fetching physical exam config:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPhysicalExamConfig();
  }, []);

  const getActivePhysicalExams = useMemo(() => {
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
  }, [physicalExamConfig]);

  return { physicalExamConfig, getActivePhysicalExams, isLoading };
};