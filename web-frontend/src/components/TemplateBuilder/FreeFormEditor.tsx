import { useRef, useState, useEffect } from "react"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Underline from "@tiptap/extension-underline"
import Link from "@tiptap/extension-link"
import Image from "@tiptap/extension-image"
import TextAlign from "@tiptap/extension-text-align"
import {Table} from "@tiptap/extension-table"
import TableRow from "@tiptap/extension-table-row"
import TableCell from "@tiptap/extension-table-cell"
import TableHeader from "@tiptap/extension-table-header"
import { FormElementExtension } from "@/lib/tiptap-extensions"
import { setAvailableGroups } from "@/lib/editor-context"
import type { Template, Group } from "@/lib/types"
import {
  Box, Button, Menu, MenuButton, MenuList, MenuItem, Modal, ModalOverlay,
  ModalContent, ModalHeader, ModalBody, ModalFooter, FormControl, FormLabel,
  Input, Select, Flex, IconButton
} from "@chakra-ui/react"
import {
  FiPlus, FiType, FiCheckSquare, FiChevronDown, FiCalendar, FiFileText,
  FiEdit3, FiAlignLeft, FiAlignCenter, FiAlignRight, FiList, FiRotateCcw,
  FiRotateCw, FiLink, FiImage, FiColumns, FiTrash2
} from "react-icons/fi"
import { MdTableChart, MdTableRows } from "react-icons/md"

interface FreeFormEditorProps {
  template?: Template
  onSave: (template: Template) => Promise<void>
  onCancel: () => void
  selectedElementId?: string | null
  groups?: Group[]
  onElementSelected?: (elementId: string | null) => void
  onTemplateContentChange?: (content: any) => void
  onEditorReady?: (editor: any) => void
}

const ELEMENT_TYPES = [
  { id: "input", label: "Text Input", icon: FiType },
  { id: "checkbox", label: "Checkbox", icon: FiCheckSquare },
  { id: "select", label: "Dropdown", icon: FiChevronDown },
  { id: "textarea", label: "Text Area", icon: FiFileText },
  { id: "datetime", label: "Date/Time", icon: FiCalendar },
  { id: "signature", label: "Signature", icon: FiEdit3 },
  { id: "voice_to_text", label: "Voice to Text", icon: FiFileText },
]

