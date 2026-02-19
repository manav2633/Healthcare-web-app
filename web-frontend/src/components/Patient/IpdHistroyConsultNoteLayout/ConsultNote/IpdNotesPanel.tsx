import { useState, useEffect, useMemo } from "react"
import { Box, useToast } from "@chakra-ui/react"
import { templateApi } from "@/services/template-api"
import { saveNote } from "@/lib/note-storage"
import type { Template, FormElement } from "@/lib/types"
import { useEditor } from "@tiptap/react"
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
import { AutoFillService } from "@/lib/auto-fill-service"
import NoteFormPanel from "./NoteFormPanel"

interface IpdNotesPanelProps {
  patientId: number
  admissionId: number
  onNoteDataChange: (editor: any, selectedTemplateId: string, formData: Record<string, any>, onGeneratePdf: () => void, onSave: () => void) => void
}

const extractFormElements = (content: any): FormElement[] => {
  const elements: FormElement[] = []
  const traverse = (node: any) => {
    if (node.type === "formElement" && node.attrs) {
      // Map TipTap attrs to FormElement interface
      elements.push({
        id: node.attrs.elementKey || `field_${Date.now()}`,
        type: node.attrs.elementType || "input",
        label: node.attrs.label || "Field",
        elementKey: node.attrs.elementKey || "",
        elementType: node.attrs.elementType || "input",
        defaultValue: node.attrs.defaultValue || "",
        required: node.attrs.required || false,
        placeholder: node.attrs.placeholder || "",
        helpText: node.attrs.helpText || "",
        metadata: node.attrs.metadata || {},
        options: node.attrs.options?.values || node.attrs.options || [],
        groupId: node.attrs.group_id || null,
        dataBinding: node.attrs.data_binding || null,
        dataField: node.attrs.dataField || "",
      } as FormElement)
    }
    if (Array.isArray(node.content)) {
      node.content.forEach(traverse)
    }
  }
  if (content) traverse(content)
  console.log('Extracted form elements:', elements)
  return elements
}

export default function IpdNotesPanel({ patientId, admissionId, onNoteDataChange }: IpdNotesPanelProps) {
  const toast = useToast()
  const [templates, setTemplates] = useState<Template[]>([])
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("")
  const [noteId, setNoteId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({})
  const [formElements, setFormElements] = useState<FormElement[]>([])
  
  const autoFillService = useMemo(() => new AutoFillService(), [])

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link,
      Image,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table,
      TableRow,
      TableHeader,
      TableCell,
      FormElementExtension,
    ],
    editable: false,
    immediatelyRender: false,
  })

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const data = await templateApi.listActive()
        setTemplates(Array.isArray(data) ? data : [])
      } catch (error) {
        toast({ title: "Error", description: "Failed to load templates", status: "error" })
      }
    }
    loadTemplates()
  }, [])

  useEffect(() => {
    if (editor && formData && Object.keys(formData).length > 0) {
      const content = editor.getJSON()
      const updateNodes = (node: any): any => {
        if (node.type === "formElement" && node.attrs?.elementKey) {
          const value = formData[node.attrs.elementKey]
          return { ...node, attrs: { ...node.attrs, defaultValue: value || "" } }
        }
        if (node.content) {
          return { ...node, content: node.content.map(updateNodes) }
        }
        return node
      }
      const updatedContent = { ...content, content: content.content?.map(updateNodes) }
      editor.commands.setContent(updatedContent)
    }
  }, [formData, editor])

  useEffect(() => {
    if (onNoteDataChange) {
      onNoteDataChange(editor, selectedTemplateId, formData, handleGeneratePdf, handleSave)
    }
  }, [editor, selectedTemplateId, formData])

  const handleTemplateSelect = async (templateId: string) => {
    setSelectedTemplateId(templateId)
    if (templateId) {
      const newNoteId = `note_${Date.now()}`
      setNoteId(newNoteId)
      try {
        const template = await templateApi.view(Number(templateId))
        if (template && editor) {
          editor.commands.setContent(template.content || template.templateContent)
          const elements = extractFormElements(template.content || template.templateContent)
          setFormElements(elements)
          
          // Initialize form data
          const initialData: Record<string, any> = {}
          elements.forEach((el) => {
            initialData[el.elementKey] = el.elementType === "checkbox" ? false : ""
          })
          
          // Auto-fill data from API
          try {
            const autoFilledData = await autoFillService.autoFillElements(
              elements,
              patientId,
              admissionId
            )
            setFormData({ ...initialData, ...autoFilledData })
          } catch (error) {
            console.error("Auto-fill error:", error)
            setFormData(initialData)
          }
        }
      } catch (error) {
        toast({ title: "Error", description: "Failed to load template", status: "error" })
      }
    } else {
      setNoteId(null)
      setFormElements([])
      setFormData({})
      if (editor) editor.commands.setContent("")
    }
  }

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }))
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
          
          if (elementType === "input" || elementType === "textarea" || elementType === "datetime" || elementType === "voice_to_text") {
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

  const handleGeneratePdf = async () => {
    if (!selectedTemplateId) return
    try {
      const template = await templateApi.view(Number(selectedTemplateId))
      if (!template) return
      
      const html = generatePdfHtml(template.content || template.templateContent, formData, template.name || template.templateName)
      const printWindow = window.open('', '_blank')
      if (!printWindow) {
        toast({ title: "Error", description: "Popup blocked", status: "error" })
        return
      }

      printWindow.document.write(html)
      printWindow.document.close()
      
      setTimeout(() => {
        printWindow.print()
      }, 250)
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate PDF", status: "error" })
    }
  }

  const handleSave = () => {
    if (!noteId || !selectedTemplateId) return
    try {
      saveNote({
        id: noteId,
        templateId: selectedTemplateId,
        patientId: patientId.toString(),
        admissionId: admissionId.toString(),
        data: formData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: "active",
      })
      toast({
        title: "Success",
        description: "Note saved successfully",
        status: "success",
        duration: 3000,
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save note",
        status: "error",
        duration: 3000,
      })
    }
  }

  return (
    <Box h="full" p={4} overflowY="auto">
      <NoteFormPanel
        templates={templates}
        selectedTemplateId={selectedTemplateId}
        onTemplateSelect={handleTemplateSelect}
        formElements={formElements}
        formData={formData}
        onFieldChange={handleFieldChange}
      />
    </Box>
  )
}
