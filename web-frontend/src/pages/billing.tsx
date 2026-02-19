import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import {
    Box,
    Button,
    useDisclosure,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
    FormControl,
    FormLabel,
    Input,
    VStack,
    Flex,
    Badge,
    useToast,
    FormErrorMessage,
    HStack,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import {
    DollarSign,
    CheckCircle,
    Clock,
    TrendingUp,
    Plus,
    Trash2,
} from "lucide-react";
import AsyncCreatableSelect from "react-select/async-creatable";
import makeAnimated from "react-select/animated";
import { fetcher } from "@/services/fetcher";
import { useUserStore } from "@/stores/user-store";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const cols = createColumnHelper<any>();

interface BillingStats {
    totalVisits: number;
    paidVisits: number;
    unpaidVisits: number;
    totalEarning: number;
}

interface SelectOption {
    value: number;
    label: string;
    serviceTypeId?: number;
    mrp?: number;
}

const serviceItemSchema = z.object({
    serviceMaster: z
        .object({
            value: z.number(),
            label: z.string(),
            serviceTypeId: z.number().optional(),
            mrp: z.number().optional(),
        })
        .nullable()
        .refine((val) => val !== null, "Service is required"),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    discountAmount: z.number().min(0, "Discount cannot be negative"),
});

const billingFormSchema = z.object({
    items: z.array(serviceItemSchema).min(1, "At least one service is required"),
});

const serviceTypeSchema = z.object({
    name: z.string().min(1, "Service type name is required"),
});

const serviceMasterSchema = z.object({
    name: z.string().min(1, "Service name is required"),
    serviceType: z
        .object({
            value: z.number(),
            label: z.string(),
        })
        .nullable()
        .refine((val) => val !== null, "Service type is required"),
    mrp: z.number().min(0.01, "MRP must be greater than 0"),
});

type BillingFormData = z.infer<typeof billingFormSchema>;
type ServiceTypeFormData = z.infer<typeof serviceTypeSchema>;
type ServiceMasterFormData = z.infer<typeof serviceMasterSchema>;

const BillingPage = () => {
    const user = useUserStore((state) => state.user);
    const toast = useToast();

    const [billingStats, setBillingStats] = useState<BillingStats>({
        totalVisits: 0,
        paidVisits: 0,
        unpaidVisits: 0,
        totalEarning: 0,
    });

    const pendingTableState: any = useOmniTable({
        apiPath: "/billing-master/get-ready-to-create-bill",
        initialParams: {},
    });

    const completedTableState: any = useOmniTable({
        apiPath: "/billing-master/list",
        initialParams: {},
    });

    const [selectedVisit, setSelectedVisit] = useState<any>(null);
    const billingDialog = useDisclosure();
    const serviceTypeDialog = useDisclosure();
    const serviceMasterDialog = useDisclosure();
    const [activeServiceItemIndex, setActiveServiceItemIndex] = useState<number | null>(null);
    const [activeTab, setActiveTab] = useState<"pending" | "completed">("pending");

    const billingForm = useForm<BillingFormData>({
        resolver: zodResolver(billingFormSchema),
        defaultValues: {
            items: [
                {
                    serviceMaster: null,
                    quantity: 1,
                    discountAmount: 0,
                },
            ],
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: billingForm.control,
        name: "items",
    });

    const serviceTypeForm = useForm<ServiceTypeFormData>({
        resolver: zodResolver(serviceTypeSchema),
        defaultValues: { name: "" },
    });

    const serviceMasterForm = useForm<ServiceMasterFormData>({
        resolver: zodResolver(serviceMasterSchema),
        defaultValues: {
            name: "",
            serviceType: null,
            mrp: 0,
        },
    });

    // Calculate stats whenever data changes
    useEffect(() => {
        if (pendingTableState.data && completedTableState.data) {
            const total = pendingTableState.data.length + completedTableState.data.length;
            const paid = completedTableState.data.length;
            const unpaid = pendingTableState.data.length;
            const totalEarning = completedTableState.data.reduce(
                (sum: number, item: any) => sum + (item.totalamount || 0),
                0
            );

            setBillingStats({
                totalVisits: total,
                paidVisits: paid,
                unpaidVisits: unpaid,
                totalEarning,
            });
        }
    }, [pendingTableState.data, completedTableState.data]);

    // Refetch data when tab changes
    useEffect(() => {
        if (activeTab === "pending") {
            pendingTableState.refetch?.();
        } else if (activeTab === "completed") {
            completedTableState.refetch?.();
        }
    }, [activeTab]);

    // Helper function to refetch all data
    const refetchAllData = () => {
        pendingTableState.refetch?.();
        completedTableState.refetch?.();
    };

    const loadServiceTypes = async (inputValue: string): Promise<SelectOption[]> => {
        if (!inputValue || inputValue.trim().length < 2) return [];
        try {
            const tid = user?.roles !== "SUPER_ADMIN" ? user?.tenantId : undefined;
            const res = await fetcher(
                { path: "/services/service-type" },
                { json: { keywords: inputValue, tenantId: tid } }
            );
            return (res?.data || []).map((item: any) => ({
                value: item.id,
                label: item.name,
            }));
        } catch (err) {
            console.error("Failed to load service types", err);
            return [];
        }
    };

    const loadServiceMasters = async (inputValue: string): Promise<SelectOption[]> => {
        if (!inputValue || inputValue.trim().length < 2) return [];
        try {
            const tid = user?.roles !== "SUPER_ADMIN" ? user?.tenantId : undefined;
            const res = await fetcher(
                { path: "/services/service-master" },
                { json: { keywords: inputValue, tenantId: tid } }
            );
            return (res?.data || []).map((item: any) => ({
                value: item.id,
                label: item.name,
                serviceTypeId: item.serviceTypeId,
                mrp: item.mrp || 0,
            }));
        } catch (err) {
            console.error("Failed to load service masters", err);
            return [];
        }
    };

    const handleCreateBill = (visit: any) => {
        setSelectedVisit(visit);
        billingForm.reset({
            items: [
                {
                    serviceMaster: null,
                    quantity: 1,
                    discountAmount: 0,
                },
            ],
        });
        billingDialog.onOpen();
    };

    const handleCreateServiceMaster = (inputValue: string, index: number) => {
        serviceMasterForm.reset({ name: inputValue, serviceType: null, mrp: 0 });
        setActiveServiceItemIndex(index);
        serviceMasterDialog.onOpen();
    };

    const handleCreateServiceType = (inputValue: string) => {
        serviceTypeForm.reset({ name: inputValue });
        serviceTypeDialog.onOpen();
    };

    const saveServiceType = async (data: ServiceTypeFormData) => {
        try {
            const tid = user?.roles !== "SUPER_ADMIN" ? user?.tenantId : undefined;
            const res = await fetcher(
                { path: "/services/create/service-type" },
                { json: { keywords: data.name, tenantId: tid } }
            );

            toast({
                title: "Service type created successfully",
                status: "success",
                duration: 3000,
            });

            serviceTypeDialog.onClose();

            if (res?.data?.id && res?.data?.name) {
                serviceMasterForm.setValue("serviceType", {
                    value: res.data.id,
                    label: res.data.name,
                });
            }
        } catch (err) {
            toast({
                title: "Failed to create service type",
                status: "error",
                duration: 3000,
            });
        }
    };

    const saveServiceMaster = async (data: ServiceMasterFormData) => {
        try {
            const tid = user?.roles !== "SUPER_ADMIN" ? user?.tenantId : undefined;
            const res = await fetcher(
                { path: "/services/create/service-master" },
                {
                    json: {
                        keywords: data.name,
                        serviceTypeId: data.serviceType?.value,
                        mrp: data.mrp,
                        tenantId: tid,
                    },
                }
            );

            toast({
                title: "Service created successfully",
                status: "success",
                duration: 3000,
            });

            serviceMasterDialog.onClose();

            if (res?.data?.id && activeServiceItemIndex !== null) {
                const newOption: SelectOption = {
                    value: res.data.id,
                    label: res.data.name,
                    serviceTypeId: res.data.serviceTypeId,
                    mrp: res.data.mrp || data.mrp,
                };
                billingForm.setValue(
                    `items.${activeServiceItemIndex}.serviceMaster`,
                    newOption
                );
            }

            setActiveServiceItemIndex(null);
        } catch (err) {
            toast({
                title: "Failed to create service",
                status: "error",
                duration: 3000,
            });
        }
    };

    const handleSubmitBilling = async (data: BillingFormData) => {
        if (!selectedVisit) return;

        const payload = {
            tenantId: user?.tenantId,
            branchId: user?.branchId,
            patientId: selectedVisit.patientid,
            ...(selectedVisit.type === "OPD" ? { appointmentId: selectedVisit.id } : {}),
            ...(selectedVisit.type === "IPD" ? { admissionId: selectedVisit.id } : {}),
            status: "PAID",
            items: data.items.map((item) => {
                const mrp = item.serviceMaster?.mrp || 0;
                const totalAmount = Math.max(0, mrp * item.quantity - item.discountAmount);
                return {
                    serviceMasterId: item.serviceMaster?.value,
                    serviceTypeId: item.serviceMaster?.serviceTypeId,
                    quantity: item.quantity,
                    discountAmount: item.discountAmount,
                    totalAmount,
                };
            }),
        };

        try {
            await fetcher({ path: "/billing-master/create-billing" }, { json: payload });

            toast({
                title: "Bill created successfully",
                status: "success",
                duration: 3000,
            });

            billingDialog.onClose();

            // CRITICAL: Refetch both tables after saving bill
            refetchAllData();
        } catch (err: any) {
            console.log("err", err);
            toast({
                title: "Failed to create bill",
                status: "error",
                duration: 3000,
            });
        }
    };

    const pendingColumns = [
        cols.accessor("patientname", { header: "Patient Name", size: 180 }),
        cols.accessor("patientid", { header: "Patient ID", size: 100 }),
        cols.accessor("doctorname", { header: "Doctor", size: 150 }),
        cols.accessor("patientgender", {
            header: "Gender",
            size: 100,
            cell: (props) => (
                <span className="capitalize">{props.getValue()?.toLowerCase()}</span>
            ),
        }),
        cols.accessor("visitdate", {
            header: "Date",
            size: 120,
            cell: (props) => {
                const date = props.getValue()
                    ? new Date(props.getValue()).toLocaleDateString()
                    : "-";
                return <span>{date}</span>;
            },
        }),
        cols.accessor("type", {
            header: "Type",
            size: 100,
            cell: (props) => (
                <Badge colorScheme={props.getValue() === "OPD" ? "blue" : "purple"} fontSize="xs">
                    {props.getValue()}
                </Badge>
            ),
        }),
        cols.display({
            id: "actions",
            header: "Actions",
            size: 100,
            cell: (props) => (
                <Button
                    size="xs"
                    colorScheme="green"
                    onClick={() => handleCreateBill(props.row.original)}
                >
                    Create Bill
                </Button>
            ),
        }),
    ];

    const completedColumns = [
        cols.accessor("patientname", { header: "Patient Name", size: 180 }),
        cols.accessor("patientid", { header: "Patient ID", size: 100 }),
        cols.accessor("doctorname", { header: "Doctor", size: 150 }),
        cols.accessor("patientgender", {
            header: "Gender",
            size: 100,
            cell: (props) => (
                <span className="capitalize">{props.getValue()?.toLowerCase()}</span>
            ),
        }),
        cols.accessor("visitdate", {
            header: "Date",
            size: 120,
            cell: (props) => {
                const date = props.getValue()
                    ? new Date(props.getValue()).toLocaleDateString()
                    : "-";
                return <span>{date}</span>;
            },
        }),
        cols.accessor("type", {
            header: "Type",
            size: 100,
            cell: (props) => (
                <Badge colorScheme={props.getValue() === "OPD" ? "blue" : "purple"} fontSize="xs">
                    {props.getValue()}
                </Badge>
            ),
        }),
        cols.accessor("totalamount", {
            header: "Amount",
            size: 100,
            cell: (props) => `₹${props.getValue()?.toFixed(2) || "0"}`,
        }),
        cols.accessor("status", {
            header: "Status",
            size: 100,
            cell: (props) => (
                <Badge
                    colorScheme={props.getValue() === "DRAFT" ? "orange" : "green"}
                    fontSize="xs"
                >
                    {props.getValue()}
                </Badge>
            ),
        }),
    ];

    const calculateGrandTotal = () => {
        return billingForm.watch("items").reduce((sum, item) => {
            const mrp = item.serviceMaster?.mrp || 0;
            const total = Math.max(0, mrp * item.quantity - item.discountAmount);
            return sum + total;
        }, 0);
    };

    // CONTINUED IN PART 2...3

    // CONTINUED FROM PART 1...

    return (
        <div className="w-100 h-100">
            {/* Compact Stats Section */}
            <Box mb={2} px={2} pt={2}>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {/* Total Visits */}
                    <div className="flex items-center justify-between p-2 bg-white border-l-2 border-blue-500 rounded shadow-sm">
                        <div className="flex-1">
                            <p className="text-xs text-gray-600 mb-0.5">Total Visits</p>
                            <p className="text-lg font-bold text-blue-600">
                                {billingStats.totalVisits}
                            </p>
                        </div>
                        <DollarSign className="w-4 h-4 text-blue-500" />
                    </div>

                    {/* Paid */}
                    <div className="flex items-center justify-between p-2 bg-white border-l-2 border-green-500 rounded shadow-sm">
                        <div className="flex-1">
                            <p className="text-xs text-gray-600 mb-0.5">Paid</p>
                            <p className="text-lg font-bold text-green-600">
                                {billingStats.paidVisits}
                            </p>
                        </div>
                        <CheckCircle className="w-4 h-4 text-green-500" />
                    </div>

                    {/* Unpaid */}
                    <div className="flex items-center justify-between p-2 bg-white border-l-2 border-orange-500 rounded shadow-sm">
                        <div className="flex-1">
                            <p className="text-xs text-gray-600 mb-0.5">Unpaid</p>
                            <p className="text-lg font-bold text-orange-600">
                                {billingStats.unpaidVisits}
                            </p>
                        </div>
                        <Clock className="w-4 h-4 text-orange-500" />
                    </div>

                    {/* Total Earning */}
                    <div className="flex items-center justify-between p-2 bg-white border-l-2 border-purple-500 rounded shadow-sm">
                        <div className="flex-1">
                            <p className="text-xs text-gray-600 mb-0.5">Total Earning</p>
                            <p className="text-lg font-bold text-purple-600">
                                ₹{billingStats.totalEarning.toLocaleString()}
                            </p>
                        </div>
                        <TrendingUp className="w-4 h-4 text-purple-500" />
                    </div>
                </div>
            </Box>

            {/* Tabs Section */}
            <Flex
                borderWidth="1px"
                borderRadius="md"
                overflow="hidden"
                height="32px"
                mb={2}
                mx={2}
            >
                <Box
                    as="button"
                    px={4}
                    fontSize="sm"
                    fontWeight="medium"
                    bg={activeTab === "pending" ? "teal.500" : "gray.100"}
                    color={activeTab === "pending" ? "white" : "gray.700"}
                    _hover={{
                        bg: activeTab === "pending" ? "teal.600" : "gray.200",
                    }}
                    transition="all 0.2s"
                    onClick={() => setActiveTab("pending")}
                    flex={1}
                >
                    Pending Billing
                </Box>
                <Box
                    as="button"
                    px={4}
                    fontSize="sm"
                    fontWeight="medium"
                    bg={activeTab === "completed" ? "teal.500" : "gray.100"}
                    color={activeTab === "completed" ? "white" : "gray.700"}
                    _hover={{
                        bg: activeTab === "completed" ? "teal.600" : "gray.200",
                    }}
                    transition="all 0.2s"
                    onClick={() => setActiveTab("completed")}
                    flex={1}
                >
                    Completed Billing
                </Box>
            </Flex>

            {/* Table Section */}
            <Box mx={2}>
                {activeTab === "pending" ? (
                    <OmniTable
                        title="Ready to Bill"
                        columns={pendingColumns}
                        state={pendingTableState}
                        canSearch
                    />
                ) : (
                    <OmniTable
                        title="Billed Invoices"
                        columns={completedColumns}
                        state={completedTableState}
                        canSearch
                    />
                )}
            </Box>

            {/* Create Bill Modal */}
            <Modal isOpen={billingDialog.isOpen} onClose={billingDialog.onClose} size="5xl">
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader fontSize="md" py={2}>
                        Create Bill for {selectedVisit?.patientname}
                    </ModalHeader>
                    <ModalCloseButton />
                    <ModalBody py={2}>
                        <form onSubmit={billingForm.handleSubmit(handleSubmitBilling)}>
                            <VStack spacing={2} align="stretch">
                                {fields.map((field, index) => {
                                    const watchedItem = billingForm.watch(`items.${index}`);
                                    const mrp = watchedItem?.serviceMaster?.mrp || 0;
                                    const total = Math.max(
                                        0,
                                        mrp * watchedItem.quantity - watchedItem.discountAmount
                                    );

                                    return (
                                        <Flex key={field.id} gap={2} alignItems="flex-start">
                                            <FormControl
                                                flex={3}
                                                isInvalid={
                                                    !!billingForm.formState.errors.items?.[index]
                                                        ?.serviceMaster
                                                }
                                            >
                                                <FormLabel fontSize="xs" mb={1}>
                                                    Service <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <Controller
                                                    name={`items.${index}.serviceMaster`}
                                                    control={billingForm.control}
                                                    render={({ field: { onChange, value } }) => (
                                                        <AsyncCreatableSelect
                                                            cacheOptions
                                                            defaultOptions
                                                            loadOptions={loadServiceMasters}
                                                            value={value}
                                                            onChange={onChange}
                                                            onCreateOption={(input) =>
                                                                handleCreateServiceMaster(input, index)
                                                            }
                                                            components={makeAnimated()}
                                                            placeholder="Search or create..."
                                                            formatCreateLabel={(input) =>
                                                                `+ Create "${input}"`
                                                            }
                                                            isClearable
                                                            styles={{
                                                                control: (base) => ({
                                                                    ...base,
                                                                    fontSize: "0.875rem",
                                                                    minHeight: "32px",
                                                                }),
                                                            }}
                                                        />
                                                    )}
                                                />
                                                <FormErrorMessage fontSize="xs">
                                                    {
                                                        billingForm.formState.errors.items?.[index]
                                                            ?.serviceMaster?.message
                                                    }
                                                </FormErrorMessage>
                                            </FormControl>

                                            <FormControl w="90px">
                                                <FormLabel fontSize="xs" mb={1}>
                                                    MRP (₹)
                                                </FormLabel>
                                                <Input
                                                    size="sm"
                                                    fontSize="sm"
                                                    value={mrp.toFixed(2)}
                                                    isReadOnly
                                                    bg="gray.50"
                                                />
                                            </FormControl>

                                            <FormControl
                                                w="70px"
                                                isInvalid={
                                                    !!billingForm.formState.errors.items?.[index]
                                                        ?.quantity
                                                }
                                            >
                                                <FormLabel fontSize="xs" mb={1}>
                                                    Qty <span className="text-red-500">*</span>
                                                </FormLabel>
                                                <Input
                                                    size="sm"
                                                    fontSize="sm"
                                                    type="number"
                                                    {...billingForm.register(`items.${index}.quantity`, {
                                                        valueAsNumber: true,
                                                    })}
                                                    min={1}
                                                />
                                                <FormErrorMessage fontSize="xs">
                                                    {
                                                        billingForm.formState.errors.items?.[index]
                                                            ?.quantity?.message
                                                    }
                                                </FormErrorMessage>
                                            </FormControl>

                                            <FormControl
                                                w="90px"
                                                isInvalid={
                                                    !!billingForm.formState.errors.items?.[index]
                                                        ?.discountAmount
                                                }
                                            >
                                                <FormLabel fontSize="xs" mb={1}>
                                                    Disc (₹)
                                                </FormLabel>
                                                <Input
                                                    size="sm"
                                                    fontSize="sm"
                                                    type="number"
                                                    {...billingForm.register(
                                                        `items.${index}.discountAmount`,
                                                        { valueAsNumber: true }
                                                    )}
                                                    min={0}
                                                />
                                                <FormErrorMessage fontSize="xs">
                                                    {
                                                        billingForm.formState.errors.items?.[index]
                                                            ?.discountAmount?.message
                                                    }
                                                </FormErrorMessage>
                                            </FormControl>

                                            <FormControl w="100px">
                                                <FormLabel fontSize="xs" mb={1}>
                                                    Total (₹)
                                                </FormLabel>
                                                <Input
                                                    size="sm"
                                                    fontSize="sm"
                                                    value={total.toFixed(2)}
                                                    isReadOnly
                                                    bg="blue.50"
                                                    fontWeight="semibold"
                                                />
                                            </FormControl>

                                            {fields.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => remove(index)}
                                                    className="mt-6 p-1 text-red-600 hover:bg-red-50 rounded"
                                                    title="Remove"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </Flex>
                                    );
                                })}

                                {fields.length < 10 && (
                                    <Button
                                        type="button"
                                        leftIcon={<Plus className="w-3 h-3" />}
                                        onClick={() =>
                                            append({
                                                serviceMaster: null,
                                                quantity: 1,
                                                discountAmount: 0,
                                            })
                                        }
                                        size="sm"
                                        w="fit-content"
                                        colorScheme="teal"
                                        variant="outline"
                                    >
                                        Add Item
                                    </Button>
                                )}
                            </VStack>
                        </form>
                    </ModalBody>
                    <ModalFooter py={2}>
                        <HStack spacing={4} width="100%" justify="space-between">
                            <Badge colorScheme="green" fontSize="md" px={3} py={1}>
                                Grand Total: ₹{calculateGrandTotal().toFixed(2)}
                            </Badge>
                            <HStack spacing={2}>
                                <Button
                                    size="sm"
                                    colorScheme="blue"
                                    onClick={billingForm.handleSubmit(handleSubmitBilling)}
                                >
                                    Save Bill
                                </Button>
                                <Button size="sm" variant="ghost" onClick={billingDialog.onClose}>
                                    Cancel
                                </Button>
                            </HStack>
                        </HStack>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* Create Service Type Modal */}
            <Modal isOpen={serviceTypeDialog.isOpen} onClose={serviceTypeDialog.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader fontSize="md" py={2}>
                        Create Service Type
                    </ModalHeader>
                    <ModalCloseButton />
                    <ModalBody py={2}>
                        <form onSubmit={serviceTypeForm.handleSubmit(saveServiceType)}>
                            <FormControl
                                isInvalid={!!serviceTypeForm.formState.errors.name}
                            >
                                <FormLabel fontSize="xs" mb={1}>
                                    Service Type Name <span className="text-red-500">*</span>
                                </FormLabel>
                                <Input
                                    {...serviceTypeForm.register("name")}
                                    placeholder="e.g., Consultation, Laboratory"
                                    size="sm"
                                    fontSize="sm"
                                    autoFocus
                                />
                                <FormErrorMessage fontSize="xs">
                                    {serviceTypeForm.formState.errors.name?.message}
                                </FormErrorMessage>
                            </FormControl>
                        </form>
                    </ModalBody>
                    <ModalFooter py={2}>
                        <HStack spacing={2}>
                            <Button
                                size="sm"
                                colorScheme="blue"
                                onClick={serviceTypeForm.handleSubmit(saveServiceType)}
                            >
                                Create
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={serviceTypeDialog.onClose}
                            >
                                Cancel
                            </Button>
                        </HStack>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* Create Service Master Modal */}
            <Modal isOpen={serviceMasterDialog.isOpen} onClose={serviceMasterDialog.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader fontSize="md" py={2}>
                        Create Service
                    </ModalHeader>
                    <ModalCloseButton />
                    <ModalBody py={2}>
                        <form onSubmit={serviceMasterForm.handleSubmit(saveServiceMaster)}>
                            <VStack spacing={2}>
                                <FormControl
                                    isInvalid={!!serviceMasterForm.formState.errors.name}
                                >
                                    <FormLabel fontSize="xs" mb={1}>
                                        Service Name <span className="text-red-500">*</span>
                                    </FormLabel>
                                    <Input
                                        {...serviceMasterForm.register("name")}
                                        placeholder="e.g., General Consultation"
                                        size="sm"
                                        fontSize="sm"
                                        autoFocus
                                    />
                                    <FormErrorMessage fontSize="xs">
                                        {serviceMasterForm.formState.errors.name?.message}
                                    </FormErrorMessage>
                                </FormControl>

                                <FormControl
                                    isInvalid={!!serviceMasterForm.formState.errors.serviceType}
                                >
                                    <FormLabel fontSize="xs" mb={1}>
                                        Service Type <span className="text-red-500">*</span>
                                    </FormLabel>
                                    <Controller
                                        name="serviceType"
                                        control={serviceMasterForm.control}
                                        render={({ field: { onChange, value } }) => (
                                            <AsyncCreatableSelect
                                                cacheOptions
                                                defaultOptions
                                                loadOptions={loadServiceTypes}
                                                value={value}
                                                onChange={onChange}
                                                onCreateOption={handleCreateServiceType}
                                                placeholder="Select or create..."
                                                formatCreateLabel={(input) =>
                                                    `+ Create "${input}"`
                                                }
                                                isClearable
                                                styles={{
                                                    control: (base) => ({
                                                        ...base,
                                                        fontSize: "0.875rem",
                                                        minHeight: "32px",
                                                    }),
                                                }}
                                            />
                                        )}
                                    />
                                    <FormErrorMessage fontSize="xs">
                                        {
                                            serviceMasterForm.formState.errors.serviceType
                                                ?.message
                                        }
                                    </FormErrorMessage>
                                </FormControl>

                                <FormControl
                                    isInvalid={!!serviceMasterForm.formState.errors.mrp}
                                >
                                    <FormLabel fontSize="xs" mb={1}>
                                        MRP (₹) <span className="text-red-500">*</span>
                                    </FormLabel>
                                    <Input
                                        type="number"
                                        {...serviceMasterForm.register("mrp", {
                                            valueAsNumber: true,
                                        })}
                                        placeholder="e.g., 500"
                                        size="sm"
                                        fontSize="sm"
                                        min={0}
                                        step={0.01}
                                    />
                                    <FormErrorMessage fontSize="xs">
                                        {serviceMasterForm.formState.errors.mrp?.message}
                                    </FormErrorMessage>
                                </FormControl>
                            </VStack>
                        </form>
                    </ModalBody>
                    <ModalFooter py={2}>
                        <HStack spacing={2}>
                            <Button
                                size="sm"
                                colorScheme="blue"
                                onClick={serviceMasterForm.handleSubmit(saveServiceMaster)}
                            >
                                Create
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={serviceMasterDialog.onClose}
                            >
                                Cancel
                            </Button>
                        </HStack>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </div>
    );
};

export default BillingPage;