export default function FreeFormEditor({
  template,
  groups = [],
  onElementSelected,
  onTemplateContentChange,
  onEditorReady,
}: FreeFormEditorProps) {
  const [isGroupDialogOpen, setIsGroupDialogOpen] = useState(false)
  const [selectedGroupForNewElement, setSelectedGroupForNewElement] = useState<string>("")
  const [pendingElementType, setPendingElementType] = useState<string | null>(null)
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState("")
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState("")

  useEffect(() => {
    setAvailableGroups(groups)
  }, [groups])

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ HTMLAttributes: { class: "rounded-lg max-w-full" } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      FormElementExtension,
    ],
    content: template?.templateContent || "<p>Start writing your template...</p>",
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none min-h-96 text-sm leading-relaxed p-6",
      },
      handleDOMEvents: {
        dblclick: (view, event) => {
          const target = event.target as HTMLElement
          const formElement = target.closest('[data-form-element]')
          if (formElement) {
            const elementKey = formElement.getAttribute('data-element-key')
            if (elementKey && onElementSelected) {
              onElementSelected(elementKey)
            }
            return true
          }
          return false
        },
      },
    },
    onUpdate: ({ editor: e }) => {
      onTemplateContentChange?.(e.getJSON())
    },
  })

  useEffect(() => {
    return () => {
      editor?.destroy()
    }
  }, [editor])

  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor)
    }
  }, [editor, onEditorReady])

  const insertElement = (elementType: string) => {
    setPendingElementType(elementType)
    if (groups.length > 0) {
      setIsGroupDialogOpen(true)
    } else {
      insertElementWithGroup(elementType, null)
    }
  }

  const insertElementWithGroup = (elementType: string, groupId: string | null) => {
    if (!editor) return

    const elementKey = `${elementType}_${Date.now()}`
    editor
      .chain()
      .focus()
      .insertContent({
        type: "formElement",
        attrs: {
          elementType,
          label: `${elementType.charAt(0).toUpperCase() + elementType.slice(1)}`,
          elementKey,
          defaultValue: "",
          required: false,
          group_id: groupId,
          options: elementType === "select" ? { values: [] } : null,
        },
      })
      .insertContent(" ")
      .run()

    setIsGroupDialogOpen(false)
    setPendingElementType(null)
    setSelectedGroupForNewElement("")
  }

  const insertLink = () => {
    if (!linkUrl) return
    editor?.chain().focus().setLink({ href: linkUrl }).run()
    setIsLinkDialogOpen(false)
    setLinkUrl("")
  }

  const insertImage = () => {
    if (!imageUrl) return
    editor?.chain().focus().setImage({ src: imageUrl }).run()
    setIsImageDialogOpen(false)
    setImageUrl("")
  }

  const insertTable = () => {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
  }

  return (
    <Box display="flex" flexDirection="column" h="full" bg="white">
      <Box borderBottomWidth="1px" bg="white" p={2}>
        <Flex gap={1} flexWrap="wrap" align="center">
          <Flex gap={1} borderRightWidth="1px" pr={2}>
            <IconButton
              aria-label="Undo"
              icon={<FiRotateCcw />}
              size="sm"
              variant="ghost"
              onClick={() => editor?.chain().focus().undo().run()}
              isDisabled={!editor?.can().undo()}
            />
            <IconButton
              aria-label="Redo"
              icon={<FiRotateCw />}
              size="sm"
              variant="ghost"
              onClick={() => editor?.chain().focus().redo().run()}
              isDisabled={!editor?.can().redo()}
            />
          </Flex>

          <Menu>
            <MenuButton as={Button} size="sm" leftIcon={<FiPlus />} variant="outline">
              Element
            </MenuButton>
            <MenuList>
              {ELEMENT_TYPES.map(({ id, label, icon: Icon }) => (
                <MenuItem key={id} icon={<Icon />} onClick={() => insertElement(id)} fontSize="sm">
                  {label}
                </MenuItem>
              ))}
            </MenuList>
          </Menu>

          <Flex gap={1} borderLeftWidth="1px" pl={2}>
            <Button
              size="sm"
              variant={editor?.isActive("bold") ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().toggleBold().run()}
              fontWeight="bold"
            >
              B
            </Button>
            <Button
              size="sm"
              variant={editor?.isActive("italic") ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
              fontStyle="italic"
            >
              I
            </Button>
            <Button
              size="sm"
              variant={editor?.isActive("underline") ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
              textDecoration="underline"
            >
              U
            </Button>
          </Flex>

          <Menu>
            <MenuButton as={Button} size="sm" leftIcon={<FiType />} variant="ghost" borderLeftWidth="1px" ml={2}>
              Style
            </MenuButton>
            <MenuList>
              <MenuItem onClick={() => editor?.chain().focus().setParagraph().run()} fontSize="sm">Normal</MenuItem>
              <MenuItem onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} fontSize="sm">Heading 1</MenuItem>
              <MenuItem onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} fontSize="sm">Heading 2</MenuItem>
              <MenuItem onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} fontSize="sm">Heading 3</MenuItem>
            </MenuList>
          </Menu>

          <Flex gap={1} borderLeftWidth="1px" pl={2}>
            <IconButton
              aria-label="Align Left"
              icon={<FiAlignLeft />}
              size="sm"
              variant={editor?.isActive({ textAlign: "left" }) ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().setTextAlign("left").run()}
            />
            <IconButton
              aria-label="Align Center"
              icon={<FiAlignCenter />}
              size="sm"
              variant={editor?.isActive({ textAlign: "center" }) ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().setTextAlign("center").run()}
            />
            <IconButton
              aria-label="Align Right"
              icon={<FiAlignRight />}
              size="sm"
              variant={editor?.isActive({ textAlign: "right" }) ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().setTextAlign("right").run()}
            />
          </Flex>

          <Flex gap={1} borderLeftWidth="1px" pl={2}>
            <IconButton
              aria-label="Bullet List"
              icon={<FiList />}
              size="sm"
              variant={editor?.isActive("bulletList") ? "solid" : "ghost"}
              onClick={() => editor?.chain().focus().toggleBulletList().run()}
            />
            <IconButton
              aria-label="Table"
              icon={<MdTableChart />}
              size="sm"
              variant="ghost"
              onClick={insertTable}
            />
            <IconButton
              aria-label="Link"
              icon={<FiLink />}
              size="sm"
              variant="ghost"
              onClick={() => setIsLinkDialogOpen(true)}
            />
            <IconButton
              aria-label="Image"
              icon={<FiImage />}
              size="sm"
              variant="ghost"
              onClick={() => setIsImageDialogOpen(true)}
            />
          </Flex>

          {editor?.isActive("table") && (
            <Flex gap={1} borderLeftWidth="1px" pl={2}>
              <Menu>
                <MenuButton as={Button} size="sm" leftIcon={<FiColumns />} variant="ghost">
                  Column
                </MenuButton>
                <MenuList>
                  <MenuItem onClick={() => editor?.chain().focus().addColumnBefore().run()} fontSize="sm">Add Before</MenuItem>
                  <MenuItem onClick={() => editor?.chain().focus().addColumnAfter().run()} fontSize="sm">Add After</MenuItem>
                  <MenuItem onClick={() => editor?.chain().focus().deleteColumn().run()} fontSize="sm" color="red.600">Delete</MenuItem>
                </MenuList>
              </Menu>
              <Menu>
                <MenuButton as={Button} size="sm" leftIcon={<MdTableRows />} variant="ghost">
                  Row
                </MenuButton>
                <MenuList>
                  <MenuItem onClick={() => editor?.chain().focus().addRowBefore().run()} fontSize="sm">Add Before</MenuItem>
                  <MenuItem onClick={() => editor?.chain().focus().addRowAfter().run()} fontSize="sm">Add After</MenuItem>
                  <MenuItem onClick={() => editor?.chain().focus().deleteRow().run()} fontSize="sm" color="red.600">Delete</MenuItem>
                </MenuList>
              </Menu>
              <IconButton
                aria-label="Delete Table"
                icon={<FiTrash2 />}
                size="sm"
                variant="ghost"
                colorScheme="red"
                onClick={() => editor?.chain().focus().deleteTable().run()}
              />
            </Flex>
          )}
        </Flex>
      </Box>

      <Box flex="1" overflowY="auto" borderBottomWidth="1px">
        <EditorContent editor={editor} />
      </Box>

      <Modal isOpen={isGroupDialogOpen} onClose={() => setIsGroupDialogOpen(false)}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Select Group for Element</ModalHeader>
          <ModalBody>
            <FormControl>
              <FormLabel fontSize="sm">Assign to Group</FormLabel>
              <Select value={selectedGroupForNewElement} onChange={(e) => setSelectedGroupForNewElement(e.target.value)}>
                <option value="">No Group</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>{group.group_name}</option>
                ))}
              </Select>
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={() => setIsGroupDialogOpen(false)}>Cancel</Button>
            <Button colorScheme="blue" onClick={() => {
              if (pendingElementType) {
                insertElementWithGroup(pendingElementType, selectedGroupForNewElement || null)
              }
            }}>Add Element</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={isLinkDialogOpen} onClose={() => setIsLinkDialogOpen(false)}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Insert Link</ModalHeader>
          <ModalBody>
            <FormControl>
              <FormLabel fontSize="sm">URL</FormLabel>
              <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://example.com" />
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={() => setIsLinkDialogOpen(false)}>Cancel</Button>
            <Button colorScheme="blue" onClick={insertLink}>Insert Link</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal isOpen={isImageDialogOpen} onClose={() => setIsImageDialogOpen(false)}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Insert Image</ModalHeader>
          <ModalBody>
            <FormControl>
              <FormLabel fontSize="sm">Image URL</FormLabel>
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://example.com/image.jpg" />
            </FormControl>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={() => setIsImageDialogOpen(false)}>Cancel</Button>
            <Button colorScheme="blue" onClick={insertImage}>Insert Image</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  )
}
