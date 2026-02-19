import { Badge, Box, Divider, HStack, Text, VStack } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useConsultationStore } from "@/stores/consultation-store";
import { fetcher } from "@/services/fetcher";

interface Props {
  patientId: any;
  handleShowSummary: () => void;
}

const calculateAge = (dob: number) => {
  if (!dob) return "--";
  const birthDate = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
};

const Profile = ({ patientId, handleShowSummary }: Props) => {
  const [patientDetails, setPatientDetails] = useState<any>({});
  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activePatient = tabs[activeTabIndex]?.patient;

  useEffect(() => {
    const fetchPatientDetails = async () => {
      if (activePatient?.patientId) {
        try {
          const response = await fetcher(
            {
              path: `/user/patient-info`,
            },
            { json: { id: activePatient.patientId } }
          );
          if (response?.success) {
            console.log(response.data);


            const data = response.data;
            if (data.latestVitals && typeof data.latestVitals === 'string') {
              try {
                data.latestVitals = JSON.parse(data.latestVitals);
              } catch (e) {
                console.error('Error parsing latestVitals:', e);
                data.latestVitals = null;
              }
            }

            setPatientDetails(data);
          }
        } catch (error) {
          console.error("Error fetching patient details:", error);
        }
      }
    };

    fetchPatientDetails();
  }, [activePatient?.patientId]);

  return (
    <Box
      width="15%"
      bg="gray.50"
      borderRightWidth={1}
      borderColor="gray.200"
      display="flex"
      flexDirection="column"
      height="100%"
      overflow="hidden"
    >

      <div style={{
        display: "flex",
        gap: "12px",
        padding: "8px 12px",
        background: "linear-gradient(to bottom, #f0fdfa, #ffffff)",
        alignItems: "center",
        justifyContent: "center"

      }}>

        <div
          onClick={handleShowSummary}
          style={{
            width: "50px",
            height: "50px",
            borderRadius: "50%",
            background: "#0d9488",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
            cursor: "pointer",
            flexShrink: 0,
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.05)";
            e.currentTarget.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = "0 1px 2px rgba(0, 0, 0, 0.05)";
          }}
        >
          <span style={{ fontSize: "18px", fontWeight: "bold", color: "white" }}>
            {activePatient?.name
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()}
          </span>
        </div>


        <div style={{ flex: 1, minWidth: 0, fontSize: "12px" }}>

          <div style={{ fontWeight: "bold", color: "#1f2937", marginBottom: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {activePatient?.name}
          </div>



          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ color: "#6b7280" }}>ID</span>
            <span style={{ fontWeight: "600", color: "#1f2937" }}>
              {patientDetails?.patientId || "--"}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ color: "#6b7280" }}>Age</span>
            <span style={{ fontWeight: "600", color: "#1f2937" }}>
              {calculateAge(patientDetails?.patientDob)} y.o. ({patientDetails?.patientGender?.[0]?.toLowerCase()})

            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ color: "#6b7280" }}>DOB</span>
            <span style={{ fontWeight: "600", color: "#1f2937" }}>
              {patientDetails?.patientDob
                ? new Date(patientDetails.patientDob).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
                : "--"}
            </span>
          </div>




          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ color: "#6b7280" }}>Mobile</span>
            <span style={{ fontWeight: "600", color: "#1f2937" }}>
              {patientDetails?.patientMobile || "--"}
            </span>
          </div>
        </div>
      </div>

      <Divider my={1} />


      <Box px={4} py={1} flex="1" minH={0}>
        <HStack justifyContent={'space-between'}>
          <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={1} lineHeight="1.2">
            Latest Vitals
          </Text>
          {patientDetails?.latestVitals?.timestamp && (
            <Text mb={0} fontSize="10px" color="gray.500" fontWeight="semibold">
              Updated:  {new Date(patientDetails.latestVitals.timestamp).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              }).replace(",", "")}
            </Text>
          )}
        </HStack>
        <VStack align="stretch" spacing={0.5} mt={2}>
          {[
            { label: "Height", key: "height", unit: "cm" },
            { label: "Weight", key: "weight", unit: "kg" },
            { label: "BP", key: "bloodPressure" },
            { label: "Pulse", key: "pulseRate", unit: "bpm" },
            { label: "SpO₂", key: "spo2", unit: "%" },
            { label: "Temp", key: "temperature", unit: "°F" },
          ].map((vital) => (
            <HStack justify="space-between" key={vital.key} py={0.5}>
              <Text mb={0} fontSize="xs" color="gray.600" lineHeight="1.2">
                {vital.label}
              </Text>
              <Text fontSize="xs" fontWeight="semibold" lineHeight="0.5">
                {patientDetails?.latestVitals?.[vital.key]
                  ? `${patientDetails.latestVitals[vital.key]}${vital.unit ? ` ${vital.unit}` : ""
                  }`
                  : "--"}
              </Text>
            </HStack>
          ))}
        </VStack>
      </Box>
      <Divider my={1} />
      <Box px={4} py={2}>
        <Text fontSize="sm" fontWeight="bold" color="gray.700" mb={1} lineHeight="1.2">
          Allergies
        </Text>
        <HStack justify="space-between">
          <Text fontSize="xs" color="gray.600" lineHeight="1.2">
            Known
          </Text>
          <Text
            fontSize="xs"
            fontWeight="bold"
            color={patientDetails?.allergies?.length ? "red.500" : "teal.600"}
            lineHeight="1.2"
          >
            {patientDetails?.allergies?.length
              ? patientDetails.allergies.join(", ")
              : "None"}
          </Text>
        </HStack>
      </Box>
    </Box>
  );
};
export default Profile;