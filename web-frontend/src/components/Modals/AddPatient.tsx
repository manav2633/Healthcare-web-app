import { fetcher } from "@/services/fetcher";
import {
  Box,
  Button,
  Divider,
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
  Switch,
  Text,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import { AsyncSelect } from "chakra-react-select";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import UserForm from "../UserForm";
import { ROLE, useUserStore } from "@/stores/user-store";
import { toast } from "react-toastify";
import { EditIcon } from "@chakra-ui/icons";
import PatientForm from "../PatientForm";

const patientSchema = z.object({
  patientId: z.number().min(1, "Patient is required"),
  doctorId: z.number().min(1, "Doctor is required"),
  appointmentDate: z.string().min(1, "Appointment date is required"),
  appointmentTime: z.string().min(1, "Appointment time is required"),
  enableVitals: z.boolean().optional(),
  vitals: z
    .object({
      bp: z
        .string()
        .refine((val) => !val || /^\d{2,3}\/\d{2,3}$/.test(val), {
          message: "Invalid BP format (e.g., 120/80)",
        })
        .optional(),
      pulseRate: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid pulse rate",
        })
        .optional(),
      spo2: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid SpO₂ value",
        })
        .optional(),
      weight: z
        .string()
        .refine((val) => !val || /^\d{1,3}(\.\d{1,2})?$/.test(val), {
          message: "Invalid weight",
        })
        .optional(),
      temperature: z
        .string()
        .refine(
          (val) =>
            !val ||
            (/^\d{1,3}(\.\d{1,2})?$/.test(val) && Number(val) < 109),
          {
            message: "Temperature must be < 109",
          }
        )
        .optional(),

      respiratoryRate: z
        .string()
        .refine((val) => !val || /^\d{1,2}$/.test(val), {
          message: "Invalid respiratory rate",
        })
        .optional(),
      rbs: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid RBS value",
        })
        .optional(),
      height: z
        .string()
        .refine((val) => !val || /^\d{1,3}$/.test(val), {
          message: "Invalid height",
        })
        .optional(),
    })
    .optional(),
});

type PatientFormData = z.infer<typeof patientSchema>;

interface Props {
  onClose: () => void;
  onSave: (data: PatientFormData) => void;
  prefilledDate?: string;
  prefilledTime?: string;
}

