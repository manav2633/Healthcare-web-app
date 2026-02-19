'use client';
import React, { memo, useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import {
  Box,
  Button,
  HStack,
  IconButton,
  Text,
  Badge,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Tooltip,
  VStack,
  Flex,
  Skeleton,
  SkeletonText
} from '@chakra-ui/react';
import {
  FiBold,
  FiItalic,
  FiList,
  FiImage,
  FiLink,
  FiCode,
  FiUnderline,
  FiEye,
  FiMaximize,
  FiMinimize,
  FiTrash2,
  FiAlignLeft,
  FiAlignCenter,
  FiAlignRight,
  FiCornerUpLeft,
  FiCornerUpRight
} from 'react-icons/fi';
import { FaQuoteLeft, FaListOl } from 'react-icons/fa';

// Function to clean HTML for TipTap
const cleanHTMLForEditor = (html: string): string => {
  if (!html) return '';
  
  let cleaned = html;
  
  // Remove DOCTYPE declaration
  cleaned = cleaned.replace(/<!DOCTYPE[^>]*>/gi, '');
  
  // Remove HTML comments
  cleaned = cleaned.replace(/<!--[\s\S]*?-->/g, '');
  
  // Remove entire <html> tags but keep content
  cleaned = cleaned.replace(/<html[^>]*>/gi, '');
  cleaned = cleaned.replace(/<\/html>/gi, '');
  
  // Remove entire <head> section
  cleaned = cleaned.replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '');
  
  // Remove <body> tags but keep content
  cleaned = cleaned.replace(/<body[^>]*>/gi, '');
  cleaned = cleaned.replace(/<\/body>/gi, '');
  
  // Remove <style> tags (including content)
  cleaned = cleaned.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  
  // Remove <link> tags
  cleaned = cleaned.replace(/<link[^>]*>/gi, '');
  
  // Remove <meta> tags
  cleaned = cleaned.replace(/<meta[^>]*>/gi, '');
  
  // Remove <title> tags
  cleaned = cleaned.replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '');
  
  // Remove <script> tags
  cleaned = cleaned.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  
  // Clean up extra spaces
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  
  return cleaned || '';
};

// Function to check if HTML needs cleaning
const needsHTMLCleaning = (html: string): boolean => {
  return html.includes('<!DOCTYPE') || 
         html.includes('<html') || 
         html.includes('<head') || 
         html.includes('<body') || 
         html.includes('<style');
};

interface RichTextEditorProps {
  placeholder?: string;
  onChange: (content: string) => void;
  defaultValue?: string;
  enableImages?: boolean;
  enableLinks?: boolean;
  enableCode?: boolean;
  minHeight?: string;
  maxHeight?: string;
  error?: string;
  isDisabled?: boolean;
}

