import React, { useState } from "react";
import {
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
  Select,
  Textarea,
  Box,
  VStack,
  HStack,
  Text,
  Grid,
  GridItem,
  Avatar,
  IconButton,
} from "@chakra-ui/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Camera } from "lucide-react";

const doctorProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  mobile: z.string().min(10, "Valid mobile number is required"),
  email: z.string().email("Invalid email address"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
  gender: z.string().min(1, "Gender is required"),
  address: z.string().optional(),

  // New letterhead fields
  isLetterHead: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
  letterHeadTopMargin: z
    .number()
    .min(0, "Minimum 0mm")
    .max(50, "Maximum 50mm allowed")
    .optional(),
  letterHeadBottomMargin: z
    .number()
    .min(0, "Minimum 0mm")
    .max(50, "Maximum 50mm allowed")
    .optional(),
});

type DoctorProfileFormData = z.infer<typeof doctorProfileSchema>;

interface DoctorProfileData extends DoctorProfileFormData {
  profileImage?: string;
}

interface EditDoctorProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  doctorData?: DoctorProfileData;
  onUpdate: (data: DoctorProfileFormData) => void;
  isLoading?: boolean;
}

export default function EditDoctorProfileModal({
  isOpen,
  onClose,
  doctorData,
  onUpdate,
  isLoading = false,
}: EditDoctorProfileModalProps) {
  const [profileImage, setProfileImage] = useState(
    doctorData?.profileImage || ""
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<DoctorProfileFormData>({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: doctorData,
  });

  React.useEffect(() => {
    if (doctorData) {
      const formattedData = { ...doctorData };
      if (doctorData.dateOfBirth) {
        if (Array.isArray(doctorData.dateOfBirth)) {
          const [year, month, day] = doctorData.dateOfBirth;
          formattedData.dateOfBirth = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        } else if (typeof doctorData.dateOfBirth === 'string' && !doctorData.dateOfBirth.includes('-')) {
          const date = new Date(doctorData.dateOfBirth);
          if (!isNaN(date.getTime())) {
            formattedData.dateOfBirth = date.toISOString().split('T')[0];
          }
        }
      }
      reset(formattedData);
    }
  }, [doctorData, reset]);

  const onSubmit = (data: DoctorProfileFormData) => {
    onUpdate(data);
    onClose();
  };

  const handleCancel = () => {
    reset();
    onClose();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="6xl"
      isCentered
      scrollBehavior="inside"
    >
      <ModalOverlay />
      <ModalContent maxH="90vh">
        <ModalHeader
          fontSize="xl"
          fontWeight="700"
          color="teal.700"
          borderBottom="1px"
          borderColor="gray.200"
        >
          Edit Doctor Profile
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody py={6}>
          <Box as="form" onSubmit={handleSubmit(onSubmit)}>
            <VStack spacing={6} align="stretch">
              <Box textAlign="center">
                <Box position="relative" display="inline-block">
                  <Avatar
                    size="2xl"
                    src={profileImage}
                    name={`${doctorData?.firstName} ${doctorData?.lastName}`}
                  />
                  <IconButton
                    aria-label="Upload photo"
                    icon={<Camera size={20} />}
                    colorScheme="teal"
                    rounded="full"
                    size="sm"
                    position="absolute"
                    bottom="0"
                    right="0"
                    as="label"
                    cursor="pointer"
                  >
                    <Input
                      type="file"
                      accept="image/*"
                      display="none"
                      onChange={handleImageUpload}
                    />
                  </IconButton>
                </Box>
              </Box>

              <Box>
                <Text fontSize="md" fontWeight="600" color="teal.700" mb={4}>
                  Personal Information
                </Text>

                {isLoading ? (
                  <Text>Loading profile...</Text>
                ) : (
                  <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                    <GridItem>
                      <FormControl isInvalid={!!errors.firstName}>
                        <FormLabel fontSize="sm">First Name *</FormLabel>
                        <Input {...register("firstName")} />
                        <FormErrorMessage>{errors.firstName?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>

                    <GridItem>
                      <FormControl isInvalid={!!errors.lastName}>
                        <FormLabel fontSize="sm">Last Name *</FormLabel>
                        <Input {...register("lastName")} />
                        <FormErrorMessage>{errors.lastName?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>

                    <GridItem>
                      <FormControl isInvalid={!!errors.mobile}>
                        <FormLabel fontSize="sm">Mobile No *</FormLabel>
                        <Input {...register("mobile")} />
                        <FormErrorMessage>{errors.mobile?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>

                    <GridItem>
                      <FormControl isInvalid={!!errors.email}>
                        <FormLabel fontSize="sm">Email *</FormLabel>
                        <Input {...register("email")} type="email" />
                        <FormErrorMessage>{errors.email?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>

                    <GridItem>
                      <FormControl isInvalid={!!errors.dateOfBirth}>
                        <FormLabel fontSize="sm">Date of Birth *</FormLabel>
                        <Input {...register("dateOfBirth")} type="date" />
                        <FormErrorMessage>{errors.dateOfBirth?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>

                    <GridItem>
                      <FormControl isInvalid={!!errors.gender}>
                        <FormLabel fontSize="sm">Gender *</FormLabel>
                        <Select {...register("gender")} placeholder="Select gender">
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                          <option value="OTHER">Other</option>
                        </Select>
                        <FormErrorMessage>{errors.gender?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>

                    <GridItem colSpan={2}>
                      <FormControl isInvalid={!!errors.address}>
                        <FormLabel fontSize="sm">Address</FormLabel>
                        <Textarea {...register("address")} rows={3} />
                        <FormErrorMessage>{errors.address?.message}</FormErrorMessage>
                      </FormControl>
                    </GridItem>
                  </Grid>
                )}
              </Box>

              {/* Letterhead Settings - Minimal Section */}
              <Box>
                <Text fontSize="md" fontWeight="600" color="teal.700" mb={4}>
                  Letterhead Settings
                </Text>
                <Grid templateColumns="repeat(3, 1fr)" gap={4}>
                  <GridItem>
                    <FormControl isInvalid={!!errors.isLetterHead}>
                      <FormLabel fontSize="sm">Use Letterhead</FormLabel>
                      <Select
                        {...register("isLetterHead")}
                        defaultValue={doctorData?.isLetterHead ? "true" : "false"} // important for initial value
                      >
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </Select>
                      <FormErrorMessage>{errors.isLetterHead?.message}</FormErrorMessage>
                    </FormControl>
                  </GridItem>

                  {/* Top Margin */}
                  <GridItem>
                    <FormControl isInvalid={!!errors.letterHeadTopMargin}>
                      <FormLabel fontSize="sm">Top Margin (mm)</FormLabel>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={1}                    // only integers
                        {...register("letterHeadTopMargin", {
                          valueAsNumber: true,
                          min: { value: 0, message: "Minimum 0mm" },
                          max: { value: 100, message: "Maximum 100mm allowed" }
                        })}
                        placeholder="0–100"
                        onKeyDown={(e) => {
                          // Block negative sign & decimal point
                          if (e.key === '-' || e.key === '.' || e.key === 'e' || e.key === 'E') {
                            e.preventDefault();
                          }
                        }}
                      />
                      <FormErrorMessage>{errors.letterHeadTopMargin?.message}</FormErrorMessage>
                    </FormControl>
                  </GridItem>

                  {/* Bottom Margin - same restrictions */}
                  <GridItem>
                    <FormControl isInvalid={!!errors.letterHeadBottomMargin}>
                      <FormLabel fontSize="sm">Bottom Margin (mm)</FormLabel>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        {...register("letterHeadBottomMargin", {
                          valueAsNumber: true,
                          min: { value: 0, message: "Minimum 0mm" },
                          max: { value: 100, message: "Maximum 100mm allowed" }
                        })}
                        placeholder="0–100"
                        onKeyDown={(e) => {
                          if (e.key === '-' || e.key === '.' || e.key === 'e' || e.key === 'E') {
                            e.preventDefault();
                          }
                        }}
                      />
                      <FormErrorMessage>{errors.letterHeadBottomMargin?.message}</FormErrorMessage>
                    </FormControl>
                  </GridItem>
                </Grid>
              </Box>

              <HStack justify="flex-end" spacing={3} pt={4}>
                <Button variant="outline" colorScheme="gray" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button type="submit" colorScheme="teal">
                  Update Profile
                </Button>
              </HStack>
            </VStack>
          </Box>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}