import React, { useState } from "react";
import {
  Box,
  VStack,
  HStack,
  Card,
  CardBody,
  Heading,
  Input,
  InputGroup,
  InputLeftElement,
  Button,
  Badge,
  Text,
  Checkbox,
  Divider,
  FormControl,
  FormLabel,
  Textarea,
  FormErrorMessage,
} from "@chakra-ui/react";
import { Users, Search, CheckSquare, Square, Send } from "lucide-react";

export default function PromotionForm() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatients, setSelectedPatients] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    template: "",
    message: "",
    image: null,
  });
  const [errors, setErrors] = useState({});


  const patients = [
    { id: 1, name: "John Doe", phone: "+1234567890" },
    { id: 2, name: "Jane Smith", phone: "+1987654321" },
    { id: 3, name: "Bob Johnson", phone: "+1122334455" },
    { id: 4, name: "Alice Brown", phone: "+1555666777" },
    { id: 5, name: "Charlie Wilson", phone: "+1999888777" },
  ];

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone.includes(searchQuery)
  );

  const handlePatientToggle = (id) => {
    setSelectedPatients((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedPatients(filteredPatients.map((p) => p.id));
  };

  const handleDeselectAll = () => {
    setSelectedPatients([]);
  };

  const onSubmit = async () => {
    const newErrors = {};
    if (!formData.message.trim()) {
      newErrors.message = { message: "Message is required" };
    }
    if (selectedPatients.length === 0) {
      newErrors.patients = { message: "Please select at least one patient" };
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsSubmitting(false);
    alert(`Promotion sent to ${selectedPatients.length} patient(s)!`);
  };

  return (
    <Box className="w-full min-h-screen p-4 md:p-6 lg:p-8">
      <VStack spacing={8} align="stretch" className="max-w-7xl mx-auto">
        <Box className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Box className="lg:col-span-1">
            <Card className="shadow-xl border-0 overflow-hidden h-full">
              <Box
                className="p-4"
                style={{
                  background: "linear-gradient(135deg, #1b6b52, #165843)",
                }}
              >
                <HStack spacing={2}>
                  <Users className="text-white" size={20} />
                  <Heading size="md" className="text-white">
                    Select Patients
                  </Heading>
                </HStack>
              </Box>
              <CardBody className="p-0 flex flex-col h-full">
                <Box className="p-4 border-b">
                  <InputGroup>
                    <InputLeftElement pointerEvents="none">
                      <Search className="text-gray-400" size={18} />
                    </InputLeftElement>
                    <Input
                      placeholder="Search patients..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </InputGroup>
                </Box>

                <Box className="p-4 bg-gray-50 border-b">
                  <HStack justify="space-between">
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<CheckSquare size={16} />}
                      onClick={handleSelectAll}
                      className="hover:bg-green-100"
                      style={{ color: "#1b6b52" }}
                    >
                      Select All
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      colorScheme="red"
                      leftIcon={<Square size={16} />}
                      onClick={handleDeselectAll}
                      className="hover:bg-red-100"
                    >
                      Clear
                    </Button>
                    <Badge
                      fontSize="sm"
                      px={3}
                      py={1}
                      borderRadius="full"
                      style={{
                        background: "linear-gradient(135deg, #1b6b52, #165843)",
                        color: "white",
                      }}
                    >
                      {selectedPatients.length} selected
                    </Badge>
                  </HStack>
                </Box>

                <Box
                  className="flex-1 overflow-y-auto"
                  style={{ maxHeight: "400px" }}
                >
                  {filteredPatients.length === 0 ? (
                    <Box className="p-8 text-center">
                      <Text color="gray.500">No patients found</Text>
                    </Box>
                  ) : (
                    <VStack spacing={0} align="stretch">
                      {filteredPatients.map((patient, index) => (
                        <Box key={patient.id}>
                          <Box
                            className="p-4 cursor-pointer transition-colors"
                            onClick={() => handlePatientToggle(patient.id)}
                            style={{
                              backgroundColor: selectedPatients.includes(
                                patient.id
                              )
                                ? "#e8f5f1"
                                : "transparent",
                            }}
                            onMouseEnter={(e) => {
                              if (!selectedPatients.includes(patient.id)) {
                                e.currentTarget.style.backgroundColor =
                                  "#f7faf9";
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!selectedPatients.includes(patient.id)) {
                                e.currentTarget.style.backgroundColor =
                                  "transparent";
                              }
                            }}
                          >
                            <HStack spacing={3}>
                              <Checkbox
                                isChecked={selectedPatients.includes(
                                  patient.id
                                )}
                                onChange={() => handlePatientToggle(patient.id)}
                                sx={{
                                  "[data-checked]": {
                                    background:
                                      "linear-gradient(135deg, #1b6b52, #165843)",
                                    borderColor: "#1b6b52",
                                  },
                                }}
                              />
                              <Box flex={1}>
                                <Text
                                  fontWeight="600"
                                  className="text-gray-800"
                                >
                                  {patient.name}
                                </Text>
                                <Text fontSize="sm" className="text-gray-500">
                                  {patient.phone || "No phone number"}
                                </Text>
                              </Box>
                            </HStack>
                          </Box>
                          {index < filteredPatients.length - 1 && <Divider />}
                        </Box>
                      ))}
                    </VStack>
                  )}
                </Box>

                {errors.patients && (
                  <Box className="p-4 bg-red-50 border-t border-red-200">
                    <Text color="red.600" fontSize="sm" fontWeight="500">
                      {errors.patients.message}
                    </Text>
                  </Box>
                )}
              </CardBody>
            </Card>
          </Box>

          <Box className="lg:col-span-2">
            <Card className="shadow-xl border-0 h-full">
              <Box
                className="p-4"
                style={{
                  background: "linear-gradient(135deg, #1b6b52, #165843)",
                }}
              >
                <Heading size="md" className="text-white">
                  Promotion Details
                </Heading>
              </Box>
              <CardBody>
                <VStack spacing={6} align="stretch">
                  <FormControl>
                    <FormLabel className="font-semibold text-gray-700">
                      Template Name
                      <Text
                        as="span"
                        className="text-gray-400 font-normal ml-2"
                      >
                        (optional)
                      </Text>
                    </FormLabel>
                    <Input
                      value={formData.template}
                      onChange={(e) =>
                        setFormData({ ...formData, template: e.target.value })
                      }
                      placeholder="e.g., Clinic Timings Update"
                      size="lg"
                      className="border-gray-300"
                      focusBorderColor="#1b6b52"
                    />
                  </FormControl>

                  <FormControl isInvalid={!!errors.message} isRequired>
                    <FormLabel className="font-semibold text-gray-700">
                      Message
                    </FormLabel>
                    <Textarea
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="Write your promotional message here..."
                      rows={8}
                      size="lg"
                      className="border-gray-300"
                      focusBorderColor="#1b6b52"
                    />
                    <FormErrorMessage>
                      {errors.message?.message}
                    </FormErrorMessage>
                    <Text fontSize="sm" color="gray.500" mt={2}>
                      Your message will be sent to all selected patients
                    </Text>
                  </FormControl>

                  <FormControl>
                    <FormLabel className="font-semibold text-gray-700">
                      Attach Image
                      <Text
                        as="span"
                        className="text-gray-400 font-normal ml-2"
                      >
                        (optional)
                      </Text>
                    </FormLabel>
                    <Box className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-gray-400 transition-colors">
                      <Input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          setFormData({ ...formData, image: e.target.files[0] })
                        }
                        size="lg"
                      />
                      <Text fontSize="sm" color="gray.500" mt={2}>
                        Maximum file size: 2MB • Supported formats: JPG, PNG,
                        WEBP
                      </Text>
                    </Box>
                  </FormControl>

                  <Button
                    onClick={onSubmit}
                    size="lg"
                    isLoading={isSubmitting}
                    leftIcon={<Send size={20} />}
                    className="w-full mt-4 h-14 text-lg font-semibold shadow-lg hover:shadow-xl transition-shadow"
                    loadingText="Sending..."
                    colorScheme="teal"
                    _hover={{ opacity: 0.9 }}
                  >
                    Send Promotion to {selectedPatients.length} Patient
                    {selectedPatients.length !== 1 ? "s" : ""}
                  </Button>
                </VStack>
              </CardBody>
            </Card>
          </Box>
        </Box>
      </VStack>
    </Box>
  );
}
