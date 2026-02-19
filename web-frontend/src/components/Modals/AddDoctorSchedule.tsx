import React, { useState, useEffect } from "react";
import {
  ChakraProvider,
  extendTheme,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  FormErrorMessage,
  Input,
  Box,
  VStack,
  HStack,
  Text,
  Checkbox,
  Flex,
  useDisclosure,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  IconButton,
  Divider,
  Spinner,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import AsyncSelect from "react-select/async";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";
import { Trash2 } from "lucide-react";
import { useUserStore } from "@/stores/user-store";

const scheduleSchema = z.object({
  days: z.array(z.string()).min(1, "Select at least one day"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  slotDuration: z.string().min(1, "Slot duration is required"),
  active: z.boolean(),
});

type ScheduleFormData = z.infer<typeof scheduleSchema>;

interface AddDoctorScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: ScheduleFormData) => void;
}

function AddDoctorSchedule({
  isOpen,
  onClose,
  onSave,
}: AddDoctorScheduleModalProps) {
  const user=useUserStore?.use?.user();
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<ScheduleFormData>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      active: true,
      slotDuration: "30",
    },
  });

  const daysOfWeek = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  const toggleDay = (day: string) => {
    const newDays = selectedDays.includes(day)
      ? selectedDays.filter((d) => d !== day)
      : [...selectedDays, day];
    setSelectedDays(newDays);
    setValue("days", newDays);
  };

  const onSubmit = async (data: ScheduleFormData) => {
    setIsSubmitting(true);
    try {
      const scheduleData = {
        days: selectedDays,
        startTime: data.startTime,
        endTime: data.endTime,
        slotDuration: data.slotDuration,
        active: isActive,
      };

      const response = await fetcher(
        { path: "/user/save-doctor-schedule" },
        {
          json: {
            doctorId: user?.id,
            schedule: scheduleData,
          },
        }
      );

      if (response?.success) {
        toast.success("Schedule saved successfully");
        reset();
        setSelectedDays([]);
        setIsActive(true);
        
        
        if (onSave) {
          onSave(data);
        }
      } else {
        throw new Error(response?.message || "Failed to save schedule");
      }
    } catch (error: any) {
      console.error("Error saving schedule:", error);
      toast.error(error.message || "Failed to save schedule");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    reset();
    setSelectedDays([]);
    setIsActive(true);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader
          fontSize="lg"
          fontWeight="600"
          borderBottom="1px"
          borderColor="gray.200"
        >
          Add Schedule
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody py={6}>
          <VStack spacing={5} align="stretch">
           

          
            <Box as="form" onSubmit={handleSubmit(onSubmit)}>
            <VStack spacing={5} align="stretch">
              <FormControl isInvalid={!!errors.days}>
                <FormLabel fontSize="sm" fontWeight="500" mb={3}>
                  Days of the Week
                </FormLabel>
                <Flex gap={2} flexWrap="wrap">
                  {daysOfWeek.map((day) => (
                    <Button
                      key={day}
                      size="sm"
                      variant={selectedDays.includes(day) ? "solid" : "outline"}
                      colorScheme={selectedDays.includes(day) ? "gray" : "gray"}
                      onClick={() => toggleDay(day)}
                      type="button"
                      bg={selectedDays.includes(day) ? "gray.100" : "white"}
                      color="gray.700"
                      borderColor="gray.300"
                      _hover={{
                        bg: selectedDays.includes(day) ? "gray.200" : "gray.50",
                      }}
                    >
                      {day}
                    </Button>
                  ))}
                </Flex>
                <Text fontSize="xs" color="gray.500" mt={2}>
                  Select one or more days.
                </Text>
                <FormErrorMessage>{errors.days?.message}</FormErrorMessage>
              </FormControl>

              <HStack spacing={4} align="flex-start">
                <FormControl isInvalid={!!errors.startTime} flex={1}>
                  <FormLabel fontSize="sm" fontWeight="500">
                    Start Time
                  </FormLabel>
                  <Input {...register("startTime")} type="time" size="md" />
                  <FormErrorMessage>
                    {errors.startTime?.message}
                  </FormErrorMessage>
                </FormControl>

                <FormControl isInvalid={!!errors.endTime} flex={1}>
                  <FormLabel fontSize="sm" fontWeight="500">
                    End Time
                  </FormLabel>
                  <Input {...register("endTime")} type="time" size="md" />
                  <FormErrorMessage>{errors.endTime?.message}</FormErrorMessage>
                </FormControl>
              </HStack>

              <FormControl isInvalid={!!errors.slotDuration}>
                <FormLabel fontSize="sm" fontWeight="500">
                  Slot Duration (minutes)
                </FormLabel>
                <Input
                  {...register("slotDuration")}
                  type="number"
                  placeholder="30"
                  size="md"
                />
                <FormErrorMessage>
                  {errors.slotDuration?.message}
                </FormErrorMessage>
              </FormControl>

              <FormControl>
                <Checkbox
                  colorScheme="teal"
                  isChecked={isActive}
                  onChange={(e) => {
                    setIsActive(e.target.checked);
                    setValue("active", e.target.checked);
                  }}
                >
                  <div>Active</div>
                </Checkbox>
              </FormControl>

              <HStack justify="flex-end" spacing={3} pt={4}>
                <Button
                  variant="outline"
                  colorScheme="gray"
                  onClick={handleCancel}
                  isDisabled={isSubmitting}
                >
                  Close
                </Button>
                <Button 
                  type="submit" 
                  colorScheme="teal"
                  isLoading={isSubmitting}
                  loadingText="Saving..."
                >
                  Save
                </Button>
              </HStack>
            </VStack>
          </Box>
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

export default AddDoctorSchedule;
