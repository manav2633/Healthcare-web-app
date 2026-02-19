import { useState } from "react"
import type { Group } from "@/lib/types"
import {
  Box, Button, Input, Select, VStack, HStack, IconButton, Modal, ModalOverlay,
  ModalContent, ModalHeader, ModalBody, ModalFooter, FormControl, FormLabel,
  Text, Badge, useDisclosure
} from "@chakra-ui/react"
import { FiPlus, FiEdit2, FiTrash2 } from "react-icons/fi"

interface GroupMasterPanelProps {
  groups: Group[]
  onGroupCreate: (group: Omit<Group, "id">) => void
  onGroupUpdate: (group: Group) => void
  onGroupDelete: (groupId: string) => void
  onGroupReorder?: (groups: Group[]) => void
}

export default function GroupMasterPanel({
  groups,
  onGroupCreate,
  onGroupUpdate,
  onGroupDelete,
}: GroupMasterPanelProps) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [formData, setFormData] = useState({ group_name: "", status: "active" as const, order_by: 0 })

  const sortedGroups = [...groups].sort((a, b) => a.order_by - b.order_by)

  const openDialog = (group?: Group) => {
    if (group) {
      setEditingGroup(group)
      setFormData({
        group_name: group.group_name,
        status: group.status,
        order_by: group.order_by,
      })
    } else {
      setEditingGroup(null)
      setFormData({ group_name: "", status: "active", order_by: groups.length })
    }
    onOpen()
  }

  const closeDialog = () => {
    onClose()
    setEditingGroup(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.group_name.trim()) {
      alert("Group name is required")
      return
    }

    if (editingGroup) {
      onGroupUpdate({
        ...editingGroup,
        ...formData,
      })
    } else {
      onGroupCreate({
        ...formData,
        group_name: formData.group_name.trim(),
      })
    }

    closeDialog()
  }

  return (
    <Box display="flex" flexDirection="column" h="full" bg="white" p={4}>
      <HStack justify="space-between" mb={4}>
        <Text fontSize="sm" fontWeight="bold">Group Master</Text>
        <Button size="sm" leftIcon={<FiPlus />} onClick={() => openDialog()}>
          Add
        </Button>
      </HStack>

      <Box flex="1" overflowY="auto" borderWidth="1px" borderRadius="md" p={3}>
        {sortedGroups.length === 0 ? (
          <Box textAlign="center" py={8}>
            <Text fontSize="xs" color="gray.500">No groups yet</Text>
            <Text fontSize="xs" color="gray.500" mt={1}>Groups are optional</Text>
          </Box>
        ) : (
          <VStack spacing={2} align="stretch">
            {sortedGroups.map((group) => (
              <Box
                key={group.id}
                p={3}
                borderWidth="1px"
                borderRadius="md"
                bg="white"
                _hover={{ borderColor: "blue.300" }}
                transition="all 0.2s"
              >
                <HStack justify="space-between" mb={2}>
                  <Box flex="1" minW="0">
                    <Text fontSize="sm" fontWeight="semibold" isTruncated>{group.group_name}</Text>
                    <Text fontSize="xs" color="gray.500">Order #{group.order_by}</Text>
                  </Box>
                  <Badge colorScheme={group.status === "active" ? "green" : "gray"} fontSize="xs">
                    {group.status}
                  </Badge>
                </HStack>

                <HStack spacing={1}>
                  <IconButton
                    aria-label="Edit"
                    icon={<FiEdit2 />}
                    size="xs"
                    variant="ghost"
                    onClick={() => openDialog(group)}
                  />
                  <IconButton
                    aria-label="Delete"
                    icon={<FiTrash2 />}
                    size="xs"
                    variant="ghost"
                    colorScheme="red"
                    onClick={() => {
                      if (confirm(`Delete group "${group.group_name}"?`)) {
                        onGroupDelete(group.id)
                      }
                    }}
                  />
                </HStack>
              </Box>
            ))}
          </VStack>
        )}
      </Box>

      <Modal isOpen={isOpen} onClose={closeDialog}>
        <ModalOverlay />
        <ModalContent>
          <form onSubmit={handleSubmit}>
            <ModalHeader>{editingGroup ? "Edit Group" : "Create New Group"}</ModalHeader>
            <ModalBody>
              <VStack spacing={4}>
                <FormControl isRequired>
                  <FormLabel fontSize="sm">Group Name</FormLabel>
                  <Input
                    value={formData.group_name}
                    onChange={(e) => setFormData({ ...formData, group_name: e.target.value })}
                    placeholder="e.g., Vital Signs, Examination"
                    autoFocus
                  />
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="sm">Status</FormLabel>
                  <Select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="sm">Display Order</FormLabel>
                  <Input
                    type="number"
                    value={formData.order_by}
                    onChange={(e) => setFormData({ ...formData, order_by: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>Lower numbers appear first</Text>
                </FormControl>
              </VStack>
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" mr={3} onClick={closeDialog}>Cancel</Button>
              <Button type="submit" colorScheme="blue">{editingGroup ? "Update" : "Create"}</Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>
    </Box>
  )
}
