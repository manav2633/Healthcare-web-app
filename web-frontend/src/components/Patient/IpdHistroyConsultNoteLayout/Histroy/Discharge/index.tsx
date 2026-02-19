import React, { useEffect } from "react";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { createColumnHelper } from "@tanstack/react-table";
import { Badge, Button, Text, VStack, HStack, Flex } from "@chakra-ui/react";
import { format } from "date-fns";
import { useConsultationStore } from "@/stores/consultation-store";
import ModifiedOmniTable from "@/components/ModifiedOmnitable";
import { ROLE, useUserStore } from "@/stores/user-store";

const cols = createColumnHelper<any>();

interface DischargeTableProps {
  onOpenAddForm?: () => void;
  refreshTrigger?: number;
}

export const DischargeTable: React.FC<DischargeTableProps> = ({
  onOpenAddForm,
  refreshTrigger,
}) => {
  const user = useUserStore?.use?.user();
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  const tableState = useOmniTable({
    apiPath: "/user/discharge-report",
  });

  useEffect(() => {
    if (activePatient?.patientId) {
      tableState.setApiParams({ patientId: activePatient.patientId });
    }
  }, [activePatient?.patientId]);

  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      tableState.refetchCurrentPage();
    }
  }, [refreshTrigger]);

  const columns = [
    cols.display({
      header: "Discharge By & Date",
      size: 200,
      cell: ({ row }) => {
        const date = row.original.dischargeDate;
        const createdByName = row.original.createdByName;
        const role = row.original.role;

        return (
          <VStack spacing={0} align="flex-start">
            {createdByName && (
              <Badge colorScheme="purple" fontSize="2xs" mb={1}>
                {createdByName} {role && `(${role})`}
              </Badge>
            )}
            <Text fontSize="sm" fontWeight="medium">
              {date ? format(new Date(date), "MMM d, yyyy h:mm a") : "-"}
            </Text>
          </VStack>
        );
      },
    }),
    cols.accessor("disposition", {
      header: "Disposition",
      size: 150,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Badge
            colorScheme={
              value === "Home" ? "green" :
                value === "Transfer to higher care" ? "orange" :
                  value === "Rehabilitation" ? "blue" :
                    "gray"
            }
            variant="subtle"
            fontSize="sm"
            px={3}
            py={1}
          >
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("conditionAtDischarge", {
      header: "Condition",
      size: 120,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Badge
            colorScheme={
              value === "Stable" ? "green" :
                value === "Improved" ? "blue" :
                  value === "Critical" ? "red" :
                    "orange"
            }
            variant="solid"
            fontSize="xs"
          >
            {value}
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
    cols.accessor("physicalExam", {
      header: "Physical Exam",
      size: 150,
      cell: ({ getValue }) => {
        const value = getValue();

        const physicalExam = typeof value === 'string' ? JSON.parse(value || '{}') : value;
        const hasFindings = physicalExam && Object.keys(physicalExam).length > 0;

        return hasFindings ? (
          <Badge colorScheme="cyan" variant="outline" fontSize="xs">
            Completed
          </Badge>
        ) : (
          <Text fontSize="xs" color="gray.400">Not done</Text>
        );
      },
    }),
    cols.display({
      header: "Vitals at Discharge",
      size: 200,
      cell: ({ row }) => {
        let vitals = row.original.vitals;


        if (typeof vitals === 'string') {
          try {
            vitals = JSON.parse(vitals);
          } catch (e) {
            vitals = null;
          }
        }


        const hasVitals = vitals && Object.values(vitals).some(v => v && v !== '');

        if (!hasVitals) {
          return <Text fontSize="xs" color="gray.400">No vitals recorded</Text>;
        }

        return (
          <VStack spacing={0} align="flex-start">
            {vitals.bloodPressure && vitals.bloodPressure !== '' && (
              <Text fontSize="xs">BP: {vitals.bloodPressure}</Text>
            )}
            {vitals.pulseRate && vitals.pulseRate !== '' && (
              <Text fontSize="xs">HR: {vitals.pulseRate}</Text>
            )}
            {vitals.temperature && vitals.temperature !== '' && (
              <Text fontSize="xs">Temp: {vitals.temperature}°F</Text>
            )}
            {vitals.spo2 && vitals.spo2 !== '' && (
              <Text fontSize="xs">SpO₂: {vitals.spo2}%</Text>
            )}
          </VStack>
        );
      },
    }),
    cols.accessor("linesAndTubesRemoved", {
      header: "Lines/Tubes",
      size: 120,
      cell: ({ getValue }) => {
        const value = getValue();
        return (
          <Badge
            colorScheme={value ? "green" : "red"}
            variant="solid"
            fontSize="xs"
          >
            {value ? "Removed" : "Not removed"}
          </Badge>
        );
      },
    }),
    cols.display({
      header: "Additional Vitals",
      size: 200,
      cell: ({ row }) => {
        let vitals = row.original.vitals;


        if (typeof vitals === 'string') {
          try {
            vitals = JSON.parse(vitals);
          } catch (e) {
            vitals = null;
          }
        }


        const hasAdditionalVitals = vitals && (
          (vitals.respiratoryRate && vitals.respiratoryRate !== '') ||
          (vitals.height && vitals.height !== '') ||
          (vitals.weight && vitals.weight !== '') ||
          (vitals.bmi && vitals.bmi !== '')
        );

        if (!hasAdditionalVitals) {
          return <Text fontSize="xs" color="gray.400">-</Text>;
        }

        return (
          <VStack spacing={0} align="flex-start">
            {vitals.respiratoryRate && vitals.respiratoryRate !== '' && (
              <Text fontSize="xs">RR: {vitals.respiratoryRate}/min</Text>
            )}
            {vitals.height && vitals.height !== '' && (
              <Text fontSize="xs">Height: {vitals.height} cm</Text>
            )}
            {vitals.weight && vitals.weight !== '' && (
              <Text fontSize="xs">Weight: {vitals.weight} kg</Text>
            )}
            {vitals.bmi && vitals.bmi !== '' && (
              <Text fontSize="xs">BMI: {vitals.bmi}</Text>
            )}
          </VStack>
        );
      },
    }),
    cols.accessor("notes", {
      header: "Discharge Notes",
      size: 250,
      cell: ({ getValue }) => {
        const value = getValue();
        return value ? (
          <Text
            fontSize="xs"
            noOfLines={2}
            color="gray.700"
            title={value}
          >
            {value}
          </Text>
        ) : (
          <Text fontSize="xs" color="gray.400">-</Text>
        );
      },
    }),
  ];

  return (
    <ModifiedOmniTable
      title=""
      columns={columns}
      state={tableState}
      canSearch
    >
      {user?.roles === ROLE.DOCTOR && (<Button
        colorScheme="purple"
        size="sm"
        onClick={onOpenAddForm}
      >
        Add Discharge Note
      </Button>)}
    </ModifiedOmniTable>
  );
};
