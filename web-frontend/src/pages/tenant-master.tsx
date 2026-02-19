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
} from "@chakra-ui/react";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";
import { MdDelete, MdEdit } from "react-icons/md";
import { toast } from "react-toastify";
import { useForm } from "react-hook-form";

const cols = createColumnHelper<any>();

const TenantMaster = () => {
    const addModal = useDisclosure();
    const editModal = useDisclosure();
    const [selectedTenant, setSelectedTenant] = useState<any>(null);

    const tableState = useOmniTable({
        apiPath: "/tenant/report",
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

    const columns = [
        cols.accessor("name", {
            header: "Tenant Name",
            size: 200,
        }),
        cols.accessor("registrationNumber", {
            header: "Registration Number",
            size: 180,
        }),
        cols.display({
            header: "Actions",
            size: 120,
            cell: ({ row }) => (
                <HStack spacing={2}>
                    <Tooltip label="Edit Tenant" placement="top" hasArrow>
                        <IconButton
                            size="sm"
                            colorScheme="blue"
                            variant="outline"
                            icon={<MdEdit size="20px" />}
                            aria-label="Edit tenant"
                            onClick={() => handleEdit(row.original)}
                        />
                    </Tooltip>
                    <Tooltip label="Delete Tenant" placement="top" hasArrow>
                        <IconButton
                            size="sm"
                            colorScheme="red"
                            variant="outline"
                            icon={<MdDelete size="20px" />}
                            aria-label="Delete tenant"
                            onClick={() => handleDelete(row.original.id)}
                        />
                    </Tooltip>
                </HStack>
            ),
        }),
    ];

    const handleEdit = (tenant: any) => {
        setSelectedTenant(tenant);
        setValueEdit("name", tenant.name);
        setValueEdit("registrationNumber", tenant.registrationNumber);
        editModal.onOpen();
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this tenant?")) {
            return;
        }
        try {
            const res = await fetcher({ path: "/tenant/delete" }, { json: { id } });
            if (res.success) {
                tableState.refetchCurrentPage();
                toast.success("Tenant deleted successfully");
            } else {
                toast.error(res.message || "Error deleting tenant");
            }
        } catch (error) {
            console.error("Error deleting tenant:", error);
            toast.error("Error deleting tenant");
        }
    };

    const onAddSubmit = async (data: any) => {
        try {
            const res = await fetcher({ path: "/tenant/save" }, { json: data });
            if (res.success) {
                tableState.refetchCurrentPage();
                toast.success("Tenant added successfully");
                resetAdd();
                addModal.onClose();
            } else {
                toast.error(res.message || "Error adding tenant");
            }
        } catch (error) {
            console.error("Error adding tenant:", error);
            toast.error("Error adding tenant");
        }
    };

    const onEditSubmit = async (data: any) => {
        try {
            const res = await fetcher(
                { path: "/tenant/save" },
                { json: { ...data, id: selectedTenant.id } }
            );
            if (res.success) {
                tableState.refetchCurrentPage();
                toast.success("Tenant updated successfully");
                resetEdit();
                editModal.onClose();
            } else {
                toast.error(res.message || "Error updating tenant");
            }
        } catch (error) {
            console.error("Error updating tenant:", error);
            toast.error("Error updating tenant");
        }
    };

    return (
        <>
            <div className="w-full h-full bg-gray-50 rounded-lg shadow-sm p-4">
                <OmniTable
                    title="Tenant Master"
                    columns={columns}
                    state={tableState}
                    canSearch
                >
                    <Button colorScheme="teal" variant="outline" onClick={addModal.onOpen}>
                        Add Tenant
                    </Button>
                </OmniTable>
            </div>

            {/* Add Tenant Modal */}
            <Modal isOpen={addModal.isOpen} onClose={addModal.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <form onSubmit={handleSubmitAdd(onAddSubmit)}>
                        <ModalHeader>Add Tenant</ModalHeader>
                        <ModalCloseButton />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl isRequired isInvalid={!!errorsAdd.name}>
                                    <FormLabel>Tenant Name</FormLabel>
                                    <Input
                                        {...registerAdd("name", { required: "Name is required" })}
                                        placeholder="Enter tenant name"
                                    />
                                </FormControl>
                                <FormControl isInvalid={!!errorsAdd.registrationNumber}>
                                    <FormLabel>Registration Number</FormLabel>
                                    <Input
                                        {...registerAdd("registrationNumber")}
                                        placeholder="Enter registration number"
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

            {/* Edit Tenant Modal */}
            <Modal isOpen={editModal.isOpen} onClose={editModal.onClose}>
                <ModalOverlay />
                <ModalContent>
                    <form onSubmit={handleSubmitEdit(onEditSubmit)}>
                        <ModalHeader>Edit Tenant</ModalHeader>
                        <ModalCloseButton />
                        <ModalBody>
                            <VStack spacing={4}>
                                <FormControl isRequired isInvalid={!!errorsEdit.name}>
                                    <FormLabel>Tenant Name</FormLabel>
                                    <Input
                                        {...registerEdit("name", { required: "Name is required" })}
                                        placeholder="Enter tenant name"
                                    />
                                </FormControl>
                                <FormControl isInvalid={!!errorsEdit.registrationNumber}>
                                    <FormLabel>Registration Number</FormLabel>
                                    <Input
                                        {...registerEdit("registrationNumber")}
                                        placeholder="Enter registration number"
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

export default TenantMaster;
