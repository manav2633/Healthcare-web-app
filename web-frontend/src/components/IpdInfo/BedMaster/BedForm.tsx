import React, { useEffect, useState } from "react";
import {
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Select,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import AsyncSelect from "react-select/async";
import { z } from "zod";
import { fetcher } from "@/services/fetcher";
import { toast } from "react-toastify";

const bedInputSchema = z.object({
  id: z.number().optional(),
  bedNumber: z.string().min(1, "Bed number is required"),
  roomId: z.string().min(1, "Room is required"),
  bedType: z.string().min(1, "Bed type is required"),
  isActive: z.string(),
});

const bedSchema = bedInputSchema.transform((data) => ({
  ...data,
  isActive: data.isActive === "true",
}));

type BedFormInput = z.infer<typeof bedInputSchema>;
type BedFormData = z.infer<typeof bedSchema>;

interface Props {
  data?: any;
  onClose: () => void;
  onSave: () => void;
}

export default function BedForm({ data, onClose, onSave }: Props) {
  const [selectedRoom, setSelectedRoom] = useState<any>(null);
  const [roomCapacity, setRoomCapacity] = useState<number | null>(null);
  const [currentBeds, setCurrentBeds] = useState<number | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
    reset,
  } = useForm<BedFormInput>({
    resolver: zodResolver(bedInputSchema),
    defaultValues: {
      id: data?.id,
      bedNumber: data?.bedNumber || "",
      roomId: data?.room?.id?.toString() || "",
      bedType: data?.bedType || "",
      isActive: (data?.isActive ?? true).toString(),
    },
  });
  const findRooms = async (inputText: string) => {
    try {
      const res = await fetcher(
        { path: "/admission/rooms" },
        { json: { keywords: inputText } }
      );
      if (res?.success && res.data?.length > 0) {
        return res.data.map((room: any) => ({
          value: room.id,
          label: `Room ${room.roomNumber} - ${room.roomType} (${room.availableBeds}/${room.totalBeds} available)`,
          totalBeds: room.totalBeds,
          availableBeds: room.availableBeds,
        }));
      }
      return [];
    } catch (error) {
      console.error("Error fetching rooms:", error);
      return [];
    }
  };

  const handleRoomChange = (room: any) => {
    setSelectedRoom(room);
    setValue("roomId", room?.value?.toString() || "");

    if (room) {
      setRoomCapacity(room.totalBeds);
      setCurrentBeds(room.totalBeds - room.availableBeds); // occupied = total - available
    } else {
      setRoomCapacity(null);
      setCurrentBeds(null);
    }
  };

  const onSubmit = async (input: BedFormInput) => {
    try {
      const parsed = bedSchema.parse(input);
      const response = await fetcher(
        { path: "/ipd/beds/save" },
        { json: parsed }
      );

      if (response?.success) {
        toast.success(
          data ? "Bed updated successfully" : "Bed added successfully"
        );
        reset();
        onSave();
      } else {
        toast.error(
          response?.description ? (response?.description) : "Failed to save bed"
        );
      }
    } catch (error: any) {
      toast.error(error.message || "Error saving bed");
    }
  };
  useEffect(() => {
    if (data?.room) {
      const roomOption = {
        value: data.room.id,
        label: `Room ${data.room.roomNumber} - ${data.room.roomType} (${data.room.availableBeds}/${data.room.totalBeds} beds)`,
      };
      setSelectedRoom(roomOption);
      setValue("roomId", data.room.id.toString());
    }
  }, [data, setValue]);
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <VStack spacing={4} align="stretch">
        <FormControl isInvalid={!!errors.bedNumber}>
          <FormLabel>Bed Number *</FormLabel>
          <Input {...register("bedNumber")} placeholder="Enter bed number" />
          <FormErrorMessage>{errors.bedNumber?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.roomId}>
          <FormLabel>Room *</FormLabel>
          <AsyncSelect
            placeholder="Type room number"
            isClearable
            loadOptions={findRooms}
            onChange={handleRoomChange}
            value={selectedRoom}
          />
          <FormErrorMessage>{errors.roomId?.message}</FormErrorMessage>
          {roomCapacity !== null && currentBeds !== null && currentBeds >= roomCapacity && (
            <Text color="red.500" fontSize="sm">
              ⚠️ This room is already at full capacity ({roomCapacity} beds). You cannot add more beds.
            </Text>
          )}
        </FormControl>

        <FormControl isInvalid={!!errors.bedType}>
          <FormLabel>Bed Type *</FormLabel>
          <Select {...register("bedType")} placeholder="Select bed type">
            <option value="STANDARD">Standard</option>
            <option value="ELECTRIC">Electric</option>
            <option value="ICU">ICU</option>
            <option value="SPECIAL">Special</option>
          </Select>
          <FormErrorMessage>{errors.bedType?.message}</FormErrorMessage>
        </FormControl>

        <FormControl isInvalid={!!errors.isActive}>
          <FormLabel>Status</FormLabel>
          <Select {...register("isActive")}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
          <FormErrorMessage>{errors.isActive?.message}</FormErrorMessage>
        </FormControl>

        <HStack justify="flex-end" pt={4}>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" colorScheme="teal">
            {data ? "Update" : "Save"}
          </Button>
        </HStack>
      </VStack>
    </form>
  );
}
