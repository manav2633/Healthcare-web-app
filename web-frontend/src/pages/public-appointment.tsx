// pages/public-appointment.tsx

"use client";

import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Container,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Grid,
  GridItem,
  Heading,
  Input,
  Select,
  Text,
  VStack,
  useToast,
  Spinner,
  Center,
  Alert,
  AlertIcon,
  HStack,
  Card,
  CardBody,
} from "@chakra-ui/react";
import { AsyncSelect } from "chakra-react-select";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "next/router";
import { fetcher } from "@/services/fetcher";
import { decryptTenantId } from "@/utils/custom_encryption";

const publicAppointmentSchema = z.object({
  mobile: z.string().min(10, "Mobile number must be at least 10 digits"),
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"], { required_error: "Gender is required" }),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  doctorId: z.number().min(1, "Please select a doctor"),
  appointmentDate: z.string().min(1, "Appointment date is required"),
  appointmentTime: z.string().min(1, "Appointment time is required"),
});

type PublicAppointmentFormData = z.infer<typeof publicAppointmentSchema>;

export default function PublicAppointment() {
  const router = useRouter();
  const toast = useToast();

  const [mounted, setMounted] = useState(false);
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [invalidLink, setInvalidLink] = useState(false);
  const [patientData, setPatientData] = useState<any>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [loadingTimeSlots, setLoadingTimeSlots] = useState(false);
  const [checkingMobile, setCheckingMobile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isExistingPatient, setIsExistingPatient] = useState(false);
  const [allDoctors, setAllDoctors] = useState<any[]>([]);
  const [mobileChecked, setMobileChecked] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<PublicAppointmentFormData>({
    resolver: zodResolver(publicAppointmentSchema),
    defaultValues: {
      mobile: "",
      firstName: "",
      lastName: "",
      gender: undefined,
      dateOfBirth: "",
      doctorId: 0,
      appointmentDate: "",
      appointmentTime: "",
    },
  });

  const watchedDoctorId = watch("doctorId");
  const watchedAppointmentDate = watch("appointmentDate");
  const watchedMobile = watch("mobile");

  // Handle client-side mounting
  useEffect(() => {
    setMounted(true);
  }, []);

  // Extract and decrypt tenant_id from URL
  useEffect(() => {
    if (!mounted || !router.isReady) return;

    const encryptedTenantId = router.query.tenant_id as string;

    console.log('Encrypted Tenant ID from URL:', encryptedTenantId);

    if (encryptedTenantId) {
      try {
        const decryptedTenantId = decryptTenantId(encryptedTenantId);

        console.log('Decrypted Tenant ID:', decryptedTenantId);

        if (decryptedTenantId !== null) {
          setTenantId(decryptedTenantId);
          setInvalidLink(false);
          setValue("appointmentDate", getCurrentDate());
        } else {
          console.error('Failed to decrypt tenant ID');
          setInvalidLink(true);
          toast({
            title: "Invalid Link",
            description: "The appointment link is invalid or has been tampered with.",
            status: "error",
            duration: 5000,
            isClosable: true,
          });
        }
      } catch (error) {
        console.error("Error decrypting tenant ID:", error);
        setInvalidLink(true);
        toast({
          title: "Invalid Link",
          description: "The appointment link is invalid.",
          status: "error",
          duration: 5000,
          isClosable: true,
        });
      }
    } else {
      setInvalidLink(true);
      toast({
        title: "Missing Information",
        description: "Tenant information is missing from the link.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    }
  }, [mounted, router.isReady, router.query.tenant_id, toast, setValue]);

  // Fetch time slots when doctor and date are selected
  useEffect(() => {
    if (watchedDoctorId && watchedAppointmentDate && tenantId) {
      fetchTimeSlots(watchedDoctorId, watchedAppointmentDate);
    } else {
      setTimeSlots([]);
      setValue("appointmentTime", "");
    }
  }, [watchedDoctorId, watchedAppointmentDate, tenantId, setValue]);

  // Fetch all doctors on mount and auto-select if only one
  useEffect(() => {
    if (tenantId) {
      fetchAllDoctors();
    }
  }, [tenantId]);

  const fetchAllDoctors = async () => {
    if (!tenantId) return;

    try {
      const res = await fetcher(
        { path: `/public-apis/doctors` },
        {
          json: {
            keywords: "",
            tenantId: tenantId
          }
        }
      );

      if (res?.success && res.data?.length > 0) {
        const doctors = res.data.map((doc: any) => ({
          value: doc.id,
          label: `${doc.first_name} ${doc.last_name || ''} - ${doc.specialization || "General"}`,
        }));
        
        setAllDoctors(doctors);

        // Auto-select if only one doctor
        if (doctors.length === 1) {
          setSelectedDoctor(doctors[0]);
          setValue("doctorId", doctors[0].value);
        }
      }
    } catch (error) {
      console.error("Error fetching all doctors:", error);
    }
  };

  function getCurrentDate() {
    const today = new Date();
    return today.toISOString().split("T")[0];
  }

  function getCurrentTime() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  }

  function findNearestTimeSlot(slots: string[], currentTime: string) {
    if (slots.length === 0) return null;

    const current = currentTime.split(":").map(Number);
    const currentMinutes = current[0] * 60 + current[1];

    for (const slot of slots) {
      const slotTime = slot.split(":").map(Number);
      const slotMinutes = slotTime[0] * 60 + slotTime[1];

      if (slotMinutes >= currentMinutes) {
        return slot;
      }
    }

    return slots[0];
  }

  // Filter time slots based on current time if today is selected
  const getFilteredTimeSlots = () => {
    const selectedDate = watchedAppointmentDate;
    const today = getCurrentDate();

    if (selectedDate === today) {
      const currentTime = getCurrentTime();
      const current = currentTime.split(":").map(Number);
      const currentMinutes = current[0] * 60 + current[1];

      return timeSlots.filter((slot) => {
        const slotTime = slot.split(":").map(Number);
        const slotMinutes = slotTime[0] * 60 + slotTime[1];
        return slotMinutes > currentMinutes;
      });
    }

    return timeSlots;
  };

  const checkMobileNumber = async () => {
    if (!watchedMobile || watchedMobile.length < 10) {
      toast({
        title: "Invalid Mobile",
        description: "Please enter a valid mobile number",
        status: "error",
        duration: 3000,
      });
      return;
    }

    if (!tenantId) {
      toast({
        title: "Error",
        description: "Tenant information is missing",
        status: "error",
        duration: 3000,
      });
      return;
    }

    setCheckingMobile(true);
    try {
      const res = await fetcher(
        { path: "/public-apis/check-patient" },
        {
          json: {
            mobile: watchedMobile,
            tenantId: tenantId
          }
        }
      );

      console.log('Check patient response:', res);

      if (res?.success && res.data) {
        // Format dateOfBirth from timestamp to YYYY-MM-DD
        let formattedDateOfBirth = "";
        if (res.data.dateOfBirth) {
          const date = new Date(res.data.dateOfBirth);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          formattedDateOfBirth = `${year}-${month}-${day}`;
        }

        setPatientData(res.data);
        setIsExistingPatient(true);
        setMobileChecked(true);
        setValue("firstName", res.data.firstName || "");
        setValue("lastName", res.data.lastName || "");
        setValue("gender", res.data.gender || undefined);
        setValue("dateOfBirth", formattedDateOfBirth);
        toast({
          title: "Welcome Back!",
          description: `Welcome ${res.data.firstName} ${res.data.lastName}`,
          status: "success",
          duration: 3000,
        });
      }
      else {
        setPatientData(null);
        setIsExistingPatient(false);
        setMobileChecked(true);
        toast({
          title: "New Patient",
          description: "Please provide your details to continue",
          status: "info",
          duration: 3000,
        });
      }
    } catch (error) {
      console.error("Error checking mobile:", error);
      toast({
        title: "Error",
        description: "Failed to verify mobile number",
        status: "error",
        duration: 3000,
      });
    } finally {
      setCheckingMobile(false);
    }
  };

  const findDoctors = async (inputText: string) => {
    if (!tenantId) {
      console.error('Tenant ID not available');
      return [];
    }

    try {
      console.log('Fetching doctors with:', { keywords: inputText, tenantId });

      const res = await fetcher(
        { path: `/public-apis/doctors` },
        {
          json: {
            keywords: inputText,
            tenantId: tenantId
          }
        }
      );

      console.log('Doctors response:', res);

      if (res?.success && res.data?.length > 0) {
        return res.data.map((doc: any) => ({
          value: doc.id,
          label: `${doc.first_name} ${doc.last_name || ''} - ${doc.specialization || "General"}`,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching doctors:", error);
      return [];
    }
  };

  const fetchTimeSlots = async (doctorId: number, appointmentDate: string) => {
    if (!doctorId || !appointmentDate || !tenantId) {
      setTimeSlots([]);
      return;
    }

    setLoadingTimeSlots(true);
    try {
      const res = await fetcher(
        { path: `/public-apis/get-doctor-timeslots` },
        {
          json: {
            doctorId,
            appointmentDate,
            tenantId
          }
        }
      );

      console.log('Time slots response:', res);

      if (res?.success && res.data) {
        setTimeSlots(res.data);

        const today = getCurrentDate();
        if (appointmentDate === today && res.data.length > 0) {
          const currentTime = getCurrentTime();
          const nearestSlot = findNearestTimeSlot(res.data, currentTime);
          if (nearestSlot) {
            setTimeout(() => {
              setValue("appointmentTime", nearestSlot, { shouldValidate: true });
            }, 100);
          }
        }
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

  const handleDoctorChange = (doctor: any) => {
    setSelectedDoctor(doctor);
    setValue("doctorId", doctor?.value || 0);
  };

  const onSubmit = async (data: PublicAppointmentFormData) => {
    if (!tenantId) {
      toast({
        title: "Error",
        description: "Tenant information is missing",
        status: "error",
        duration: 3000,
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetcher(
        { path: "/public-apis/book-appointment" },
        {
          json: {
            tenantId: tenantId,
            mobile: data.mobile,
            firstName: data.firstName,
            lastName: data.lastName,
            gender: data.gender,
            dateOfBirth: data.dateOfBirth,
            doctorId: data.doctorId,
            appointmentDate: data.appointmentDate,
            appointmentTime: data.appointmentTime,
            isNewPatient: !patientData,
          },
        }
      );

      if (response.success) {
        toast({
          title: "Success!",
          description: "Your appointment has been booked successfully",
          status: "success",
          duration: 5000,
        });

        reset();
        setPatientData(null);
        setIsExistingPatient(false);
        setMobileChecked(false);
        setSelectedDoctor(null);
        setValue("appointmentDate", getCurrentDate());
        window.location.reload()
        // Re-fetch and auto-select single doctor if applicable
        fetchAllDoctors();
      } else {
        throw new Error(response.message || "Failed to book appointment");
      }
    } catch (error: any) {
      console.error("Error booking appointment:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to book appointment",
        status: "error",
        duration: 5000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted) {
    return null;
  }

  if (invalidLink) {
    return (
      <Container maxW="container.sm" py={4} px={3}>
        <Center h="50vh">
          <VStack spacing={3}>
            <Alert status="error" borderRadius="md" fontSize="sm">
              <AlertIcon />
              <Box>
                <Text fontWeight="semibold" fontSize="sm">Invalid Appointment Link</Text>
                <Text fontSize="xs">
                  The link you're trying to access is invalid or has expired.
                </Text>
              </Box>
            </Alert>
          </VStack>
        </Center>
      </Container>
    );
  }

  if (!tenantId) {
    return (
      <Container maxW="container.sm" py={4} px={3}>
        <Center h="50vh">
          <VStack spacing={3}>
            <Spinner size="lg" color="teal.500" />
            <Text fontSize="sm">Verifying link...</Text>
          </VStack>
        </Center>
      </Container>
    );
  }

  const filteredTimeSlots = getFilteredTimeSlots();

  console.log('Rendering appointment form with tenantId:', errors);
  return (
    <Container maxW="container.sm" py={3} px={3}>
      <VStack spacing={3} align="stretch">
        <Box textAlign="center">
          <Heading size="md" color="teal.600" mb={1}>
            Book Appointment
          </Heading>
          <Text color="gray.600" fontSize="xs">
            Quick and easy booking
          </Text>
        </Box>

        <Card shadow="sm">
          <CardBody p={3}>
            <Box as="form" onSubmit={handleSubmit(onSubmit)}>
              <VStack spacing={3} align="stretch">
                {/* Mobile Number */}
                <FormControl isInvalid={!!errors.mobile}>
                  <FormLabel fontSize="xs" mb={1}>Mobile Number *</FormLabel>
                  <HStack spacing={2}>
                    <Input
                      {...register("mobile")}
                      type="tel"
                      placeholder="Enter mobile number"
                      size="sm"
                    />
                    <Button
                      colorScheme="teal"
                      size="sm"
                      onClick={checkMobileNumber}
                      isLoading={checkingMobile}
                      minW="70px"
                    >
                      Check
                    </Button>
                  </HStack>
                  <FormErrorMessage fontSize="xs">{errors.mobile?.message}</FormErrorMessage>
                </FormControl>

                {/* Show rest of form only after mobile is checked */}
                {mobileChecked && (
                  <>
                    {/* Welcome Message for Existing Patient */}
                    {isExistingPatient && patientData && (
                      <Alert status="success" borderRadius="md" py={2}>
                        <AlertIcon boxSize={4} />
                        <Box>
                          <Text fontWeight="semibold" fontSize="xs" mb={0}>
                            Welcome back, {patientData.firstName} {patientData.lastName}!
                          </Text>
                        </Box>
                      </Alert>
                    )}

                    {/* Patient Details - Only show for new patients */}
                    {!isExistingPatient && (
                      <Grid templateColumns="repeat(2, 1fr)" gap={2}>
                        <GridItem>
                          <FormControl isInvalid={!!errors.firstName}>
                            <FormLabel fontSize="xs" mb={1}>First Name *</FormLabel>
                            <Input
                              {...register("firstName")}
                              placeholder="First name"
                              size="sm"
                            />
                            <FormErrorMessage fontSize="xs">
                              {errors.firstName?.message}
                            </FormErrorMessage>
                          </FormControl>
                        </GridItem>
                        <GridItem>
                          <FormControl isInvalid={!!errors.lastName}>
                            <FormLabel fontSize="xs" mb={1}>Last Name *</FormLabel>
                            <Input
                              {...register("lastName")}
                              placeholder="Last name"
                              size="sm"
                            />
                            <FormErrorMessage fontSize="xs">
                              {errors.lastName?.message}
                            </FormErrorMessage>
                          </FormControl>
                        </GridItem>
                        <GridItem>
                          <FormControl isInvalid={!!errors.gender}>
                            <FormLabel fontSize="xs" mb={1}>Gender *</FormLabel>
                            <Select {...register("gender")} placeholder="Select" size="sm">
                              <option value="MALE">Male</option>
                              <option value="FEMALE">Female</option>
                              <option value="OTHER">Other</option>
                            </Select>
                            <FormErrorMessage fontSize="xs">
                              {errors.gender?.message}
                            </FormErrorMessage>
                          </FormControl>
                        </GridItem>
                        <GridItem>
                          <FormControl isInvalid={!!errors.dateOfBirth}>
                            <FormLabel fontSize="xs" mb={1}>Date of Birth *</FormLabel>
                            <Input
                              {...register("dateOfBirth")}
                              type="date"
                              size="sm"
                              max={getCurrentDate()}
                              onClick={(e) =>
                                (e.target as HTMLInputElement).showPicker?.()
                              }
                            />
                            <FormErrorMessage fontSize="xs">
                              {errors.dateOfBirth?.message}
                            </FormErrorMessage>
                          </FormControl>
                        </GridItem>
                      </Grid>
                    )}

                    {/* Doctor Selection */}
                    <FormControl isInvalid={!!errors.doctorId}>
                      <FormLabel fontSize="xs" mb={1}>Select Doctor *</FormLabel>
                      <AsyncSelect
                        placeholder="Type doctor name"
                        isClearable
                        loadOptions={findDoctors}
                        onChange={handleDoctorChange}
                        value={selectedDoctor}
                        cacheOptions
                        defaultOptions={allDoctors}
                        size="sm"
                        isDisabled={allDoctors.length === 1}
                        chakraStyles={{
                          control: (provided) => ({
                            ...provided,
                            minHeight: "32px",
                            fontSize: "14px",
                          }),
                          menu: (provided) => ({
                            ...provided,
                            fontSize: "14px",
                          }),
                        }}
                      />
                      <FormErrorMessage fontSize="xs">
                        {errors.doctorId?.message}
                      </FormErrorMessage>
                    </FormControl>

                    {/* Date and Time Selection */}
                    <Grid templateColumns="repeat(2, 1fr)" gap={2}>
                      <GridItem>
                        <FormControl isInvalid={!!errors.appointmentDate}>
                          <FormLabel fontSize="xs" mb={1}>Date *</FormLabel>
                          <Input
                            {...register("appointmentDate")}
                            type="date"
                            size="sm"
                            min={getCurrentDate()}
                            onClick={(e) =>
                              (e.target as HTMLInputElement).showPicker?.()
                            }
                          />
                          <FormErrorMessage fontSize="xs">
                            {errors.appointmentDate?.message}
                          </FormErrorMessage>
                        </FormControl>
                      </GridItem>

                      <GridItem>
                        <FormControl isInvalid={!!errors.appointmentTime}>
                          <FormLabel fontSize="xs" mb={1}>Time Slot *</FormLabel>
                          <Select
                            {...register("appointmentTime")}
                            placeholder={
                              loadingTimeSlots
                                ? "Loading..."
                                : !watchedDoctorId || !watchedAppointmentDate
                                  ? "Select date"
                                  : filteredTimeSlots.length === 0
                                    ? "No slots"
                                    : "Select time"
                            }
                            isDisabled={
                              loadingTimeSlots ||
                              !watchedDoctorId ||
                              !watchedAppointmentDate ||
                              filteredTimeSlots.length === 0
                            }
                            size="sm"
                          >
                            {filteredTimeSlots.map((slot) => (
                              <option key={slot} value={slot}>
                                {slot}
                              </option>
                            ))}
                          </Select>
                          <FormErrorMessage fontSize="xs">
                            {errors.appointmentTime?.message}
                          </FormErrorMessage>
                        </FormControl>
                      </GridItem>
                    </Grid>

                    {filteredTimeSlots.length === 0 &&
                      watchedDoctorId &&
                      watchedAppointmentDate &&
                      !loadingTimeSlots && (
                        <Text fontSize="xs" color="orange.500">
                          {watchedAppointmentDate === getCurrentDate()
                            ? "No available slots for today. Please select another date."
                            : "Doctor has no schedule for this day. Please select another date."}
                        </Text>
                      )}

                    <Button
                      type="submit"
                      colorScheme="teal"
                      size="sm"
                      isLoading={submitting}
                      loadingText="Booking..."
                      width="full"
                      mt={2}
                    >
                      Book Appointment
                    </Button>
                  </>
                )}
              </VStack>
            </Box>
          </CardBody>
        </Card>
      </VStack>
    </Container>
  );
}