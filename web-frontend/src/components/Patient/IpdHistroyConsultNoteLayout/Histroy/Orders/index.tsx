import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  VStack,
  Text,
  Spinner,
  Card,
  CardBody,
  HStack,
  Badge,
  Divider,
  Button,
  IconButton,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Input,
  FormControl,
  FormLabel,
  useToast,
  Tooltip,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from "@chakra-ui/react";
import { useConsultationStore } from "@/stores/consultation-store";
import { fetcher } from "@/services/fetcher";
import { Plus, MoreVertical, StopCircle, XCircle } from "lucide-react";
import { ROLE, useUserStore } from "@/stores/user-store";

interface Order {
  id: string;
  type: "investigation" | "medication" | "consultation" | "diet_nutrition" | "nursing_care" | "transfer" | "discharge";
  name: string;
  timestamp: string;
  createdBy: string;
  createdByName: string;
  details: any;
  status?: "active" | "discontinued";
  stoppedDate?: string;
  discontinuedDate?: string;
  discontinuedReason?: string;
}

interface OrdersTableProps {
  onOpenAddForm?: () => void;
  refreshTrigger?: number;
  filterStatus?: 'all' | 'active' | 'discontinued';
}

export const OrdersTable: React.FC<OrdersTableProps> = ({
  onOpenAddForm,
  refreshTrigger,
  filterStatus = 'all',
}) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [stopDays, setStopDays] = useState<number>(1);
  const [discontinueReason, setDiscontinueReason] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const user = useUserStore?.use?.user();
  const toast = useToast();

  const stopDisc = useDisclosure();
  const discontinueDisc = useDisclosure();

  const activeTabIndex = useConsultationStore.use.activeTabIndex();
  const tabs = useConsultationStore.use.tabs();
  const activeTab = tabs[activeTabIndex];


  const calculateOrderStatus = (order: Order): "active" | "discontinued" => {
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);


    if (order.discontinuedDate) {
      return "discontinued";
    }

    const startDate = order.details.startDate ? new Date(order.details.startDate) : null;
    const endDate = order.details.endDate ? new Date(order.details.endDate) : null;

    if (startDate) startDate.setHours(0, 0, 0, 0);
    if (endDate) endDate.setHours(0, 0, 0, 0);


    if (order.stoppedDate && order.details.stoppedDays) {
      const stoppedDate = new Date(order.stoppedDate);
      stoppedDate.setHours(0, 0, 0, 0);

      const stoppedDays = parseInt(order.details.stoppedDays);
      const resumeDate = new Date(stoppedDate);
      resumeDate.setDate(resumeDate.getDate() + stoppedDays);


      if (currentDate >= stoppedDate && currentDate < resumeDate) {
        return "discontinued";
      }


      if (currentDate >= resumeDate && endDate && currentDate <= endDate) {
        return "active";
      }


      if (endDate && currentDate > endDate) {
        return "discontinued";
      }
    }


    if (startDate && endDate) {
      if (currentDate >= startDate && currentDate <= endDate) {
        return "active";
      }

      if (currentDate > endDate) {
        return "discontinued";
      }

      if (currentDate < startDate) {
        return "active";
      }
    }

    return "active";
  };

  const fetchOrders = async () => {
    if (!activeTab?.patient?.patientId || !activeTab?.patient?.admissionId) return;

    setIsLoading(true);
    try {
      const response = await fetcher(
        { path: "/user/get-ipd-orders" },
        {
          json: {
            patientId: activeTab.patient.patientId,
            admissionId: activeTab.patient.admissionId,
          },
        }
      );


      if (response?.success && response?.data) {
        const allOrders: Order[] = response.data.map((order: any) => {
          let orderName = "";
          if (order.type === "investigation") {
            orderName = order.investigationName;
          } else if (order.type === "medication") {
            orderName = order.medicineName;
          } else if (order.type === "consultation") {
            orderName = order.consultationType;
          } else if (order.type === "diet_nutrition") {
            orderName = `Diet/Nutrition - ${order.dietType || ""}`.trim();
          } else if (order.type === "nursing_care") {
            orderName = `Nursing Care - ${order.nursingFrequency || ""}`.trim();
          } else if (order.type === "transfer") {
            orderName = `Transfer to ${order.transferTo || ""}`.trim();
          } else if (order.type === "discharge") {
            orderName = `Discharge to ${order.dischargeDisposition || ""}`.trim();
          }

          const orderData = {
            id: order.id || `${order.type}-${order.timestamp}`,
            type: order.type,
            name: orderName,
            timestamp: order.timestamp,
            createdBy: order.createdBy,
            createdByName: order.createdByName,
            details: order,
            stoppedDate: order.stoppedDate,
            discontinuedDate: order.discontinuedDate,
            discontinuedReason: order.discontinuedReason,
          };

          return {
            ...orderData,
            status: calculateOrderStatus(orderData),
          };
        });

        allOrders.sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );

        setOrders(allOrders);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [activeTab?.patient?.patientId, activeTab?.patient?.admissionId]);

  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      fetchOrders();
    }
  }, [refreshTrigger]);

  const handleStopOrder = async () => {
    if (!selectedOrder || !stopDays || stopDays < 1) {
      toast({
        title: "Error",
        description: "Please enter valid number of days (minimum 1)",
        status: "error",
        duration: 3000,
      });
      return;
    }

    try {
      const response = await fetcher(
        { path: "/user/stop-order" },
        {
          json: {
            orderId: selectedOrder.id,
            orderType: selectedOrder.type,
            stoppedDate: new Date().toISOString(),
            stoppedDays: stopDays,
            patientId: activeTab.patient.patientId,
            admissionId: activeTab.patient.admissionId,
          },
        }
      );

      if (response?.success) {
        toast({
          title: "Success",
          description: `Order stopped for ${stopDays} day(s)`,
          status: "success",
          duration: 3000,
        });
        fetchOrders();
        stopDisc.onClose();
        setStopDays(1);
        setSelectedOrder(null);
      }
    } catch (error) {
      console.error("Error stopping order:", error);
      toast({
        title: "Error",
        description: "Failed to stop order",
        status: "error",
        duration: 3000,
      });
    }
  };

  const handleDiscontinueOrder = async () => {
    if (!selectedOrder) return;

    try {
      const response = await fetcher(
        { path: "/user/discontinue-order" },
        {
          json: {
            orderId: selectedOrder.id,
            orderType: selectedOrder.type,
            discontinuedDate: new Date().toISOString(),
            discontinuedReason: discontinueReason,
            patientId: activeTab.patient.patientId,
            admissionId: activeTab.patient.admissionId,
          },
        }
      );

      if (response?.success) {
        toast({
          title: "Success",
          description: "Order discontinued successfully",
          status: "success",
          duration: 3000,
        });
        fetchOrders();
        discontinueDisc.onClose();
        setDiscontinueReason("");
        setSelectedOrder(null);
      }
    } catch (error) {
      console.error("Error discontinuing order:", error);
      toast({
        title: "Error",
        description: "Failed to discontinue order",
        status: "error",
        duration: 3000,
      });
    }
  };


  const getFilteredOrders = () => {
    if (filterStatus === 'all') return orders;
    if (filterStatus === 'active') return orders.filter(o => o.status === 'active');
    if (filterStatus === 'discontinued') return orders.filter(o => o.status === 'discontinued');
    return orders;
  };

  const filteredOrders = getFilteredOrders();
  const investigations = filteredOrders.filter((order) => order.type === "investigation");
  const medications = filteredOrders.filter((order) => order.type === "medication");
  const consultations = filteredOrders.filter((order) => order.type === "consultation");
  const dietOrders = filteredOrders.filter((order) => order.type === "diet_nutrition");
  const nursingOrders = filteredOrders.filter((order) => order.type === "nursing_care");
  const transferOrders = filteredOrders.filter((order) => order.type === "transfer");
  const dischargeOrders = filteredOrders.filter((order) => order.type === "discharge");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge colorScheme="green" fontSize="xs">Active</Badge>;
      case "discontinued":
        return <Badge colorScheme="red" fontSize="xs">Discontinued</Badge>;
      default:
        return <Badge colorScheme="gray" fontSize="xs">Unknown</Badge>;
    }
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" h="200px">
        <Spinner size="lg" color="teal.500" />
      </Box>
    );
  }

  const OrderCard = ({ order, index }: { order: Order; index: number }) => (
    <Box
      key={order.id}
      borderBottomWidth={1}
      borderColor="gray.200"
      py={2}
      px={3}
      _hover={{
        bg:
          order.type === "investigation"
            ? "blue.50"
            : order.type === "medication"
              ? "green.50"
              : order.type === "consultation"
                ? "purple.50"
                : order.type === "diet_nutrition"
                  ? "teal.50"
                  : order.type === "nursing_care"
                    ? "cyan.50"
                    : order.type === "transfer"
                      ? "yellow.50"
                      : "orange.50",
      }}
      bg={index % 2 === 0 ? "white" : "gray.50"}
    >
      <HStack spacing={4} align="start">
        <VStack align="start" spacing={0} flex={1} minW="200px">
          <HStack>
            <Text
              fontWeight="bold"
              fontSize="sm"
              color={
                order.type === "investigation"
                  ? "blue.600"
                  : order.type === "medication"
                    ? "green.600"
                    : order.type === "consultation"
                      ? "purple.600"
                      : order.type === "diet_nutrition"
                        ? "teal.600"
                        : order.type === "nursing_care"
                          ? "cyan.600"
                          : order.type === "transfer"
                            ? "yellow.600"
                            : "orange.600"
              }
            >
              {order.name}
            </Text>
            {getStatusBadge(order.status || "active")}
          </HStack>
          <Text fontSize="xs" color="gray.500">
            {new Date(order.timestamp).toLocaleString()}
          </Text>
          {order.stoppedDate && order.details.stoppedDays && (
            <Text fontSize="xs" color="orange.600">
              Stopped: {new Date(order.stoppedDate).toLocaleDateString()} for {order.details.stoppedDays} day(s)
            </Text>
          )}
          {order.discontinuedDate && (
            <Text fontSize="xs" color="red.600">
              Discontinued: {new Date(order.discontinuedDate).toLocaleDateString()}
            </Text>
          )}
        </VStack>

        <VStack align="start" spacing={0} flex={1}>
          {order.type === "investigation" ? (
            <>
              {order.details.frequency && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Frequency:</Text>
                  <Text fontSize="xs">{order.details.frequency}</Text>
                </HStack>
              )}
              {order.details.duration && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Duration:</Text>
                  <Text fontSize="xs">{order.details.duration} {order.details.durationUnit}</Text>
                </HStack>
              )}
            </>
          ) : order.type === "medication" ? (
            <>
              {order.details.dosage && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Dosage:</Text>
                  <Text fontSize="xs">{order.details.dosage}</Text>
                </HStack>
              )}
              {order.details.whenToTake && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">When:</Text>
                  <Text fontSize="xs">{order.details.whenToTake}</Text>
                </HStack>
              )}
            </>
          ) : order.type === "consultation" ? (
            <>
              {order.details.reason && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Reason:</Text>
                  <Text fontSize="xs" noOfLines={1}>{order.details.reason}</Text>
                </HStack>
              )}
              {order.details.urgency && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Urgency:</Text>
                  <Badge fontSize="xs" colorScheme={order.details.urgency === "Urgent" ? "red" : "blue"}>
                    {order.details.urgency}
                  </Badge>
                </HStack>
              )}
            </>
          ) : order.type === "diet_nutrition" ? (
            <>
              {order.details.dietType && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Diet:</Text>
                  <Text fontSize="xs">{order.details.dietType}</Text>
                </HStack>
              )}
              {order.details.dietModifiers && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Modifiers:</Text>
                  <Text fontSize="xs">{order.details.dietModifiers}</Text>
                </HStack>
              )}
            </>
          ) : order.type === "nursing_care" ? (
            <>
              {order.details.nursingFrequency && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Frequency:</Text>
                  <Text fontSize="xs">{order.details.nursingFrequency}</Text>
                </HStack>
              )}
              {order.details.nursingPriority && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Priority:</Text>
                  <Badge fontSize="xs" colorScheme={order.details.nursingPriority === "High" ? "red" : order.details.nursingPriority === "Medium" ? "yellow" : "green"}>
                    {order.details.nursingPriority}
                  </Badge>
                </HStack>
              )}
            </>
          ) : order.type === "transfer" ? (
            <>
              {order.details.transferFrom && order.details.transferTo && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Route:</Text>
                  <Text fontSize="xs">{order.details.transferFrom} → {order.details.transferTo}</Text>
                </HStack>
              )}
              {order.details.transferMode && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Mode:</Text>
                  <Text fontSize="xs">{order.details.transferMode}</Text>
                </HStack>
              )}
            </>
          ) : order.type === "discharge" ? (
            <>
              {order.details.dischargeDisposition && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Disposition:</Text>
                  <Text fontSize="xs">{order.details.dischargeDisposition}</Text>
                </HStack>
              )}
              {order.details.followUp && (
                <HStack spacing={1}>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Follow-up:</Text>
                  <Text fontSize="xs">{order.details.followUp}</Text>
                </HStack>
              )}
            </>
          ) : (
            <>
              {order.details.startDate && (
                <>
                  <Text fontSize="xs" color="gray.600" fontWeight="medium">Period:</Text>
                  <Text fontSize="xs">
                    {new Date(order.details.startDate).toLocaleDateString()} to{" "}
                    {new Date(order.details.endDate).toLocaleDateString()}
                  </Text>
                </>
              )}
            </>
          )}
        </VStack>

        <VStack align="end" spacing={0} minW="120px">
          <HStack>
            <VStack align="end" spacing={0}>
              <Text fontSize="xs" color="gray.500">
                {order.createdByName || `User ${order.createdBy}`}
              </Text>
              {order.details.role && (
                <Badge fontSize="xs" colorScheme="purple">
                  {order.details.role}
                </Badge>
              )}
            </VStack>

            {user?.roles === ROLE.DOCTOR && order.status === "active" && (
              <Menu>
                <MenuButton
                  as={IconButton}
                  icon={<MoreVertical size={16} />}
                  size="xs"
                  variant="ghost"
                  aria-label="Order actions"
                />
                <MenuList>
                  <MenuItem
                    icon={<StopCircle size={16} />}
                    onClick={() => {
                      setSelectedOrder(order);
                      setStopDays(1);
                      stopDisc.onOpen();
                    }}
                  >
                    Stop Order
                  </MenuItem>
                  <MenuItem
                    icon={<XCircle size={16} />}
                    onClick={() => {
                      setSelectedOrder(order);
                      discontinueDisc.onOpen();
                    }}
                  >
                    Discontinue Order
                  </MenuItem>
                </MenuList>
              </Menu>
            )}
          </HStack>
        </VStack>
      </HStack>
    </Box>
  );

  return (
    <Box h="100%" display="flex" flexDirection="column">
      <Box p={3} borderBottomWidth={1} borderColor="gray.200" bg="white" position="sticky" top={0} zIndex={1}>
        <HStack justify="space-between">
          <VStack align="start" spacing={0}>
            <Text fontSize="sm" color="gray.500">
              {filteredOrders.length} total orders ({investigations.length} investigations, {medications.length} medications, {consultations.length} consultations, {dietOrders.length + nursingOrders.length + transferOrders.length + dischargeOrders.length} care plans)
            </Text>
          </VStack>
          {user?.roles === ROLE.DOCTOR && (
            <Button
              leftIcon={<Plus size={16} />}
              colorScheme="teal"
              size="sm"
              onClick={onOpenAddForm}
            >
              Add Order
            </Button>
          )}
        </HStack>
      </Box>

      <Box ref={containerRef} flex={1} overflowY="auto" p={3}>
        {filteredOrders.length === 0 ? (
          <Card>
            <CardBody>
              <VStack spacing={3} py={8}>
                <Text fontSize="md" color="gray.500">
                  No orders found
                </Text>
              </VStack>
            </CardBody>
          </Card>
        ) : (
          <VStack spacing={3} align="stretch">
            {investigations.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1}>
                  <Badge colorScheme="blue" fontSize="sm" px={3} py={1}>
                    Investigations ({investigations.length})
                  </Badge>
                </HStack>
                <Box>
                  {investigations.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}

            {medications.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1} mt={investigations.length > 0 ? 3 : 0}>
                  <Badge colorScheme="green" fontSize="sm" px={3} py={1}>
                    Medications ({medications.length})
                  </Badge>
                </HStack>
                <Box>
                  {medications.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}

            {consultations.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1} mt={investigations.length > 0 || medications.length > 0 ? 3 : 0}>
                  <Badge colorScheme="purple" fontSize="sm" px={3} py={1}>
                    Consultations ({consultations.length})
                  </Badge>
                </HStack>
                <Box>
                  {consultations.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}

            {dietOrders.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1} mt={investigations.length > 0 || medications.length > 0 || consultations.length > 0 ? 3 : 0}>
                  <Badge colorScheme="teal" fontSize="sm" px={3} py={1}>
                    Diet/Nutrition ({dietOrders.length})
                  </Badge>
                </HStack>
                <Box>
                  {dietOrders.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}

            {nursingOrders.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1} mt={investigations.length > 0 || medications.length > 0 || consultations.length > 0 || dietOrders.length > 0 ? 3 : 0}>
                  <Badge colorScheme="cyan" fontSize="sm" px={3} py={1}>
                    Nursing Care ({nursingOrders.length})
                  </Badge>
                </HStack>
                <Box>
                  {nursingOrders.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}

            {transferOrders.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1} mt={investigations.length > 0 || medications.length > 0 || consultations.length > 0 || dietOrders.length > 0 || nursingOrders.length > 0 ? 3 : 0}>
                  <Badge colorScheme="yellow" fontSize="sm" px={3} py={1}>
                    Transfer ({transferOrders.length})
                  </Badge>
                </HStack>
                <Box>
                  {transferOrders.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}

            {dischargeOrders.length > 0 && (
              <>
                <HStack justify="space-between" px={2} position="sticky" top={-4} bg="white" zIndex={1} py={1} mt={investigations.length > 0 || medications.length > 0 || consultations.length > 0 || dietOrders.length > 0 || nursingOrders.length > 0 || transferOrders.length > 0 ? 3 : 0}>
                  <Badge colorScheme="orange" fontSize="sm" px={3} py={1}>
                    Discharge ({dischargeOrders.length})
                  </Badge>
                </HStack>
                <Box>
                  {dischargeOrders.map((order, index) => (
                    <OrderCard key={order.id} order={order} index={index} />
                  ))}
                </Box>
              </>
            )}
          </VStack>
        )}
      </Box>


      <Modal isOpen={stopDisc.isOpen} onClose={stopDisc.onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Stop Order</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <Text fontSize="sm">
                Stop order for: <strong>{selectedOrder?.name}</strong>
              </Text>
              {selectedOrder?.details?.startDate && selectedOrder?.details?.endDate && (
                <Box p={2} bg="gray.50" borderRadius="md">
                  <Text fontSize="xs" color="gray.600">
                    Order Duration: {new Date(selectedOrder.details.startDate).toLocaleDateString()} - {new Date(selectedOrder.details.endDate).toLocaleDateString()}
                  </Text>
                </Box>
              )}
              <FormControl>
                <FormLabel fontSize="sm">Number of Days to Stop</FormLabel>
                <Input
                  type="number"
                  min="1"
                  value={stopDays}
                  onChange={(e) => setStopDays(parseInt(e.target.value) || 1)}
                  placeholder="Enter number of days"
                />
              </FormControl>

            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={stopDisc.onClose}>
              Cancel
            </Button>
            <Button colorScheme="orange" onClick={handleStopOrder}>
              Stop for {stopDays} Day(s)
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>


      <Modal isOpen={discontinueDisc.isOpen} onClose={discontinueDisc.onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Discontinue Order</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <Text fontSize="sm">
                Discontinue order for: <strong>{selectedOrder?.name}</strong>
              </Text>
              <FormControl>
                <FormLabel fontSize="sm">Reason (Optional)</FormLabel>
                <Input
                  placeholder="Enter reason for discontinuation"
                  value={discontinueReason}
                  onChange={(e) => setDiscontinueReason(e.target.value)}
                />
              </FormControl>
              <Text fontSize="xs" color="red.600">
                This action will permanently discontinue the order.
              </Text>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={discontinueDisc.onClose}>
              Cancel
            </Button>
            <Button colorScheme="red" onClick={handleDiscontinueOrder}>
              Discontinue
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};