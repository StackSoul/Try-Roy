import React, { useState, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";
import {
  Plus,
  Save,
  Trash2,
  Edit3,
  FileText,
  Bold,
  Italic,
  List,
  ListOrdered,

  Heading1,
  Heading2,
  Heading3,
  AlignLeft,
  Quote,
  Palette,
  ChevronDown,
  Download,
  MoreVertical,
  Minus,
} from "lucide-react";

interface Note {
  id: number;
  title: string;
  content: {
    html: string;
    text: string;
  };
  metadata: {
    createdAt: string;
    updatedAt?: string;
    wordCount: number;
    isManualNote: boolean;
  };
}

interface ManualNotesComponentProps {
  subjectId: number;
}

export default function ManualNotesComponent({
  subjectId,
}: ManualNotesComponentProps) {
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState<number | null>(null);
  const queryClient = useQueryClient();

  // Color palette options
  const colors = [
    { name: "Black", value: "#000000" },
    { name: "Red", value: "#ef4444" },
    { name: "Orange", value: "#f97316" },
    { name: "Yellow", value: "#eab308" },
    { name: "Green", value: "#22c55e" },
    { name: "Blue", value: "#3b82f6" },
    { name: "Indigo", value: "#6366f1" },
    { name: "Purple", value: "#a855f7" },
    { name: "Pink", value: "#ec4899" },
    { name: "Gray", value: "#6b7280" },
    { name: "Brown", value: "#a3a3a3" },
    { name: "Dark Blue", value: "#1e40af" },
  ];

  // Close color palette when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        showColorPalette &&
        !(event.target as Element).closest(".color-palette-container")
      ) {
        setShowColorPalette(false);
      }
      if (
        showActionMenu !== null &&
        !(event.target as Element).closest(".action-menu-container")
      ) {
        setShowActionMenu(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showColorPalette, showActionMenu]);

  // Download functions
  const downloadAsTxt = (note: Note) => {
    // Convert HTML to simple formatted plain text
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = note.content.html;
    
    // Process HTML elements to simple plain text with minimal formatting
    const processNode = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent || '';
      }
      
      if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element;
        const tagName = element.tagName.toLowerCase();
        const children = Array.from(node.childNodes).map(processNode).join('');
        
        switch (tagName) {
          case 'h1':
          case 'h2': 
          case 'h3': 
            return '\n\n' + children + '\n';
          case 'p': 
            return children + '\n\n';
          case 'strong': 
            return children; // Remove bold formatting
          case 'em': 
            return children; // Remove italic formatting
          case 'blockquote': 
            return '\n' + children + '\n'; // Remove quote markers
          case 'ul': 
          case 'ol': 
            return '\n' + children;
          case 'li': 
            return '• ' + children + '\n';
          case 'br': 
            return '\n';
          case 'hr': 
            return '\n\n';
          default: 
            return children;
        }
      }
      
      return '';
    };
    
    let formattedText = note.title + '\n\n';
    formattedText += processNode(tempDiv);
    
    const blob = new Blob([formattedText], { type: 'text/plain; charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAsPdf = (note: Note) => {
    // Create a temporary div to render HTML content with proper styling
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = `<h1 style="font-size: 24px; font-weight: bold; margin-bottom: 20px; color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">${note.title}</h1>${note.content.html}`;
    
    // Apply comprehensive styling to preserve formatting
    tempDiv.style.cssText = `
      padding: 30px;
      font-family: 'Times New Roman', serif;
      line-height: 1.6;
      color: #1f2937;
      background: white;
      max-width: 800px;
      margin: 0 auto;
    `;
    
    // Apply inline styles to preserve formatting elements
    const styleHTML = tempDiv.innerHTML
      .replace(/<h1>/g, '<h1 style="font-size: 28px; font-weight: bold; margin: 24px 0 16px 0; color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">')
      .replace(/<h2>/g, '<h2 style="font-size: 22px; font-weight: 600; margin: 20px 0 12px 0; color: #374151;">')
      .replace(/<h3>/g, '<h3 style="font-size: 18px; font-weight: 500; margin: 16px 0 8px 0; color: #4b5563;">')
      .replace(/<p>/g, '<p style="margin: 8px 0; line-height: 1.6;">')
      .replace(/<strong>/g, '<strong style="font-weight: 700; color: #111827;">')
      .replace(/<em>/g, '<em style="font-style: italic; color: #4b5563;">')
      .replace(/<blockquote>/g, '<blockquote style="border-left: 4px solid #d1d5db; padding-left: 16px; margin: 16px 0; font-style: italic; color: #6b7280; background-color: #f9fafb; padding: 12px 16px; border-radius: 4px;">')
      .replace(/<ul>/g, '<ul style="padding-left: 24px; margin: 12px 0;">')
      .replace(/<ol>/g, '<ol style="padding-left: 24px; margin: 12px 0;">')
      .replace(/<li>/g, '<li style="margin: 4px 0;">')
      .replace(/<hr>/g, '<hr style="border: none; border-top: 2px solid #e5e7eb; margin: 20px 0;">');
    
    tempDiv.innerHTML = styleHTML;
    
    // Use html2canvas and jsPDF for PDF generation
    import('html2canvas').then((html2canvas) => {
      import('jspdf').then((jsPDF) => {
        document.body.appendChild(tempDiv);
        html2canvas.default(tempDiv, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff'
        }).then((canvas) => {
          const imgData = canvas.toDataURL('image/png');
          const pdf = new jsPDF.jsPDF();
          const imgWidth = 210;
          const pageHeight = 295;
          const imgHeight = (canvas.height * imgWidth) / canvas.width;
          let heightLeft = imgHeight;
          let position = 0;

          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;

          while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
          }

          pdf.save(`${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`);
          document.body.removeChild(tempDiv);
        });
      });
    });
  };

  const downloadAsDocx = (note: Note) => {
    // Use docx library for proper DOCX generation with rich formatting
    import('docx').then((docx) => {
      const { Document, Packer, Paragraph, TextRun, HeadingLevel } = docx;
      
      // Convert HTML to simple text for reliable DOCX generation
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = note.content.html;
      
      const paragraphs: any[] = [];
      
      // Add title
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: note.title,
              bold: true,
              size: 32,
              color: "000000",
              font: "Times New Roman"
            })
          ],
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 400 }
        })
      );
      
      // Process HTML nodes to preserve formatting
      const processHTMLNode = (node: Element): any[] => {
        const result: any[] = [];
        
        // Helper function to convert color to hex
        const convertColorToHex = (colorStr: string): string => {
          if (!colorStr) return "000000";
          
          // Handle RGB format
          if (colorStr.startsWith('rgb')) {
            const rgbMatch = colorStr.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
            if (rgbMatch) {
              const r = parseInt(rgbMatch[1]).toString(16).padStart(2, '0');
              const g = parseInt(rgbMatch[2]).toString(16).padStart(2, '0');
              const b = parseInt(rgbMatch[3]).toString(16).padStart(2, '0');
              return r + g + b;
            }
          }
          
          // Handle hex format
          if (colorStr.startsWith('#')) {
            return colorStr.replace('#', '');
          }
          
          // Return as-is if already hex
          return colorStr;
        };

        const processChildren = (element: Element): InstanceType<typeof TextRun>[] => {
          const runs: InstanceType<typeof TextRun>[] = [];
          
          for (const child of Array.from(element.childNodes)) {
            if (child.nodeType === Node.TEXT_NODE) {
              const text = child.textContent || '';
              if (text.trim()) {
                // Check if parent has color styling
                const runOptions: any = { text };
                if ((element as HTMLElement).style.color) {
                  runOptions.color = convertColorToHex((element as HTMLElement).style.color);
                }
                runs.push(new TextRun(runOptions));
              }
            } else if (child.nodeType === Node.ELEMENT_NODE) {
              const childElement = child as Element;
              
              // Recursively process nested elements to preserve all formatting
              const nestedRuns = processElementFormatting(childElement);
              runs.push(...nestedRuns);
            }
          }
          
          return runs;
        };

        const processElementFormatting = (element: Element): InstanceType<typeof TextRun>[] => {
          const runs: InstanceType<typeof TextRun>[] = [];
          const tagName = element.tagName.toLowerCase();
          
          // Handle elements that contain only text
          if (element.childNodes.length === 1 && element.childNodes[0].nodeType === Node.TEXT_NODE) {
            const text = element.textContent || '';
            if (text.trim()) {
              const runOptions: any = { text };
              
              // Apply formatting based on element type
              switch (tagName) {
                case 'strong':
                  runOptions.bold = true;
                  break;
                case 'em':
                  runOptions.italics = true;
                  break;
              }
              
              // Apply color styling
              if ((element as HTMLElement).style?.color) {
                runOptions.color = convertColorToHex((element as HTMLElement).style.color);
              }
              
              runs.push(new TextRun(runOptions));
            }
          } else {
            // Handle elements with nested content
            for (const child of Array.from(element.childNodes)) {
              if (child.nodeType === Node.TEXT_NODE) {
                const text = child.textContent || '';
                if (text.trim()) {
                  const runOptions: any = { text };
                  
                  // Inherit formatting from parent element
                  switch (tagName) {
                    case 'strong':
                      runOptions.bold = true;
                      break;
                    case 'em':
                      runOptions.italics = true;
                      break;
                  }
                  
                  if ((element as HTMLElement).style?.color) {
                    runOptions.color = convertColorToHex((element as HTMLElement).style.color);
                  }
                  
                  runs.push(new TextRun(runOptions));
                }
              } else if (child.nodeType === Node.ELEMENT_NODE) {
                const nestedRuns = processElementFormatting(child as Element);
                
                // Apply parent formatting to nested runs
                nestedRuns.forEach((run: any) => {
                  if (tagName === 'strong') run.bold = true;
                  if (tagName === 'em') run.italics = true;
                  if ((element as HTMLElement).style?.color && !run.color) {
                    run.color = convertColorToHex((element as HTMLElement).style.color);
                  }
                });
                
                runs.push(...nestedRuns);
              }
            }
          }
          
          return runs;
        };
        
        const tagName = node.tagName.toLowerCase();
        const textContent = node.textContent || '';
        
        if (!textContent.trim()) return result;
        
        switch (tagName) {
          case 'h1':
            const h1Children = processChildren(node);
            result.push(new Paragraph({
              children: h1Children.length > 0 ? h1Children.map((run: any) => new TextRun({
                text: (run as any).text || textContent,
                size: 32, // 16pt
                bold: true,
                color: convertColorToHex((node as HTMLElement).style?.color || '') || "111827",
                font: "Times New Roman"
              })) : [new TextRun({
                text: textContent,
                size: 32,
                bold: true,
                color: convertColorToHex((node as HTMLElement).style?.color || '') || "111827",
                font: "Times New Roman"
              })],
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 400, after: 200 }
            }));
            break;
            
          case 'h2':
            const h2Children = processChildren(node);
            result.push(new Paragraph({
              children: h2Children.length > 0 ? h2Children.map((run: any) => new TextRun({
                text: (run as any).text || textContent,
                size: 28, // 14pt
                bold: true,
                color: convertColorToHex((node as HTMLElement).style.color) || "374151",
                font: "Times New Roman"
              })) : [new TextRun({
                text: textContent,
                size: 28,
                bold: true,
                color: convertColorToHex((node as HTMLElement).style.color) || "374151",
                font: "Times New Roman"
              })],
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 300, after: 150 }
            }));
            break;
            
          case 'h3':
            const h3Children = processChildren(node);
            result.push(new Paragraph({
              children: h3Children.length > 0 ? h3Children.map((run: any) => new TextRun({
                text: (run as any).text || textContent,
                size: 24, // 12pt
                bold: true,
                color: convertColorToHex((node as HTMLElement).style.color) || "4B5563",
                font: "Times New Roman"
              })) : [new TextRun({
                text: textContent,
                size: 24,
                bold: true,
                color: convertColorToHex((node as HTMLElement).style.color) || "4B5563",
                font: "Times New Roman"
              })],
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 200, after: 100 }
            }));
            break;
            
          case 'p':
            const runs = processChildren(node);
            if (runs.length > 0) {
              // Enhanced paragraph with proper font size and line spacing
              result.push(new Paragraph({
                children: runs.map((run: any) => new TextRun({
                  text: (run as any).text || '',
                  size: 22, // 11pt default font size
                  font: "Times New Roman",
                  bold: (run as any).bold || false,
                  italics: (run as any).italics || false,
                  color: (run as any).color || "000000"
                })),
                spacing: { after: 150, line: 276 }, // 1.15 line spacing
              }));
            }
            break;
            
          case 'blockquote':
            const quoteRuns = processChildren(node);
            result.push(new Paragraph({
              children: quoteRuns.map((run: any) => new TextRun({
                text: (run as any).text || '',
                italics: true,
                color: convertColorToHex((node as HTMLElement).style.color) || "6B7280",
                size: 22,
                font: "Times New Roman",
                bold: (run as any).bold || false
              })),
              indent: { left: 720, right: 360 }, // Indent both sides
              spacing: { before: 240, after: 240, line: 276 }
            }));
            break;
            
          case 'ul':
          case 'ol':
            let listIndex = 1;
            for (const li of Array.from(node.querySelectorAll('li'))) {
              const listMarker = tagName === 'ol' ? `${listIndex}. ` : "• ";
              const listRuns = processChildren(li);
              
              result.push(new Paragraph({
                children: [
                  new TextRun({ 
                    text: listMarker,
                    bold: tagName === 'ol',
                    size: 22,
                    font: "Times New Roman",
                    color: "000000"
                  }),
                  ...listRuns.map((run: any) => new TextRun({
                    text: (run as any).text || '',
                    size: 22,
                    font: "Times New Roman",
                    bold: (run as any).bold || false,
                    italics: (run as any).italics || false,
                    color: (run as any).color || "000000"
                  }))
                ],
                indent: { left: 720, hanging: 360 }, // Proper hanging indent
                spacing: { after: 120, line: 276 }
              }));
              
              if (tagName === 'ol') listIndex++;
            }
            break;
            
          case 'hr':
            result.push(new Paragraph({
              children: [new TextRun({ 
                text: "────────────────────────────────────────",
                color: "E5E7EB",
                size: 12,
                font: "Times New Roman"
              })],
              spacing: { before: 200, after: 200 }
            }));
            break;
            
          default:
            if (textContent.trim()) {
              result.push(new Paragraph({
                children: processChildren(node),
                spacing: { after: 100 }
              }));
            }
        }
        
        return result;
      };
      
      // Process all top-level elements
      for (const element of Array.from(tempDiv.children)) {
        paragraphs.push(...processHTMLNode(element as Element));
      }
      
      // Create document with formatted content
      const doc = new Document({
        sections: [{
          properties: {},
          children: paragraphs
        }]
      });

      // Generate and download the file
      Packer.toBlob(doc).then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      });
    });
  };

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      Color,
      HorizontalRule.configure({
        HTMLAttributes: {
          class: "horizontal-rule",
        },
      }),
    ],
    content: "<p>Start writing your notes...</p>",
    editorProps: {
      attributes: {
        class: "prose prose-lg max-w-none focus:outline-none min-h-[300px] p-6",
      },
    },
  });

  // Fetch notes for this subject
  const { data: notes = [], isLoading } = useQuery<Note[]>({
    queryKey: ["/api/subjects", subjectId, "notes"],
    queryFn: async () => {
      const response = await fetch(`/api/subjects/${subjectId}/notes`, {
        credentials: "include",
      });
      if (!response.ok) {
        if (response.status === 404) return [];
        throw new Error("Failed to fetch notes");
      }
      const data = await response.json();
      return data.notes || [];
    },
    enabled: !!subjectId,
  });

  // Create note mutation
  const createNoteMutation = useMutation({
    mutationFn: async (noteData: {
      title: string;
      content: { html: string; text: string };
    }) => {
      return await apiRequest(`/api/subjects/${subjectId}/notes`, {
        method: "POST",
        body: JSON.stringify(noteData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "notes"],
      });
      toast({
        title: "Note created successfully",
        description: "Your note has been saved.",
      });
      resetEditor();
    },
    onError: (error: any) => {
      toast({
        title: "Error creating note",
        description: error.message || "Failed to create note",
        variant: "destructive",
      });
    },
  });

  // Update note mutation
  const updateNoteMutation = useMutation({
    mutationFn: async ({
      noteId,
      noteData,
    }: {
      noteId: number;
      noteData: { title: string; content: { html: string; text: string } };
    }) => {
      return await apiRequest(`/api/notes/${noteId}`, {
        method: "PUT",
        body: JSON.stringify(noteData),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "notes"],
      });
      toast({
        title: "Note updated successfully",
        description: "Your changes have been saved.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating note",
        description: error.message || "Failed to update note",
        variant: "destructive",
      });
    },
  });

  // Delete note mutation
  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId: number) => {
      return await apiRequest(`/api/notes/${noteId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "notes"],
      });
      toast({
        title: "Note deleted successfully",
        description: "The note has been removed.",
      });
      setSelectedNote(null);
      resetEditor();
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting note",
        description: error.message || "Failed to delete note",
        variant: "destructive",
      });
    },
  });

  const resetEditor = () => {
    setIsCreating(false);
    setSelectedNote(null);
    setNoteTitle("");
    editor?.commands.setContent("<p>Start writing your notes...</p>");
  };

  const handleCreateNew = () => {
    setIsCreating(true);
    setSelectedNote(null);
    setNoteTitle("");
    editor?.commands.setContent("<p>Start writing your notes...</p>");
  };

  const handleEdit = (note: Note) => {
    setSelectedNote(note);
    setIsCreating(false);
    setNoteTitle(note.title);
    editor?.commands.setContent(note.content.html);
  };

  const handleSave = () => {
    if (!noteTitle.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a title for your note.",
        variant: "destructive",
      });
      return;
    }

    const html = editor?.getHTML() || "";
    const text = editor?.getText() || "";

    const noteData = {
      title: noteTitle.trim(),
      content: { html, text },
    };

    if (selectedNote) {
      updateNoteMutation.mutate({ noteId: selectedNote.id, noteData });
    } else {
      createNoteMutation.mutate(noteData);
    }
  };

  const handleDelete = (note: Note) => {
    if (
      confirm(
        "Are you sure you want to delete this note? This action cannot be undone.",
      )
    ) {
      deleteNoteMutation.mutate(note.id);
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading notes...</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">Manual Notes</h3>
          <p className="text-gray-600 mt-1">
            {notes.length} {notes.length === 1 ? "note" : "notes"} • Create and
            edit your study notes
          </p>
        </div>
        <Button
          onClick={handleCreateNew}
          disabled={createNoteMutation.isPending}
          className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Note
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        {/* Notes List */}
        <div className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Your Notes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[400px]">
                {notes.length === 0 ? (
                  <div className="text-center py-8 px-4">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No notes yet</p>
                    <p className="text-sm text-gray-400">
                      Create your first note to get started
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 p-4">
                    {notes.map((note: Note) => (
                      <div
                        key={note.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          selectedNote?.id === note.id
                            ? "border-yellow-500 bg-yellow-50"
                            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                        }`}
                        onClick={() => handleEdit(note)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 truncate">
                              {note.title}
                            </h4>
                            <p className="text-sm text-gray-500 mt-1">
                              {new Date(
                                note.metadata.createdAt,
                              ).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {note.metadata.wordCount} words
                            </p>
                          </div>
                          
                          {/* Action Menu */}
                          <div className="action-menu-container relative">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowActionMenu(showActionMenu === note.id ? null : note.id);
                              }}
                              className="text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                            
                            {/* Dropdown Menu */}
                            {showActionMenu === note.id && (
                              <div className="absolute right-0 top-8 z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-[160px]">
                                {/* Download Options */}
                                <div className="px-3 py-2 text-xs font-medium text-gray-500 uppercase border-b border-gray-100">
                                  Download
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    downloadAsTxt(note);
                                    setShowActionMenu(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Download className="h-4 w-4" />
                                  TXT File
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    downloadAsPdf(note);
                                    setShowActionMenu(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Download className="h-4 w-4" />
                                  PDF File
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    downloadAsDocx(note);
                                    setShowActionMenu(null);
                                  }}
                                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                >
                                  <Download className="h-4 w-4" />
                                  DOCX File
                                </button>
                                
                                {/* Delete Option */}
                                <div className="border-t border-gray-100 mt-1">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(note);
                                      setShowActionMenu(null);
                                    }}
                                    className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Delete Note
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Editor */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <div className="space-y-4">
                <CardTitle className="flex items-center gap-2">
                  <Edit3 className="h-5 w-5" />
                  {selectedNote
                    ? "Edit Note"
                    : isCreating
                      ? "Create New Note"
                      : "Note Editor"}
                </CardTitle>

                {(isCreating || selectedNote) && (
                  <div className="space-y-4">
                    <Input
                      placeholder="Note title..."
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      className="text-lg font-medium"
                    />

                    {/* Enhanced Toolbar */}
                    <div className="space-y-3">
                      {/* Text Formatting Row */}
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().toggleBold().run()
                          }
                          className={`h-8 w-8 p-0 ${editor?.isActive("bold") ? "bg-blue-100 text-blue-700" : "hover:bg-gray-100"}`}
                          title="Bold"
                        >
                          <Bold className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().toggleItalic().run()
                          }
                          className={`h-8 w-8 p-0 ${editor?.isActive("italic") ? "bg-blue-100 text-blue-700" : "hover:bg-gray-100"}`}
                          title="Italic"
                        >
                          <Italic className="h-4 w-4" />
                        </Button>
                        <Separator
                          orientation="vertical"
                          className="h-6 mx-1"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor
                              ?.chain()
                              .focus()
                              .toggleHeading({ level: 1 })
                              .run()
                          }
                          className={`h-8 px-2 ${editor?.isActive("heading", { level: 1 }) ? "bg-purple-100 text-purple-700" : "hover:bg-gray-100"}`}
                          title="Heading 1"
                        >
                          <Heading1 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor
                              ?.chain()
                              .focus()
                              .toggleHeading({ level: 2 })
                              .run()
                          }
                          className={`h-8 px-2 ${editor?.isActive("heading", { level: 2 }) ? "bg-purple-100 text-purple-700" : "hover:bg-gray-100"}`}
                          title="Heading 2"
                        >
                          <Heading2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor
                              ?.chain()
                              .focus()
                              .toggleHeading({ level: 3 })
                              .run()
                          }
                          className={`h-8 px-2 ${editor?.isActive("heading", { level: 3 }) ? "bg-purple-100 text-purple-700" : "hover:bg-gray-100"}`}
                          title="Heading 3"
                        >
                          <Heading3 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Lists and Special Elements Row */}
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().toggleBulletList().run()
                          }
                          className={`h-8 w-8 p-0 ${editor?.isActive("bulletList") ? "bg-green-100 text-green-700" : "hover:bg-gray-100"}`}
                          title="Bullet List"
                        >
                          <List className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().toggleOrderedList().run()
                          }
                          className={`h-8 w-8 p-0 ${editor?.isActive("orderedList") ? "bg-green-100 text-green-700" : "hover:bg-gray-100"}`}
                          title="Numbered List"
                        >
                          <ListOrdered className="h-4 w-4" />
                        </Button>

                        
                        {/* Toggle List Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            // Toggle between bullet and numbered lists
                            if (editor?.isActive("bulletList")) {
                              editor?.chain().focus().toggleOrderedList().run();
                            } else if (editor?.isActive("orderedList")) {
                              editor?.chain().focus().toggleBulletList().run();
                            } else {
                              // If no list is active, start with bullet list
                              editor?.chain().focus().toggleBulletList().run();
                            }
                          }}
                          className={`h-8 w-8 p-0 ${(editor?.isActive("bulletList") || editor?.isActive("orderedList")) ? "bg-green-100 text-green-700" : "hover:bg-gray-100"}`}
                          title="Toggle List Type"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                        <Separator
                          orientation="vertical"
                          className="h-6 mx-1"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().toggleBlockquote().run()
                          }
                          className={`h-8 w-8 p-0 ${editor?.isActive("blockquote") ? "bg-yellow-100 text-yellow-700" : "hover:bg-gray-100"}`}
                          title="Quote"
                        >
                          <Quote className="h-4 w-4" />
                        </Button>
                        
                        {/* Horizontal Divider Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().setHorizontalRule().run()
                          }
                          className="h-8 w-8 p-0 hover:bg-gray-100"
                          title="Insert Horizontal Divider"
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            editor?.chain().focus().setHardBreak().run()
                          }
                          className="h-8 px-2 hover:bg-gray-100"
                          title="Line Break"
                        >
                          <AlignLeft className="h-4 w-4" />
                        </Button>
                        <Separator
                          orientation="vertical"
                          className="h-6 mx-1"
                        />
                        {/* Color Palette Button */}
                        <div className="relative color-palette-container">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setShowColorPalette(!showColorPalette)
                            }
                            className={`h-8 w-8 p-0 ${showColorPalette ? "bg-pink-100 text-pink-700" : "hover:bg-gray-100"}`}
                            title="Text Color"
                          >
                            <Palette className="h-4 w-4" />
                          </Button>
                          {showColorPalette && (
                            <div className="absolute top-10 left-0 z-50 p-3 bg-white border rounded-lg shadow-lg">
                              <div className="grid grid-cols-4 gap-2 w-40">
                                {colors.map((color) => (
                                  <button
                                    key={color.value}
                                    onClick={() => {
                                      editor
                                        ?.chain()
                                        .focus()
                                        .setColor(color.value)
                                        .run();
                                      setShowColorPalette(false);
                                    }}
                                    className="w-8 h-8 rounded border border-gray-300 hover:scale-110 transition-transform"
                                    style={{ backgroundColor: color.value }}
                                    title={color.name}
                                  />
                                ))}
                                {/* Reset color button */}
                                <button
                                  onClick={() => {
                                    editor?.chain().focus().unsetColor().run();
                                    setShowColorPalette(false);
                                  }}
                                  className="w-8 h-8 rounded border border-gray-300 hover:scale-110 transition-transform bg-white flex items-center justify-center text-xs"
                                  title="Reset Color"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <Separator className="my-4" />
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1">
              {isCreating || selectedNote ? (
                <div className="h-[500px] flex flex-col">
                  <div className="flex-1 border rounded-lg bg-white overflow-hidden">
                    <div className="h-full overflow-y-auto">
                      <EditorContent
                        editor={editor}
                        className="h-full notes-editor"
                      />
                      <style>{`
                        .notes-editor .ProseMirror {
                          outline: none;
                          min-height: 100%;
                          padding: 24px;
                          line-height: 1.6;
                          font-size: 16px;
                          color: #1f2937;
                        }
                        
                        .notes-editor .ProseMirror h1 {
                          font-size: 2em;
                          font-weight: 700;
                          margin: 24px 0 16px 0;
                          color: #111827;
                          border-bottom: 2px solid #e5e7eb;
                          padding-bottom: 8px;
                        }
                        
                        .notes-editor .ProseMirror h2 {
                          font-size: 1.5em;
                          font-weight: 600;
                          margin: 20px 0 12px 0;
                          color: #374151;
                        }
                        
                        .notes-editor .ProseMirror h3 {
                          font-size: 1.25em;
                          font-weight: 500;
                          margin: 16px 0 8px 0;
                          color: #4b5563;
                        }
                        
                        .notes-editor .ProseMirror p {
                          margin: 8px 0;
                        }
                        
                        .notes-editor .ProseMirror blockquote {
                          border-left: 4px solid #d1d5db;
                          padding-left: 16px;
                          margin: 16px 0;
                          font-style: italic;
                          color: #6b7280;
                          background-color: #f9fafb;
                          padding: 12px 16px;
                          border-radius: 4px;
                        }
                        
                        .notes-editor .ProseMirror ul, .notes-editor .ProseMirror ol {
                          padding-left: 24px;
                          margin: 12px 0;
                        }
                        
                        .notes-editor .ProseMirror li {
                          margin: 4px 0;
                        }
                        

                        
                        .notes-editor .ProseMirror strong {
                          font-weight: 600;
                          color: #111827;
                        }
                        
                        .notes-editor .ProseMirror em {
                          font-style: italic;
                          color: #4b5563;
                        }
                        
                        .notes-editor .ProseMirror hr {
                          border: none;
                          border-top: 2px solid #e5e7eb;
                          margin: 20px 0;
                          background: none;
                          height: 0;
                        }
                        
                        .notes-editor .ProseMirror hr.horizontal-rule {
                          border-top: 3px solid #d1d5db;
                          margin: 24px 0;
                        }
                      `}</style>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button
                      onClick={handleSave}
                      disabled={
                        createNoteMutation.isPending ||
                        updateNoteMutation.isPending
                      }
                      className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {createNoteMutation.isPending ||
                      updateNoteMutation.isPending
                        ? "Saving..."
                        : "Save Note"}
                    </Button>
                    <Button variant="outline" onClick={resetEditor}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16">
                  <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Manual Note Editor
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                    Create new notes or select an existing note to edit
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
