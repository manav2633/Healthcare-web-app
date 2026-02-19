import { useState, useEffect, useMemo, memo, useRef } from "react"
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
import type { Template, VersionEntry } from "@/lib/types"
import {
  Box, Button, Input, FormLabel, Textarea, Checkbox, Select, Flex, Text,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalFooter,
  Badge, VStack, useToast
} from "@chakra-ui/react"
import { FiDownload, FiClock, FiMic, FiMicOff } from "react-icons/fi"
import { formatDateTime } from "@/lib/date-utils"

interface NoteEditorProps {
  template: Template
  formData: Record<string, any>
  onDataChange: (key: string, value: any) => void
  onSave: () => void
  versionHistory?: VersionEntry[]
  onVersionRestore?: (version: VersionEntry) => void
}

export default function NoteEditor({ template, formData, onDataChange, versionHistory = [], onVersionRestore }: NoteEditorProps) {
  const toast = useToast()
  const [isVersionDialogOpen, setIsVersionDialogOpen] = useState(false)
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false)
  const [pdfHtml, setPdfHtml] = useState("")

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
    content: template?.templateContent || "<p>Loading...</p>",
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none min-h-96 text-sm leading-relaxed p-6",
      },
    },
    editable: true,
  })

  useEffect(() => {
    if (editor && template?.templateContent) {
      editor.commands.setContent(template.templateContent)
    }
  }, [editor, template])

  useEffect(() => {
    if (!editor) return

    const { state } = editor
    const { tr } = state
    let updated = false

    state.doc.descendants((node, pos) => {
      if (node.type.name === "formElement") {
        const elementKey = node.attrs.elementKey
        const newValue = formData[elementKey] || ""
        const currentValue = node.attrs.defaultValue || ""

        if (newValue !== currentValue) {
          tr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            defaultValue: newValue,
          })
          updated = true
        }
      }
    })

    if (updated) {
      const newTr = editor.state.tr
      state.doc.descendants((node, pos) => {
        if (node.type.name === "formElement") {
          const elementKey = node.attrs.elementKey
          const newValue = formData[elementKey] || ""
          newTr.setNodeMarkup(pos, undefined, {
            ...node.attrs,
            defaultValue: newValue,
          })
        }
      })
      editor.view.dispatch(newTr)
    }
  }, [formData, editor])

  const handleVersionRestore = (version: VersionEntry) => {
    if (onVersionRestore) {
      onVersionRestore(version)
      setIsVersionDialogOpen(false)
      toast({ title: "Version Restored", description: `Restored to version ${version.version}`, status: "success" })
    }
  }

  const generatePdfHtml = (content: any, data: Record<string, any>, title: string): string => {
    const renderNode = (node: any): string => {
      if (!node) return ""

      switch (node.type) {
        case "heading":
          const level = node.attrs?.level || 1
          const hAlign = node.attrs?.textAlign ? `text-align: ${node.attrs.textAlign};` : ""
          return `<h${level} style="${hAlign}">${renderContent(node.content)}</h${level}>`

        case "paragraph":
          const pAlign = node.attrs?.textAlign ? `text-align: ${node.attrs.textAlign};` : ""
          return `<p style="${pAlign}">${renderContent(node.content)}</p>`

        case "bulletList":
          return `<ul>${node.content?.map((item: any) => `<li>${renderContent(item.content)}</li>`).join("") || ""}</ul>`

        case "orderedList":
          return `<ol>${node.content?.map((item: any) => `<li>${renderContent(item.content)}</li>`).join("") || ""}</ol>`

        case "table":
          const rows = node.content?.map((row: any) => {
            const cells = row.content?.map((cell: any) => {
              const isHeader = cell.type === "tableHeader"
              const tag = isHeader ? "th" : "td"
              return `<${tag}>${renderContent(cell.content)}</${tag}>`
            }).join("") || ""
            return `<tr>${cells}</tr>`
          }).join("") || ""
          return `<table>${rows}</table>`

        case "formElement":
          const elementType = node.attrs?.elementType
          const fieldValue = data[node.attrs?.elementKey]
          
          if (elementType === "checkbox") {
            const checked = fieldValue === true ? "<strong>☑</strong>" : "☐"
            return `<span>${checked}</span>`
          }
          
          if (elementType === "select" || elementType === "dropdown") {
            return `<span><strong>${fieldValue || ""}</strong></span>`
          }
          
          if (elementType === "signature") {
            if (fieldValue && typeof fieldValue === 'string') {
              try {
                const paths = JSON.parse(fieldValue)
                if (Array.isArray(paths) && paths.length > 0) {
                  const pathElements = paths.map(p => `<path d="${p}" stroke="#000" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" />`).join('')
                  return `<svg width="150" height="60" style="display: inline-block; vertical-align: middle; margin: 0 4px;">${pathElements}</svg>`
                }
              } catch {}
            }
            return ``
          }
          
          if (elementType === "input" || elementType === "textarea" || elementType === "datetime" || elementType === "voice_to_text" || elementType === "numeric") {
            return `<span><strong>${fieldValue || ""}</strong></span>`
          }
          
          return `<span>${fieldValue || ""}</span>`

        case "image":
          return `<img src="${node.attrs?.src || ""}" style="max-width: 100%;" />`

        case "hardBreak":
          return "<br>"

        default:
          return ""
      }
    }

    const renderContent = (nodes: any[]): string => {
      if (!Array.isArray(nodes)) return ""
      return nodes.map((n) => {
        if (n.type === "text") {
          let text = n.text || ""
          if (n.marks) {
            n.marks.forEach((mark: any) => {
              if (mark.type === "bold") text = `<strong>${text}</strong>`
              if (mark.type === "italic") text = `<em>${text}</em>`
              if (mark.type === "underline") text = `<u>${text}</u>`
              if (mark.type === "link") text = `<a href="${mark.attrs?.href || "#"}">${text}</a>`
            })
          }
          return text
        }
        return renderNode(n)
      }).join("")
    }

    const bodyContent = content.content.map((node: any) => renderNode(node)).join("")

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; font-size: 14px; line-height: 1.6; }
            h1 { font-size: 2em; font-weight: bold; margin: 0.67em 0; }
            h2 { font-size: 1.5em; font-weight: bold; margin: 0.75em 0; }
            h3 { font-size: 1.17em; font-weight: bold; margin: 0.83em 0; }
            p { margin: 1em 0; }
            ul, ol { margin: 1em 0; padding-left: 40px; }
            li { margin: 0.5em 0; }
            table { border-collapse: collapse; width: 100%; margin: 1em 0; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; }
            th { font-weight: bold; background-color: #f0f0f0; }
            img { max-width: 100%; height: auto; }
            strong { font-weight: bold; }
          </style>
        </head>
        <body>${bodyContent}</body>
      </html>
    `
  }

  const handlePdfPreview = () => {
    const html = generatePdfHtml(template.templateContent, formData, template.templateName)
    setPdfHtml(html)
    setIsPdfPreviewOpen(true)
  }

  const handlePdfDownload = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast({ title: "Error", description: "Popup blocked", status: "error" })
      return
    }

    printWindow.document.write(pdfHtml)
    printWindow.document.close()
    
    setTimeout(() => {
      printWindow.print()
    }, 250)

    setIsPdfPreviewOpen(false)
  }

  const groups = useMemo(() => template?.groups || [], [template])
  const elements = useMemo(() => extractFormElements(template?.templateContent), [template])

  return (
    <Flex h="full">
      <Box w="250px" borderRightWidth="1px" bg="white" />

      <Box flex="1" overflowY="auto" p={6}>
        <Box maxW="900px" mx="auto">
          <Flex justify="space-between" align="center" mb={4}>
            <Text fontSize="xl" fontWeight="semibold">{template.templateName}</Text>
            <Flex gap={2}>
              {versionHistory.length > 0 && (
                <Button size="sm" variant="outline" leftIcon={<FiClock />} onClick={() => setIsVersionDialogOpen(true)}>
                  Versions ({versionHistory.length})
                </Button>
              )}
              <Button size="sm" variant="outline" leftIcon={<FiDownload />} onClick={handlePdfPreview}>
                PDF
              </Button>
            </Flex>
          </Flex>
          <Box bg="white" borderWidth="1px" borderRadius="md" shadow="sm">
            <EditorContent editor={editor} />
          </Box>
        </Box>
      </Box>

      <Box w="380px" borderLeftWidth="1px" bg="white" overflowY="auto" p={3}>
        <Text fontSize="xs" fontWeight="semibold" mb={2}>Fields</Text>
        {elements.length === 0 ? (
          <Box p={4} textAlign="center">
            <Text fontSize="xs" color="gray.500">No form fields in this template.</Text>
            <Text fontSize="xs" color="gray.400" mt={2}>Add form elements to the template first.</Text>
          </Box>
        ) : (
          <VStack spacing={3} align="stretch">
            {groups.map((group) => {
              const groupElements = elements.filter((el) => el.group_id === group.id)
              if (groupElements.length === 0) return null

              return (
                <Box key={group.id}>
                  <Text fontSize="10px" fontWeight="semibold" color="gray.600" mb={1} textTransform="uppercase">
                    {group.group_name}
                  </Text>
                  <VStack spacing={0.5} align="stretch">
                    {groupElements.map((element) => (
                      <FieldInput
                        key={element.elementKey}
                        element={element}
                        value={formData[element.elementKey] || ""}
                        onChange={(val) => onDataChange(element.elementKey, val)}
                      />
                    ))}
                  </VStack>
                </Box>
              )
            })}

            {elements.filter((el) => !el.group_id).length > 0 && (
              <Box>
                <Text fontSize="10px" fontWeight="semibold" color="gray.600" mb={1} textTransform="uppercase">
                  Other Fields
                </Text>
                <VStack spacing={0.5} align="stretch">
                  {elements
                    .filter((el) => !el.group_id)
                    .map((element) => (
                      <FieldInput
                        key={element.elementKey}
                        element={element}
                        value={formData[element.elementKey] || ""}
                        onChange={(val) => onDataChange(element.elementKey, val)}
                      />
                    ))}
                </VStack>
              </Box>
            )}
          </VStack>
        )}
      </Box>

      <Modal isOpen={isVersionDialogOpen} onClose={() => setIsVersionDialogOpen(false)} size="2xl">
        <ModalOverlay />
        <ModalContent maxH="80vh" overflowY="auto">
          <ModalHeader>Version History</ModalHeader>
          <ModalBody>
            <VStack spacing={3} align="stretch">
              {versionHistory.length === 0 ? (
                <Text fontSize="sm" color="gray.500">No version history</Text>
              ) : (
                versionHistory.map((version) => (
                  <Box key={version.version} borderWidth="1px" borderRadius="md" p={3} _hover={{ bg: "gray.50" }}>
                    <Flex justify="space-between" align="start">
                      <Box flex="1">
                        <Flex align="center" gap={2} mb={1}>
                          <Badge>v{version.version}</Badge>
                          <Text fontSize="xs" color="gray.500">
                            {formatDateTime(version.timestamp)}
                          </Text>
                        </Flex>
                      </Box>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleVersionRestore(version)}
                      >
                        Restore
                      </Button>
                    </Flex>
                  </Box>
                ))
              )}
            </VStack>
          </ModalBody>
        </ModalContent>
      </Modal>

      <Modal isOpen={isPdfPreviewOpen} onClose={() => setIsPdfPreviewOpen(false)} size="4xl">
        <ModalOverlay />
        <ModalContent maxH="90vh">
          <ModalHeader>PDF Preview</ModalHeader>
          <ModalBody>
            <Box borderWidth="1px" borderRadius="md" bg="white" maxH="70vh" overflowY="auto" dangerouslySetInnerHTML={{ __html: pdfHtml }} />
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={() => setIsPdfPreviewOpen(false)}>Cancel</Button>
            <Button colorScheme="blue" leftIcon={<FiDownload />} onClick={handlePdfDownload}>
              Download PDF
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Flex>
  )
}

const FieldInput = memo(function FieldInput({ element, value, onChange }: any) {
  const { elementType, label, required, placeholder, options } = element
  const [isRecording, setIsRecording] = useState(false)
  const [isSignatureOpen, setIsSignatureOpen] = useState(false)
  const recognitionRef = useRef<any>(null)
  const isDrawingRef = useRef(false)

  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = true
      recognitionRef.current.interimResults = true
      recognitionRef.current.lang = 'en-US'

      recognitionRef.current.onresult = (event: any) => {
        let transcript = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript
        }
        onChange(value + ' ' + transcript)
      }

      recognitionRef.current.onerror = () => {
        setIsRecording(false)
      }

      recognitionRef.current.onend = () => {
        setIsRecording(false)
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  const toggleRecording = () => {
    if (!recognitionRef.current) return

    if (isRecording) {
      recognitionRef.current.stop()
      setIsRecording(false)
    } else {
      recognitionRef.current.start()
      setIsRecording(true)
    }
  }

  if (elementType === "input" || elementType === "datetime" || elementType === "numeric") {
    return (
      <Flex align="center" gap={1}>
        <FormLabel fontSize="10px" w="80px" flexShrink={0} mb={0}>
          {label}{required && <Text as="span" color="red.500">*</Text>}
        </FormLabel>
        <Input
          type={elementType === "datetime" ? "datetime-local" : elementType === "numeric" ? "number" : "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          size="xs"
          fontSize="10px"
          flex="1"
        />
      </Flex>
    )
  }

  if (elementType === "textarea") {
    return (
      <Flex align="start" gap={1}>
        <FormLabel fontSize="10px" w="80px" flexShrink={0} pt={1} mb={0}>
          {label}{required && <Text as="span" color="red.500">*</Text>}
        </FormLabel>
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          size="xs"
          fontSize="10px"
          minH="60px"
          flex="1"
        />
      </Flex>
    )
  }

  if (elementType === "voice_to_text") {
    return (
      <Flex align="start" gap={1}>
        <FormLabel fontSize="10px" w="80px" flexShrink={0} pt={1} mb={0}>
          {label}{required && <Text as="span" color="red.500">*</Text>}
        </FormLabel>
        <Flex flex="1" gap={1}>
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            size="xs"
            fontSize="10px"
            minH="60px"
            flex="1"
          />
          <Button
            size="xs"
            colorScheme={isRecording ? "red" : "gray"}
            onClick={toggleRecording}
            h="24px"
            w="24px"
            minW="24px"
            p={0}
          >
            {isRecording ? <FiMicOff size={12} /> : <FiMic size={12} />}
          </Button>
        </Flex>
      </Flex>
    )
  }

  if (elementType === "checkbox") {
    return (
      <Flex align="center" gap={1}>
        <Checkbox isChecked={value === true} onChange={(e) => onChange(e.target.checked)} size="sm" />
        <FormLabel fontSize="10px" cursor="pointer" mb={0}>
          {label}{required && <Text as="span" color="red.500">*</Text>}
        </FormLabel>
      </Flex>
    )
  }

  if (elementType === "signature") {
    const [currentPath, setCurrentPath] = useState<string>("")
    const [allPaths, setAllPaths] = useState<string[]>([])
    const [historyStep, setHistoryStep] = useState(-1)
    const svgRef = useRef<SVGSVGElement>(null)
    const pathRef = useRef<string>("")

    useEffect(() => {
      if (value && typeof value === 'string') {
        try {
          const paths = JSON.parse(value)
          if (Array.isArray(paths)) {
            setAllPaths(paths)
            setHistoryStep(paths.length - 1)
          }
        } catch {}
      }
    }, [value])

    const startDrawing = (e: React.MouseEvent<SVGSVGElement>) => {
      if (!svgRef.current) return
      isDrawingRef.current = true
      const rect = svgRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      pathRef.current = `M ${x} ${y}`
      setCurrentPath(pathRef.current)
    }

    const draw = (e: React.MouseEvent<SVGSVGElement>) => {
      if (!isDrawingRef.current || !svgRef.current) return
      const rect = svgRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      pathRef.current += ` L ${x} ${y}`
      setCurrentPath(pathRef.current)
    }

    const stopDrawing = () => {
      if (isDrawingRef.current && pathRef.current) {
        const newPaths = allPaths.slice(0, historyStep + 1)
        newPaths.push(pathRef.current)
        setAllPaths(newPaths)
        setHistoryStep(newPaths.length - 1)
        pathRef.current = ""
        setCurrentPath("")
      }
      isDrawingRef.current = false
    }

    const undo = () => {
      if (historyStep > 0) {
        setHistoryStep(historyStep - 1)
      }
    }

    const redo = () => {
      if (historyStep < allPaths.length - 1) {
        setHistoryStep(historyStep + 1)
      }
    }

    const clearSignature = () => {
      setAllPaths([])
      setHistoryStep(-1)
      setCurrentPath("")
      pathRef.current = ""
    }

    const saveSignature = () => {
      const pathsToSave = allPaths.slice(0, historyStep + 1)
      onChange(JSON.stringify(pathsToSave))
      setIsSignatureOpen(false)
    }

    const displayPaths = allPaths.slice(0, historyStep + 1)

    return (
      <>
        <Flex align="center" gap={1}>
          <FormLabel fontSize="10px" w="80px" flexShrink={0} mb={0}>
            {label}{required && <Text as="span" color="red.500">*</Text>}
          </FormLabel>
          <Button
            size="xs"
            variant="outline"
            onClick={() => setIsSignatureOpen(true)}
            fontSize="10px"
            h="24px"
            flex="1"
          >
            {value ? "Edit Signature" : "Add Signature"}
          </Button>
        </Flex>
        {value && (
          <Box ml="84px" mt={1}>
            <svg width="150" height="60" style={{ border: '1px solid #E2E8F0', borderRadius: '4px', background: 'white' }}>
              {(() => {
                try {
                  const paths = JSON.parse(value)
                  return Array.isArray(paths) && paths.map((path: string, i: number) => (
                    <path key={i} d={path} stroke="#000" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  ))
                } catch {
                  return null
                }
              })()}
            </svg>
          </Box>
        )}
        <Modal isOpen={isSignatureOpen} onClose={() => setIsSignatureOpen(false)} size="lg">
          <ModalOverlay />
          <ModalContent>
            <ModalHeader>Draw Your Signature</ModalHeader>
            <ModalBody>
              <VStack spacing={3} align="stretch">
                <Flex gap={2}>
                  <Button size="sm" variant="outline" onClick={undo} isDisabled={historyStep <= 0} fontSize="xs">
                    Undo
                  </Button>
                  <Button size="sm" variant="outline" onClick={redo} isDisabled={historyStep >= allPaths.length - 1} fontSize="xs">
                    Redo
                  </Button>
                  <Button size="sm" variant="outline" onClick={clearSignature} fontSize="xs">
                    Clear
                  </Button>
                </Flex>
                <Box
                  as="svg"
                  ref={svgRef}
                  width="500"
                  height="250"
                  border="2px solid"
                  borderColor="gray.300"
                  borderRadius="md"
                  cursor="crosshair"
                  bg="white"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  style={{ touchAction: 'none' }}
                >
                  {displayPaths.map((path, i) => (
                    <path key={i} d={path} stroke="#000" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                  {currentPath && (
                    <path d={currentPath} stroke="#000" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                </Box>
              </VStack>
            </ModalBody>
            <ModalFooter>
              <Button variant="ghost" mr={3} onClick={() => setIsSignatureOpen(false)}>Cancel</Button>
              <Button colorScheme="blue" onClick={saveSignature}>Save Signature</Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </>
    )
  }

  if (elementType === "select") {
    return (
      <Flex align="center" gap={1}>
        <FormLabel fontSize="10px" w="96px" flexShrink={0} mb={0}>
          {label}{required && <Text as="span" color="red.500">*</Text>}
        </FormLabel>
        <Select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || "Select..."}
          size="xs"
          fontSize="10px"
          flex="1"
        >
          {options?.values?.map((opt: string) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </Select>
      </Flex>
    )
  }

  return null
})

function extractFormElements(content: any): any[] {
  if (!content || !content.content) return []

  const elements: any[] = []

  const traverse = (nodes: any[]) => {
    if (!Array.isArray(nodes)) return
    nodes.forEach((node) => {
      if (node.type === "formElement" && node.attrs) {
        elements.push(node.attrs)
      }
      if (Array.isArray(node.content)) {
        traverse(node.content)
      }
    })
  }

  traverse(content.content)
  console.log('Extracted form elements:', elements) // Debug log
  return elements
}