export function RichTextEditor({ 
  placeholder = "Start typing...", 
  onChange, 
  defaultValue = '',
  enableImages = true,
  enableLinks = true,
  enableCode = true,
  minHeight = '200px',
  maxHeight = '400px',
  error,
  isDisabled = false
}: RichTextEditorProps) {
  const [isClient, setIsClient] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCleanAlert, setShowCleanAlert] = useState(false);
  const [originalHTML, setOriginalHTML] = useState<string>('');

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Check and handle HTML cleaning on initial load
  useEffect(() => {
    if (defaultValue && needsHTMLCleaning(defaultValue)) {
      const cleaned = cleanHTMLForEditor(defaultValue);
      if (cleaned !== defaultValue) {
        setOriginalHTML(defaultValue);
        setShowCleanAlert(true);
      }
    }
  }, [defaultValue]);

  const extensions: any[] = [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
    }),
    Underline,
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
    Placeholder.configure({
      placeholder,
    }),
  ];

  if (enableImages) {
    extensions.push(
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-md my-2',
        },
      })
    );
  }

  if (enableLinks) {
    extensions.push(
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 hover:text-blue-700 underline',
        },
      })
    );
  }

  const editor = useEditor({
    extensions,
    content: defaultValue,
    immediatelyRender: false,
    editable: !isDisabled && !isPreview,
    editorProps: {
      attributes: {
        class: 'outline-none p-3 text-sm prose prose-sm max-w-none',
        style: `min-height: ${minHeight};`,
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  const addImage = () => {
    const url = window.prompt('Enter image URL:');
    if (url && editor) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const addLink = () => {
    const previousUrl = editor?.getAttributes('link').href;
    const url = window.prompt('Enter URL:', previousUrl);
    
    if (url === null) {
      return;
    }

    if (url === '') {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const handlePasteHTML = () => {
    const htmlContent = window.prompt('Paste your HTML content here:');
    if (htmlContent) {
      if (needsHTMLCleaning(htmlContent)) {
        const cleaned = cleanHTMLForEditor(htmlContent);
        if (editor) {
          editor.commands.setContent(cleaned);
          onChange(cleaned);
        }
        setOriginalHTML(htmlContent);
        setShowCleanAlert(true);
      } else {
        if (editor) {
          editor.commands.setContent(htmlContent);
          onChange(htmlContent);
        }
      }
    }
  };

  const clearContent = () => {
    if (editor) {
      editor.commands.clearContent();
      onChange('');
      setOriginalHTML('');
      setShowCleanAlert(false);
    }
  };

  const handleCleanAndPaste = () => {
    if (originalHTML && editor) {
      const cleaned = cleanHTMLForEditor(originalHTML);
      editor.commands.setContent(cleaned);
      onChange(cleaned);
      setShowCleanAlert(false);
    }
  };

  // Don't render on server side
  if (!isClient) {
    return (
      <Box borderWidth="1px" borderRadius="md" overflow="hidden">
        <Skeleton height="40px" />
        <Box p={4} minH={minHeight}>
          <SkeletonText noOfLines={4} spacing="3" />
        </Box>
      </Box>
    );
  }

  if (!editor) {
    return null;
  }

  return (
    <VStack spacing={2} align="stretch">
      {/* Clean HTML Alert */}
      {showCleanAlert && originalHTML && (
        <Alert status="info" borderRadius="md" size="sm">
          <AlertIcon />
          <Box flex="1">
            <AlertTitle fontSize="sm">Full HTML Detected</AlertTitle>
            <AlertDescription fontSize="xs">
              Your content contains full HTML structure. It will be displayed in editor format.
            </AlertDescription>
          </Box>
          <HStack>
            <Button size="xs" onClick={handleCleanAndPaste}>
              Clean & View
            </Button>
            <Button size="xs" variant="ghost" onClick={() => setShowCleanAlert(false)}>
              Dismiss
            </Button>
          </HStack>
        </Alert>
      )}

      {/* Toolbar */}
      <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
        <HStack spacing={1} flexWrap="wrap">
          {/* Basic Formatting */}
          <Tooltip label="Bold">
            <IconButton
              aria-label="Bold"
              icon={<FiBold />}
              size="xs"
              variant={editor.isActive('bold') ? 'solid' : 'ghost'}
              colorScheme={editor.isActive('bold') ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().toggleBold().run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Italic">
            <IconButton
              aria-label="Italic"
              icon={<FiItalic />}
              size="xs"
              variant={editor.isActive('italic') ? 'solid' : 'ghost'}
              colorScheme={editor.isActive('italic') ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Underline">
            <IconButton
              aria-label="Underline"
              icon={<FiUnderline />}
              size="xs"
              variant={editor.isActive('underline') ? 'solid' : 'ghost'}
              colorScheme={editor.isActive('underline') ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Box w="1px" h="4" bg="gray.300" mx={0.5} />

          {/* Headings */}
          {[1, 2, 3].map((level) => (
            <Tooltip key={level} label={`Heading ${level}`}>
              <Button
                size="xs"
                variant={editor.isActive('heading', { level }) ? 'solid' : 'ghost'}
                colorScheme={editor.isActive('heading', { level }) ? 'blue' : 'gray'}
                onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
                h="24px"
                minW="28px"
                px={1}
              >
                H{level}
              </Button>
            </Tooltip>
          ))}

          <Box w="1px" h="4" bg="gray.300" mx={0.5} />

          {/* Lists */}
          <Tooltip label="Bullet List">
            <IconButton
              aria-label="Bullet List"
              icon={<FiList />}
              size="xs"
              variant={editor.isActive('bulletList') ? 'solid' : 'ghost'}
              colorScheme={editor.isActive('bulletList') ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Numbered List">
            <IconButton
              aria-label="Numbered List"
              icon={<FaListOl />}
              size="xs"
              variant={editor.isActive('orderedList') ? 'solid' : 'ghost'}
              colorScheme={editor.isActive('orderedList') ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Quote">
            <IconButton
              aria-label="Quote"
              icon={<FaQuoteLeft />}
              size="xs"
              variant={editor.isActive('blockquote') ? 'solid' : 'ghost'}
              colorScheme={editor.isActive('blockquote') ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Box w="1px" h="4" bg="gray.300" mx={0.5} />

          {/* Alignment */}
          <Tooltip label="Align Left">
            <IconButton
              aria-label="Align Left"
              icon={<FiAlignLeft />}
              size="xs"
              variant={editor.isActive({ textAlign: 'left' }) ? 'solid' : 'ghost'}
              colorScheme={editor.isActive({ textAlign: 'left' }) ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Align Center">
            <IconButton
              aria-label="Align Center"
              icon={<FiAlignCenter />}
              size="xs"
              variant={editor.isActive({ textAlign: 'center' }) ? 'solid' : 'ghost'}
              colorScheme={editor.isActive({ textAlign: 'center' }) ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Align Right">
            <IconButton
              aria-label="Align Right"
              icon={<FiAlignRight />}
              size="xs"
              variant={editor.isActive({ textAlign: 'right' }) ? 'solid' : 'ghost'}
              colorScheme={editor.isActive({ textAlign: 'right' }) ? 'blue' : 'gray'}
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Box w="1px" h="4" bg="gray.300" mx={0.5} />

          {/* Undo/Redo */}
          <Tooltip label="Undo">
            <IconButton
              aria-label="Undo"
              icon={<FiCornerUpLeft />}
              size="xs"
              variant="ghost"
              colorScheme="gray"
              onClick={() => editor.chain().focus().undo().run()}
              isDisabled={!editor.can().undo()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          <Tooltip label="Redo">
            <IconButton
              aria-label="Redo"
              icon={<FiCornerUpRight />}
              size="xs"
              variant="ghost"
              colorScheme="gray"
              onClick={() => editor.chain().focus().redo().run()}
              isDisabled={!editor.can().redo()}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>
        </HStack>

        {/* Right Side Actions */}
        <HStack spacing={1}>
          {/* Clear */}
          <Tooltip label="Clear Content">
            <IconButton
              aria-label="Clear"
              icon={<FiTrash2 />}
              size="xs"
              variant="ghost"
              colorScheme="red"
              onClick={clearContent}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          {/* HTML Paste */}
          <Tooltip label="Paste HTML">
            <Button
              size="xs"
              variant="outline"
              colorScheme="gray"
              leftIcon={<FiCode />}
              onClick={handlePasteHTML}
              h="24px"
              px={2}
            >
              Paste HTML
            </Button>
          </Tooltip>

          {/* Image */}
          {enableImages && (
            <Tooltip label="Add Image">
              <IconButton
                aria-label="Add Image"
                icon={<FiImage />}
                size="xs"
                variant="ghost"
                colorScheme="gray"
                onClick={addImage}
                h="24px"
                w="24px"
                minW="24px"
              />
            </Tooltip>
          )}

          {/* Link */}
          {enableLinks && (
            <Tooltip label="Add Link">
              <IconButton
                aria-label="Add Link"
                icon={<FiLink />}
                size="xs"
                variant={editor.isActive('link') ? 'solid' : 'ghost'}
                colorScheme={editor.isActive('link') ? 'blue' : 'gray'}
                onClick={addLink}
                h="24px"
                w="24px"
                minW="24px"
              />
            </Tooltip>
          )}

          {/* Preview */}
          <Tooltip label={isPreview ? "Edit Mode" : "Preview Mode"}>
            <IconButton
              aria-label="Preview"
              icon={<FiEye />}
              size="xs"
              variant={isPreview ? 'solid' : 'outline'}
              colorScheme={isPreview ? 'blue' : 'gray'}
              onClick={() => setIsPreview(!isPreview)}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>

          {/* Fullscreen */}
          <Tooltip label={isFullscreen ? "Minimize" : "Fullscreen"}>
            <IconButton
              aria-label="Fullscreen"
              icon={isFullscreen ? <FiMinimize /> : <FiMaximize />}
              size="xs"
              variant="outline"
              colorScheme="gray"
              onClick={() => setIsFullscreen(!isFullscreen)}
              h="24px"
              w="24px"
              minW="24px"
            />
          </Tooltip>
        </HStack>
      </Flex>

      {/* Editor/Preview Area */}
      <Box
        border="1px solid"
        borderColor={error ? 'red.300' : 'gray.200'}
        borderRadius="md"
        overflow="hidden"
        minH={isFullscreen ? "500px" : minHeight}
        maxH={isFullscreen ? "80vh" : maxHeight}
        bg="white"
      >
        {isPreview ? (
          <Box 
            p={4} 
            h="100%" 
            overflow="auto"
            sx={{
              // Preview styling
              'h1': { fontSize: '2xl', fontWeight: 'bold', mb: 3, mt: 4 },
              'h2': { fontSize: 'xl', fontWeight: 'bold', mb: 3, mt: 4 },
              'h3': { fontSize: 'lg', fontWeight: 'bold', mb: 2, mt: 3 },
              'p': { mb: 3, lineHeight: 'tall' },
              'ul': { 
                listStyleType: 'disc',
                pl: 5, 
                mb: 3,
                'li': { mb: 1 }
              },
              'ol': { 
                listStyleType: 'decimal',
                pl: 5, 
                mb: 3,
                'li': { mb: 1 }
              },
              'strong, b': { fontWeight: 'bold' },
              'em, i': { fontStyle: 'italic' },
              'u': { textDecoration: 'underline' },
              'blockquote': { 
                borderLeft: '4px solid', 
                borderColor: 'gray.300', 
                pl: 4, 
                py: 2, 
                my: 3,
                fontStyle: 'italic',
                bg: 'gray.50'
              },
              'a': { color: 'blue.500', textDecoration: 'underline' },
              'img': { maxWidth: '100%', height: 'auto', borderRadius: 'md', my: 2 }
            }}
            dangerouslySetInnerHTML={{ __html: editor.getHTML() || '<p>No content</p>' }}
          />
        ) : (
          <Box 
            p={3} 
            h="100%" 
            overflow="auto"
            sx={{
              // Editor styling
              '.ProseMirror': {
                outline: 'none',
                minHeight: minHeight,
              },
              '.ProseMirror p': {
                marginBottom: '0.75rem',
                lineHeight: '1.5',
              },
              '.ProseMirror h1': {
                fontSize: '1.875rem',
                fontWeight: 'bold',
                marginTop: '1.5rem',
                marginBottom: '1rem',
              },
              '.ProseMirror h2': {
                fontSize: '1.5rem',
                fontWeight: 'bold',
                marginTop: '1.5rem',
                marginBottom: '0.75rem',
              },
              '.ProseMirror h3': {
                fontSize: '1.25rem',
                fontWeight: 'bold',
                marginTop: '1rem',
                marginBottom: '0.5rem',
              },
              '.ProseMirror ul': {
                listStyleType: 'disc',
                paddingLeft: '1.5rem',
                marginBottom: '0.75rem',
              },
              '.ProseMirror ol': {
                listStyleType: 'decimal',
                paddingLeft: '1.5rem',
                marginBottom: '0.75rem',
              },
              '.ProseMirror li': {
                marginBottom: '0.25rem',
                '& > p': {
                  marginBottom: '0.25rem',
                }
              },
              '.ProseMirror blockquote': {
                borderLeft: '4px solid',
                borderColor: 'gray.300',
                paddingLeft: '1rem',
                paddingTop: '0.5rem',
                paddingBottom: '0.5rem',
                marginTop: '0.75rem',
                marginBottom: '0.75rem',
                fontStyle: 'italic',
                backgroundColor: 'gray.50',
              },
              '.ProseMirror strong, .ProseMirror b': {
                fontWeight: 'bold',
              },
              '.ProseMirror em, .ProseMirror i': {
                fontStyle: 'italic',
              },
              '.ProseMirror u': {
                textDecoration: 'underline',
              },
              '.ProseMirror a': {
                color: 'blue.500',
                textDecoration: 'underline',
                cursor: 'pointer',
              },
              '.ProseMirror img': {
                maxWidth: '100%',
                height: 'auto',
                borderRadius: '0.375rem',
                marginTop: '0.5rem',
                marginBottom: '0.5rem',
              },
            }}
          >
            <EditorContent editor={editor} />
          </Box>
        )}
      </Box>

      {/* Status Bar */}
      <Flex justify="space-between" align="center">
        <HStack spacing={3}>
          {error ? (
            <Text color="red.500" fontSize="xs">
              {error}
            </Text>
          ) : (
            <>
              <Text fontSize="xs" color="gray.500">
                Chars: {editor.storage.characterCount?.characters() || 0}
              </Text>
              <Text fontSize="xs" color="gray.500">
                Words: {editor.storage.characterCount?.words() || 0}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {editor.isActive('bulletList') ? '• Bullet List' : 
                 editor.isActive('orderedList') ? '1. Numbered List' : ''}
              </Text>
            </>
          )}
        </HStack>

        <HStack spacing={2}>
          {showCleanAlert && (
            <Badge size="sm" colorScheme="blue" variant="subtle">
              HTML Cleaned
            </Badge>
          )}
          <Badge 
            size="sm" 
            colorScheme={isPreview ? "blue" : "gray"}
            variant="subtle"
          >
            {isPreview ? "Preview" : "Edit"}
          </Badge>
          {isFullscreen && (
            <Badge size="sm" colorScheme="purple" variant="subtle">
              Fullscreen
            </Badge>
          )}
        </HStack>
      </Flex>
    </VStack>
  );
}

export default memo(RichTextEditor);