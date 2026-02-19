import {
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Grid,
  GridItem,
  HStack,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Select,
  Text,
  VStack,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const rescheduleSchema = z.object({
  appointmentDate: z.string().min(1, "Appointment date is required"),
  appointmentTime: z.string().min(1, "Please select a time slot"),
});

type RescheduleFormData = z.infer<typeof rescheduleSchema>;

interface PatientData {
  appointmentId: number;
  patientName: string;
  patientId: number;
  doctorId: number;
  doctorName: string;
  patientGender?: string;
  patientDob?: string;
  appointmentDate: string;
  appointmentTime: string;
}

interface RescheduleAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientData: PatientData;
  onReschedule: (data: RescheduleFormData) => void;
}

export default function RescheduleAppointment({
  isOpen,
  onClose,
  patientData,
  onReschedule,
}: RescheduleAppointmentModalProps) {
  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [loadingTimeSlots, setLoadingTimeSlots] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<RescheduleFormData>({
    resolver: zodResolver(rescheduleSchema),
    defaultValues: {
      appointmentDate: "",
      appointmentTime: "",
    },
  });

  const watchedAppointmentDate = watch("appointmentDate");

 
  const fetchTimeSlots = async (doctorId: number, appointmentDate: string) => {
    if (!doctorId || !appointmentDate) {
      setTimeSlots([]);
      return;
    }

    setLoadingTimeSlots(true);
    try {
      const res = await fetcher(
        { path: `/user/get-doctor-timeslots` },
        { json: { doctorId, appointmentDate } }
      );

      if (res?.success && res.data) {
        setTimeSlots(res.data);
      } else {
        setTimeSlots([]);
      }
    } catch (error) {
      console.error("Error fetching time slots:", error);
      setTimeSlots([]);
    } finally {
      setLoadingTimeSlots(false);
    }
  };

 
  useEffect(() => {
    if (watchedAppointmentDate && patientData?.doctorId) {
      fetchTimeSlots(patientData.doctorId, watchedAppointmentDate);
    } else {
      setTimeSlots([]);
    }
  }, [watchedAppointmentDate, patientData?.doctorId]);

  const onSubmit = async (data: RescheduleFormData) => {
    try {
      const response = await fetcher(
        { path: "/user/reschedule-appointment" },
        {
          json: {
            appointmentId: patientData.appointmentId,
            appointmentDate: data.appointmentDate,
            appointmentTime: data.appointmentTime,
          },
        }
      );

      if (response.success) {
        toast.success("Appointment rescheduled successfully");
        reset();
        onReschedule(data);
        onClose();
      } else {
        throw new Error(response.message || "Failed to reschedule appointment");
      }
    } catch (error: any) {
      console.error("Error rescheduling appointment:", error);
      toast.error(error.message || "Error rescheduling appointment");
    }
  };

  const handleCancel = () => {
    reset();
    onClose();
  };

 
  const calculateAge = (dob: string) => {
    if (!dob) return "-";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age + " yrs";
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="6xl" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader
          fontSize="xl"
          fontWeight="700"
          color="teal.700"
          borderBottom="1px"
          borderColor="gray.200"
        >
          Reschedule Appointment
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody py={6}>
          <VStack spacing={6} align="stretch">
           
            <Box
              p={4}
              bg="blue.50"
              borderRadius="lg"
              borderLeft="4px"
              borderColor="blue.500"
            >
              <Text fontSize="md" fontWeight="600" color="blue.700" mb={3}>
                Patient Information
              </Text>
              <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                <GridItem>
                  <Text fontSize="xs" color="gray.600" mb={1}>
                    Patient Name
                  </Text>
                  <Text fontSize="sm" fontWeight="600">
                    {patientData.patientName}
                  </Text>
                </GridItem>
                <GridItem>
                  <Text fontSize="xs" color="gray.600" mb={1}>
                    Patient ID
                  </Text>
                  <Text fontSize="sm" fontWeight="600">
                    {patientData.patientId}
                  </Text>
                </GridItem>
                <GridItem>
                  <Text fontSize="xs" color="gray.600" mb={1}>
                    Doctor
                  </Text>
                  <Text fontSize="sm" fontWeight="600">
                    {patientData.doctorName}
                  </Text>
                </GridItem>
                {patientData.patientGender && (
                  <GridItem>
                    <Text fontSize="xs" color="gray.600" mb={1}>
                      Gender
                    </Text>
                    <Text
                      fontSize="sm"
                      fontWeight="600"
                      textTransform="capitalize"
                    >
                      {patientData.patientGender.toLowerCase()}
                    </Text>
                  </GridItem>
                )}
                {patientData.patientDob && (
                  <GridItem>
                    <Text fontSize="xs" color="gray.600" mb={1}>
                      Age
                    </Text>
                    <Text fontSize="sm" fontWeight="600">
                      {calculateAge(patientData.patientDob)}
                    </Text>
                  </GridItem>
                )}
              </Grid>
            </Box>

           
            <Box
              p={4}
              bg="orange.50"
              borderRadius="lg"
              borderLeft="4px"
              borderColor="orange.500"
            >
              <Text fontSize="md" fontWeight="600" color="orange.700" mb={3}>
                Current Appointment
              </Text>
              <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                <GridItem>
                  <Text fontSize="xs" color="gray.600" mb={1}>
                    Date
                  </Text>
                  <Text fontSize="sm" fontWeight="600">
                    {patientData.appointmentDate
                      ? new Date(patientData.appointmentDate).toLocaleDateString()
                      : "-"}
                  </Text>
                </GridItem>
                <GridItem>
                  <Text fontSize="xs" color="gray.600" mb={1}>
                    Time
                  </Text>
                  <Text fontSize="sm" fontWeight="600">
                    {patientData.appointmentTime || "-"}
                  </Text>
                </GridItem>
              </Grid>
            </Box>

            <Divider />

           
            <Box as="form" onSubmit={handleSubmit(onSubmit)}>
              <Text fontSize="md" fontWeight="600" color="teal.700" mb={4}>
                Select New Date & Time
              </Text>
              <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                <GridItem>
                  <FormControl isInvalid={!!errors.appointmentDate}>
                    <FormLabel fontSize="sm" fontWeight="500">
                      Appointment Date *
                    </FormLabel>
                    <Input
                      {...register("appointmentDate")}
                      type="date"
                      onClick={(e) =>
                        (e.target as HTMLInputElement).showPicker?.()
                      }
                    />
                    <FormErrorMessage>
                      {errors.appointmentDate?.message}
                    </FormErrorMessage>
                  </FormControl>
                </GridItem>

                <GridItem>
                  <FormControl isInvalid={!!errors.appointmentTime}>
                    <FormLabel fontSize="sm" fontWeight="500">
                      Available Time Slots *
                    </FormLabel>
                    <Select
                      {...register("appointmentTime")}
                      placeholder={
                        loadingTimeSlots
                          ? "Loading slots..."
                          : !watchedAppointmentDate
                          ? "Select date first"
                          : timeSlots.length === 0
                          ? "No slots available"
                          : "Select time slot"
                      }
                      isDisabled={
                        loadingTimeSlots ||
                        !watchedAppointmentDate ||
                        timeSlots.length === 0
                      }
                    >
                      {timeSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </Select>
                    {timeSlots.length === 0 &&
                      watchedAppointmentDate &&
                      !loadingTimeSlots && (
                        <Text fontSize="xs" color="orange.500" mt={1}>
                          Doctor has no schedule for this day. Please select
                          another date.
                        </Text>
                      )}
                    <FormErrorMessage>
                      {errors.appointmentTime?.message}
                    </FormErrorMessage>
                  </FormControl>
                </GridItem>
              </Grid>

              <HStack justify="flex-end" spacing={3} pt={6}>
                <Button
                  variant="outline"
                  colorScheme="gray"
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
                <Button type="submit" colorScheme="teal">
                  Reschedule Appointment
                </Button>
              </HStack>
            </Box>
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