export default function AddPatient({ onClose, onSave, prefilledDate, prefilledTime }: Props) {
  const user = useUserStore?.use?.user();

  const addCustomerDisc = useDisclosure();
  const editPatientDisc = useDisclosure();

  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<any>(null);
  const [_customers, setCustomers] = useState<any[]>([]);
  const [customerInputText, setCustomerInputText] = useState("");
  const [timeSlots, setTimeSlots] = useState<string[]>([]);
  const [loadingTimeSlots, setLoadingTimeSlots] = useState(false);

  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getCurrentTime = () => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const findNearestTimeSlot = (slots: string[], currentTime: string) => {
    if (slots.length === 0) return null;
    const current = currentTime.split(':').map(Number);
    const currentMinutes = current[0] * 60 + current[1];
    for (const slot of slots) {
      const slotTime = slot.split(':').map(Number);
      const slotMinutes = slotTime[0] * 60 + slotTime[1];
      if (slotMinutes >= currentMinutes) return slot;
    }
    return slots[0];
  };

  const isCurrentUserDoctor = user?.roles === "DOCTOR";

  const findDoctors = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: `/user/doctors` },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data.map((doc: any) => ({
          value: doc.id,
          label: `${doc.first_name} ${doc.last_name}`,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching doctors:", error);
      return [];
    }
  };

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

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
    reset,
    setValue,
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    mode: "onChange",
    defaultValues: {
      patientId: 0,
      doctorId: 0,
      appointmentDate: prefilledDate || getCurrentDate(),
      appointmentTime: prefilledTime || "",
      enableVitals: false,
      vitals: {
        bp: "",
        pulseRate: "",
        spo2: "",
        weight: "",
        temperature: "",
        respiratoryRate: "",
        rbs: "",
        height: "",
      },
    },
  });

  useEffect(() => {
    if (prefilledDate) {
      setValue("appointmentDate", prefilledDate, { shouldValidate: false });
    }
    if (prefilledTime) {
      setValue("appointmentTime", prefilledTime, { shouldValidate: false });
    }
  }, [prefilledDate, prefilledTime, setValue]);

  const watchedDoctorId = watch("doctorId");
  const watchedAppointmentDate = watch("appointmentDate");

  useEffect(() => {
    if (watchedDoctorId && watchedAppointmentDate) {
      fetchTimeSlots(watchedDoctorId, watchedAppointmentDate);
    } else {
      setTimeSlots([]);
      setValue("appointmentTime", "", { shouldValidate: false });
    }
  }, [watchedDoctorId, watchedAppointmentDate]);

  useEffect(() => {
    if (isCurrentUserDoctor && user) {
      const doctorOption = {
        value: user.id,
        label: `${user.firstName} ${user.lastName}`,
      };
      setSelectedDoctor(doctorOption);
      setValue("doctorId", user.id, { shouldValidate: false });
    }
  }, [isCurrentUserDoctor, user, setValue]);

  // 🔒 Guard against submission during sub-modals
  const onSubmit = async (data: PatientFormData) => {
    if (addCustomerDisc.isOpen || editPatientDisc.isOpen) {
      toast.warn("Please complete patient operation first.");
      return;
    }

    try {
      const response = await fetcher(
        { path: "/user/save-appoinment" },
        {
          json: {
            patientId: data.patientId,
            doctorId: data.doctorId,
            appointmentDate: data.appointmentDate,
            appointmentTime: data.appointmentTime,
            vitals: data.enableVitals ? data.vitals : undefined,
          },
        }
      );

      if (response.success) {
        toast.success("Appointment created successfully");
        reset();
        onClose();
        onSave(data);
      } else {
        throw new Error(response.message || "Failed to create appointment");
      }
    } catch (error: any) {
      console.error("Error creating appointment:", error);
      toast.error(error.message || "Error creating appointment");
    }
  };

  const onFormError = (errors: any) => {
    console.log("Form validation errors:", errors);
    toast.error("Please fix the form errors before submitting");
  };

  const onCancel = () => {
    reset();
    onClose();
  };

  const handleDoctorChange = (doctor: any) => {
    setSelectedDoctor(doctor);
    setValue("doctorId", doctor?.value || 0, { shouldValidate: false });
  };

  const findCustomers = async (inputText: string) => {
    setCustomerInputText(inputText);
    const res = await fetcher(
      { path: `/user/patients` },
      { json: { keywords: inputText } }
    );
    if (res?.success && res.data?.length > 0) {
      setCustomers(res.data);
      return res.data.map((it: any) => ({
        value: Number(it.id), // 👈 Force number
        label: `${it.first_name} ${it.last_name} | ID: ${it.id} | ${it.gender} | ${it.mobile}`,
      }));
    }
    return ADD_NEW_OPTION;
  };

  const handleCustomerChange = (customer: any) => {
    if (!customer) {
      setSelectedCustomer(null);
      setValue("patientId", 0, { shouldValidate: false });
      return;
    }
    if (customer?.value === -1) {
      addCustomerDisc.onOpen();
      setSelectedCustomer(null);
      setValue("patientId", 0, { shouldValidate: false });
      return;
    }

    // Ensure value is number
    const patientId = Number(customer?.value);
    setSelectedCustomer({ ...customer, value: patientId });
    setValue("patientId", patientId, { shouldValidate: false });
  };

  const calculateAge = (dob: number) => {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getSelectedPatientData = () => {
    if (!selectedCustomer || !_customers) return null;
    return _customers.find((c: any) => c.id === selectedCustomer?.value);
  };

  const selectedPatientData = getSelectedPatientData();

  const handleBPChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/[^\d]/g, '');
    if (value.length > 3) {
      const systolic = value.slice(0, 3);
      const diastolic = value.slice(3, 6);
      value = `${systolic}/${diastolic}`;
    }
    setValue("vitals.bp", value, { shouldValidate: false });
  };

  const onSaveCustomer = (customer: any) => {
    toast.success("Patient added successfully");
    const patientId = Number(customer?.id); // 👈 Convert to number
    const newOption = {
      value: patientId, // 👈 Must be number
      label: `${customer?.first_name} ${customer?.last_name} | ID: ${customer?.id} | ${customer?.gender} | ${customer?.mobile}`,
    };
    setSelectedCustomer(newOption);
    setValue("patientId", patientId, { shouldValidate: true }); // 👈 number
    addCustomerDisc.onClose();
  };
  return (
    <Box as="form" onSubmit={handleSubmit(onSubmit, onFormError)}>
      <VStack spacing={6} align="stretch">
        <Box>
          <Grid templateColumns="3.5fr 2.5fr 1fr 1fr" gap={2}>
            {/* Patient */}
            <GridItem>
              <FormControl isInvalid={!!errors.patientId}>
                <FormLabel>Patient *</FormLabel>
                <AsyncSelect
                  placeholder="Patient name or mobile"
                  isClearable
                  loadOptions={findCustomers}
                  onChange={handleCustomerChange}
                  value={selectedCustomer}
                  cacheOptions
                  defaultOptions
                />
                <FormErrorMessage>{errors.patientId?.message}</FormErrorMessage>
              </FormControl>
            </GridItem>

            {/* Doctor */}
            <GridItem>
              <FormControl isInvalid={!!errors.doctorId}>
                <FormLabel>Doctor *</FormLabel>
                <AsyncSelect
                  placeholder={isCurrentUserDoctor ? "Current doctor selected" : "Type doctor name"}
                  isClearable={!isCurrentUserDoctor}
                  loadOptions={findDoctors}
                  onChange={handleDoctorChange}
                  value={selectedDoctor}
                  cacheOptions
                  defaultOptions
                  isDisabled={isCurrentUserDoctor}
                />
                <FormErrorMessage>{errors.doctorId?.message}</FormErrorMessage>
              </FormControl>
            </GridItem>

            {/* Appointment Date */}
            <GridItem>
              <FormControl isInvalid={!!errors.appointmentDate}>
                <FormLabel>Appointment Date *</FormLabel>
                <Input
                  {...register("appointmentDate")}
                  type="date"
                  onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                />
                <FormErrorMessage>{errors.appointmentDate?.message}</FormErrorMessage>
              </FormControl>
            </GridItem>

            {/* Time Slot */}
            <GridItem>
              <FormControl isInvalid={!!errors.appointmentTime}>
                <FormLabel>Available Slots *</FormLabel>
                <Select
                  {...register("appointmentTime")}
                  placeholder={
                    loadingTimeSlots
                      ? "Loading slots..."
                        : timeSlots.length === 0
                          ? "No slots available"
                          : "Select time slot"
                  }
                  isDisabled={loadingTimeSlots || !watchedDoctorId || !watchedAppointmentDate || timeSlots.length === 0}
                >
                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </Select>
                {timeSlots.length === 0 && watchedDoctorId && watchedAppointmentDate && !loadingTimeSlots && (
                  <Text fontSize="xs" color="orange.500" mt={1}>
                    Doctor has no schedule for this day. Please select another date.
                  </Text>
                )}
                <FormErrorMessage>{errors.appointmentTime?.message}</FormErrorMessage>
              </FormControl>
            </GridItem>
          </Grid>
          {selectedPatientData && (
            <Box mt={3} p={2} bg="blue.50" borderRadius="md" borderWidth={1} borderColor="blue.200" position="relative">
              <Button
                size="xs"
                variant="ghost"
                colorScheme="blue"
                position="absolute"
                top={1}
                right={1}
                onClick={editPatientDisc.onOpen}
                aria-label="Edit patient"
              >
                <EditIcon boxSize={3} />
              </Button>
              <Grid templateColumns="repeat(6, 1fr)" gap={2} fontSize="sm">
                <Text><strong>First:</strong> {selectedPatientData.first_name}</Text>
                <Text><strong>Last:</strong> {selectedPatientData.last_name}</Text>
                <Text><strong>Mobile:</strong> {selectedPatientData.mobile}</Text>
                <Text><strong>Gender:</strong> {selectedPatientData.gender?.toLowerCase()}</Text>
                <Text><strong>DOB:</strong> {formatDate(selectedPatientData.date_of_birth)}</Text>
                <Text><strong>Age:</strong> {calculateAge(selectedPatientData.date_of_birth)} yrs</Text>
              </Grid>
            </Box>
          )}
        </Box>

        <Divider />

        <Box>
          <HStack justify="space-between" align="center" mb={4}>
            <Text fontSize="lg" fontWeight="600" color="teal.700">
              Vital Information
            </Text>
            <Controller
              name="enableVitals"
              control={control}
              defaultValue={false}
              render={({ field: { onChange, value } }) => (
                <FormControl display="flex" alignItems="center">
                  <FormLabel htmlFor="enable-vitals" mb="0" fontSize="sm">
                    Enable Vitals Entry
                  </FormLabel>
                  <Switch
                    id="enable-vitals"
                    isChecked={value}
                    onChange={onChange}
                    colorScheme="teal"
                  />
                </FormControl>
              )}
            />
          </HStack>

          {watch("enableVitals") && (
            <Grid templateColumns="repeat(4, 1fr)" gap={4}>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.bp}>
                  <FormLabel fontSize="sm">BP Measured</FormLabel>
                  <Input
                    {...register("vitals.bp")}
                    placeholder="120/80"
                    onChange={handleBPChange}
                    maxLength={7}
                  />
                  <FormErrorMessage>{errors.vitals?.bp?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.pulseRate}>
                  <FormLabel fontSize="sm">Pulse Rate (PR)</FormLabel>
                  <Input
                    {...register("vitals.pulseRate")}
                    placeholder="72"
                  />
                  <FormErrorMessage>{errors.vitals?.pulseRate?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.spo2}>
                  <FormLabel fontSize="sm">SpO₂ (%)</FormLabel>
                  <Input
                    {...register("vitals.spo2")}
                    placeholder="98"
                  />
                  <FormErrorMessage>{errors.vitals?.spo2?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.weight}>
                  <FormLabel fontSize="sm">Weight (kg)</FormLabel>
                  <Input
                    {...register("vitals.weight")}
                    placeholder="65.0"
                  />
                  <FormErrorMessage>{errors.vitals?.weight?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.temperature}>
                  <FormLabel fontSize="sm">Temperature</FormLabel>
                  <Input
                    {...register("vitals.temperature")}
                    placeholder="98.6"
                  />
                  <FormErrorMessage>{errors.vitals?.temperature?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.respiratoryRate}>
                  <FormLabel fontSize="sm">Respiratory Rate (RR)</FormLabel>
                  <Input
                    {...register("vitals.respiratoryRate")}
                    placeholder="16"
                  />
                  <FormErrorMessage>{errors.vitals?.respiratoryRate?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.rbs}>
                  <FormLabel fontSize="sm">RBS</FormLabel>
                  <Input
                    {...register("vitals.rbs")}
                    placeholder="110"
                  />
                  <FormErrorMessage>{errors.vitals?.rbs?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
              <GridItem>
                <FormControl isInvalid={!!errors.vitals?.height}>
                  <FormLabel fontSize="sm">Height (cm)</FormLabel>
                  <Input
                    {...register("vitals.height")}
                    placeholder="170"
                  />
                  <FormErrorMessage>{errors.vitals?.height?.message}</FormErrorMessage>
                </FormControl>
              </GridItem>
            </Grid>
          )}
        </Box>

        <HStack justify="flex-end" spacing={3} pt={4}>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" colorScheme="teal">
            Book Appointment
          </Button>
        </HStack>
      </VStack>

      {/* Add New Patient Modal */}
      {addCustomerDisc.isOpen && (
        <Modal
          isCentered
          size="6xl"
          isOpen={addCustomerDisc.isOpen}
          onClose={addCustomerDisc.onClose}
        >
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Add Patient</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <PatientForm
                onSuccess={(customer: any) => {
                  toast.success("Patient added successfully");
                  const patientId = Number(customer?.id);
                  const newOption = {
                    value: patientId,
                    label: `${customer?.first_name} ${customer?.last_name} | ID: ${customer?.id} | ${customer?.gender} | ${customer?.mobile}`,
                  };
                  setSelectedCustomer(newOption);
                  setValue("patientId", patientId, { shouldValidate: true });
                  addCustomerDisc.onClose();
                }}
                onCancel={addCustomerDisc.onClose}
              />
            </ModalBody>
          </ModalContent>
        </Modal>
      )}

      {/* Edit Patient Modal */}
      {editPatientDisc.isOpen && selectedPatientData && (
        <Modal
          isCentered
          size="6xl"
          isOpen={editPatientDisc.isOpen}
          onClose={editPatientDisc.onClose}
        >
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Edit Patient</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
              <PatientForm
                patientId={selectedPatientData.id}
                isEditMode={true}
                onSuccess={(updatedPatient: any) => {
                  toast.success("Patient updated successfully");
                  const patientId = Number(updatedPatient?.id);
                  const updatedOption = {
                    value: patientId,
                    label: `${updatedPatient?.first_name} ${updatedPatient?.last_name} | ID: ${updatedPatient?.id} | ${updatedPatient?.gender} | ${updatedPatient?.mobile}`,
                  };
                  setSelectedCustomer(updatedOption);
                  setValue("patientId", patientId, { shouldValidate: true });
                  editPatientDisc.onClose();
                }}
                onCancel={editPatientDisc.onClose}
              />
            </ModalBody>
          </ModalContent>
        </Modal>
      )}
    </Box>
  );
}

export const ADD_NEW_OPTION = [{ label: "No options. Add new?", value: -1 }];