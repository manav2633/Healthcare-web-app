"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Box, Flex, Text, Spinner } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import WHOGrowthChart from "@/components/Patient/HistroyConsultNoteLayout/Histroy/GrowthCharts/BoysGrowthChart";
import WHOGrowthChartGirls from "@/components/Patient/HistroyConsultNoteLayout/Histroy/GrowthCharts/GirlsGrowthChart";

// import your charts

type GrowthPoint = { age: number; value: number };

type GrowthChartData = {
    weightData: GrowthPoint[];
    heightData: GrowthPoint[];
};

type PatientDetails = {
    patientId: number;
    patientName: string;
    patientGender: "MALE" | "FEMALE";
    patientDob: string; // already formatted dd/mm/yyyy from your sender
    patientMobile: string;
    latestVitals: any;
};

type Payload = {
    growthChartData: GrowthChartData | null;
    patientDetails: PatientDetails | null;
};

export default function GrowthChartPage() {
    const router = useRouter();
    const [payload, setPayload] = useState<Payload | null>(null);

    useEffect(() => {
        const raw = sessionStorage.getItem("growthChartPayload");
        if (!raw) {
            setPayload({ growthChartData: null, patientDetails: null });
            return;
        }
        try {
            setPayload(JSON.parse(raw));
        } catch {
            setPayload({ growthChartData: null, patientDetails: null });
        }
    }, []);

    const growthChartData = payload?.growthChartData ?? null;
    const patientDetails = payload?.patientDetails ?? null;

    const isReady = useMemo(() => !!growthChartData && !!patientDetails, [growthChartData, patientDetails]);

    if (!payload) {
        return (
            <Flex h="100vh" align="center" justify="center" direction="column" gap={3}>
                <Spinner size="xl" />
                <Text fontSize="sm">Loading growth chart...</Text>
            </Flex>
        );
    }

    if (!isReady) {
        return (
            <Flex h="100vh" align="center" justify="center" direction="column" gap={3}>
                <Text fontWeight="semibold">No growth chart data found</Text>
                <Text fontSize="sm" color="gray.600">
                    Please open Growth Chart from the patient page.
                </Text>
                <Text
                    fontSize="sm"
                    color="teal.600"
                    cursor="pointer"
                    onClick={() => router.back()}
                >
                    Go back
                </Text>
            </Flex>
        );
    }

    return (
        <Box w="100%" minH="100vh" p={3}>
            <Flex justify="space-between" align="center" mb={2} px={1}>
                <Box>
                    <Text fontWeight="bold" fontSize="lg">
                        {patientDetails?.patientName}
                    </Text>
                    <Text fontSize="sm" color="gray.600">
                        DOB: {patientDetails?.patientDob} • Gender: {patientDetails?.patientGender}
                    </Text>
                </Box>

                <Text
                    fontSize="sm"
                    color="teal.600"
                    cursor="pointer"
                    onClick={() => router.back()}
                >
                    Back
                </Text>
            </Flex>

            <Box w="100%">
                {patientDetails && patientDetails.patientGender === "MALE" ? (
                    <WHOGrowthChart data={growthChartData} patientDetails={patientDetails} />
                ) : (
                    <WHOGrowthChartGirls data={growthChartData} patientDetails={patientDetails} />
                )}
            </Box>
        </Box>
    );
}
