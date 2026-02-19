import { useState, useEffect, useMemo } from "react";
import { fetcher } from "@/services/fetcher";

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

interface ConsultationData {
  chiefComplaint?: string;
  clinicalSummary?: string;
  bloodPressure?: string;
  pulseRate?: string;
  bloodSugar?: string;
  spo2?: string;
  temperature?: string;
  height?: string;
  weight?: string;
  respiratoryRate?: string;
  bmi?: string;
}

export const useVitalsConfig = () => {
  const [vitalsConfig, setVitalsConfig] = useState<VitalsConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchVitalsConfig = async () => {
      try {
        setIsLoading(true);
        const res = await fetcher({ path: "/vitals/get" });
        if (res) {
          setVitalsConfig(res);
        }
      } catch (err) {
        console.error("Error fetching vitals:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchVitalsConfig();
  }, []);

  const getActiveVitals = useMemo(() => {
    if (!vitalsConfig) return [];

    const vitalMappings = [
      {
        key: "bpMeasured",
        label: "Blood Pressure",
        field: "bloodPressure" as keyof ConsultationData,
        formField: "vitals.bloodPressure" as const,
        placeholder: "mm/Hg",
        unit: "mm/Hg",
      },
      {
        key: "pr",
        label: "Pulse Rate",
        field: "pulseRate" as keyof ConsultationData,
        formField: "vitals.pulseRate" as const,
        placeholder: "bpm",
        unit: "bpm",
      },
      {
        key: "rbs",
        label: "Blood Sugar",
        field: "bloodSugar" as keyof ConsultationData,
        formField: "vitals.bloodSugar" as const,
        placeholder: "mg/dL",
        unit: "mg/dL",
      },
      {
        key: "spo2",
        label: "SpO₂",
        field: "spo2" as keyof ConsultationData,
        formField: "vitals.spo2" as const,
        placeholder: "%",
        unit: "%",
      },
      {
        key: "temp",
        label: "Temperature",
        field: "temperature" as keyof ConsultationData,
        formField: "vitals.temperature" as const,
        placeholder: "°F",
        unit: "°F",
      },
      {
        key: "height",
        label: "Height",
        field: "height" as keyof ConsultationData,
        formField: "vitals.height" as const,
        placeholder: "cm",
        unit: "cm",
      },
      {
        key: "weight",
        label: "Weight",
        field: "weight" as keyof ConsultationData,
        formField: "vitals.weight" as const,
        placeholder: "kg",
        unit: "kg",
      },
      {
        key: "rr",
        label: "Resp. Rate",
        field: "respiratoryRate" as keyof ConsultationData,
        formField: "vitals.respiratoryRate" as const,
        placeholder: "/min",
        unit: "/min",
      },
      {
        key: "bmi",
        label: "BMI",
        field: "bmi" as keyof ConsultationData,
        formField: "vitals.bmi" as const,
        placeholder: "kg/m²",
        unit: "kg/m²",
      },
    ];

    return vitalMappings.filter(
      (vital) => vitalsConfig[vital.key as keyof VitalsConfig]
    );
  }, [vitalsConfig]);

  return { vitalsConfig, getActiveVitals, isLoading };
};