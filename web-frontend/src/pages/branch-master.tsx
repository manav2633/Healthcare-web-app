import OmniTable from "@/components/OmniTable";
import useOmniTable from "@/components/OmniTable/useOmniTable";
import { fetcher } from "@/services/fetcher";
import {
    Button,
    HStack,
    IconButton,
    Modal,
    ModalBody,
    ModalCloseButton,
    ModalContent,
    ModalFooter,
    ModalHeader,
    ModalOverlay,
    Tooltip,
    useDisclosure,
    FormControl,
    FormLabel,
    Input,
    VStack,
    Select,
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useState, useEffect } from "react";
import { MdDelete, MdEdit } from "react-icons/md";
import { toast } from "react-toastify";
import { useForm } from "react-hook-form";

const cols = createColumnHelper<any>();

const BranchMaster = () => {
    const addModal = useDisclosure();
    const editModal = useDisclosure();
    const [selectedBranch, setSelectedBranch] = useState<any>(null);
    const [tenants, setTenants] = useState<any[]>([]);

    const tableState = useOmniTable({
        apiPath: "/branch/report",
    });

    const {
        register: registerAdd,
        handleSubmit: handleSubmitAdd,
        reset: resetAdd,
        formState: { errors: errorsAdd },
    } = useForm();

    const {
        register: registerEdit,
        handleSubmit: handleSubmitEdit,
        reset: resetEdit,
        setValue: setValueEdit,
        formState: { errors: errorsEdit },
    } = useForm();

    useEffect(() => {
        fetchTenants();
    }, []);

    const fetchTenants = async () => {
        try {
            const res = await fetcher(
                { path: "/user/tenants" },
                { json: { keywords: "" } }
            );
            if (res.success && res.data) {
                setTenants(res.data);
            }
        } catch (error) {
            console.error("Error fetching tenants:", error);
        }
    };

    const columns = [
        cols.accessor("name", {
            header: "Branch Name",
            size: 180,
        }),
        cols.accessor("code", {
            header: "Branch Code",
            size: 120,
        }),
        cols.accessor("tenantName", {
            header: "Tenant",
            size: 180,
        }),
        cols.display({
            header: "Actions",
            size: 120,
            cell: ({ row }) => (
                <HStack spacing={2}>
                    <Tooltip label="Edit Branch" placement="top" hasArrow>
                        <IconButton
                            size="sm"
                            colorScheme="blue"
                            variant="outline"
                            icon={<MdEdit size="20px" />}
                            aria-label="Edit branch"
                            onClick={() => handleEdit(row.original)}
                        />
                    </Tooltip>
                    <Tooltip label="Delete Branch" placement="top" hasArrow>
                        <IconButton
                            size="sm"
                            colorScheme="red"
                            variant="outline"
                            icon={<MdDelete size="20px" />}
                            aria-label="Delete branch"
                            onClick={() => handleDelete(row.original.id)}
                        />
                    </Tooltip>
                </HStack>
            ),
        }),
    ];

    const handleEdit = (branch: any) => {
        setSelectedBranch(branch);
        setValueEdit("name", branch.name);
        setValueEdit("code", branch.code);
        setValueEdit("tenantId", branch.tenantId);
        editModal.onOpen();
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this branch?")) {
            return;
        }
        try {
            const res = await fetcher({ path: "/branch/delete" }, { json: { id } });
            if (res.success) {
                tableState.refetchCurrentPage();
                toast.success("Branch deleted successfully");
            } else {
                toast.error(res.message || "Error deleting branch");
            }
        } catch (error) {
            console.error("Error deleting branch:", error);
            toast.error("Error deleting branch");
        }
    };

    const onAddSubmit = async (data: any) => {
        try {
            const res = await fetcher(
                { path: "/branch/save" },
                { json: { ...data, tenantId: parseInt(data.tenantId) } }
            );
            if (res.success) {
                tableState.refetchCurrentPage();
                toast.success("Branch added successfully");
                resetAdd();
                addModal.onClose();
            } else {
                toast.error(res.message || "Error adding branch");
            }
        } catch (error) {
            console.error("Error adding branch:", error);
            toast.error("Error adding branch");
        }
    };

    const onEditSubmit = async (data: any) => {
        try {
            const res = await fetcher(
                { path: "/branch/save" },
                {
                    json: {
                        ...data,
                        id: selectedBranch.id,
                        tenantId: parseInt(data.tenantId),
                    },
                }
            );
            if (res.success) {
                tableState.refetchCurrentPage();
                toast.success("Branch updated successfully");
                resetEdit();
                editModal.onClose();
            } else {
                toast.error(res.message || "Error updating branch");
            }
        } catch (error) {
            console.error("Error updating branch:", error);
            toast.error("Error updating branch");
        }
    };

    return (
        <>
            <div className="w-full h-full bg-gray-50 rounded-lg shadow-sm p-4">
                <OmniTable
                    title="Branch Master"
                    columns={columns}
                    state={tableState}
                    canSearch
                >
                    <Button colorScheme="teal" variant="outline" onClick={addModal.onOpen}>
                        Add Branch
                    </Button>
                </OmniTable>
            </div>

            {/* Add Branch Modal */}
            <Modal isOpen={addModal.isOpen} onClose={addModal.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <form onSubmit={handleSubmitAdd(onAddSubmit)}>
                        <ModalHeader>Add Branch</ModalHeader>
                        <ModalCloseButton />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl isRequired isInvalid={!!errorsAdd.tenantId}>
                                    <FormLabel>Tenant</FormLabel>
                                    <Select
                                        {...registerAdd("tenantId", {
                                            required: "Tenant is required",
                                        })}
                                        placeholder="Select tenant"
                                    >
                                        {tenants.map((tenant) => (
                                            <option key={tenant.id} value={tenant.id}>
                                                {tenant.name}
                                            </option>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl isRequired isInvalid={!!errorsAdd.name}>
                                    <FormLabel>Branch Name</FormLabel>
                                    <Input
                                        {...registerAdd("name", { required: "Name is required" })}
                                        placeholder="Enter branch name"
                                    />
                                </FormControl>
                                <FormControl isInvalid={!!errorsAdd.code}>
                                    <FormLabel>Branch Code</FormLabel>
                                    <Input
                                        {...registerAdd("code")}
                                        placeholder="Enter branch code"
                                    />
                                </FormControl>
                            </VStack>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={addModal.onClose}>
                                Cancel
                            </Button>
                            <Button colorScheme="teal" type="submit">
                                Save
                            </Button>
                        </ModalFooter>
                    </form>
                </ModalContent>
            </Modal>

            {/* Edit Branch Modal */}
            <Modal isOpen={editModal.isOpen} onClose={editModal.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <form onSubmit={handleSubmitEdit(onEditSubmit)}>
                        <ModalHeader>Edit Branch</ModalHeader>
                        <ModalCloseButton />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl isRequired isInvalid={!!errorsEdit.tenantId}>
                                    <FormLabel>Tenant</FormLabel>
                                    <Select
                                        {...registerEdit("tenantId", {
                                            required: "Tenant is required",
                                        })}
                                        placeholder="Select tenant"
                                    >
                                        {tenants.map((tenant) => (
                                            <option key={tenant.id} value={tenant.id}>
                                                {tenant.name}
                                            </option>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl isRequired isInvalid={!!errorsEdit.name}>
                                    <FormLabel>Branch Name</FormLabel>
                                    <Input
                                        {...registerEdit("name", { required: "Name is required" })}
                                        placeholder="Enter branch name"
                                    />
                                </FormControl>
                                <FormControl isInvalid={!!errorsEdit.code}>
                                    <FormLabel>Branch Code</FormLabel>
                                    <Input
                                        {...registerEdit("code")}
                                        placeholder="Enter branch code"
                                    />
                                </FormControl>
                            </VStack>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="ghost" mr={3} onClick={editModal.onClose}>
                                Cancel
                            </Button>
                            <Button colorScheme="teal" type="submit">
                                Update
                            </Button>
                        </ModalFooter>
                    </form>
                </ModalContent>
            </Modal>
        </>
    );
};

export default BranchMaster;
