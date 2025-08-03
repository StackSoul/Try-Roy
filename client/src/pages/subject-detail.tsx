import { useState, useCallback, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  MessageSquare,
  Brain,
  FileText,
  Lightbulb,
  FileX2,
  Trash2,
  BookOpen,
  Target,
  Zap,
  X,
  Eye,
  FileUp,
  Type,
  Copy,
  Check,
} from "lucide-react";
import QuizComponent from "@/components/QuizComponent";
import ManualNotesComponent from "@/components/ManualNotesComponent";
import { DocumentProcessingStatus } from "@/components/DocumentProcessingStatus";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useDropzone } from "react-dropzone";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { useSaveContent } from "@/hooks/useSaveContent";
import {
  type Document as DocumentType,
  type Subject as SubjectType,
} from "@shared/schema";

interface Subject {
  id: number;
  saiId: number;
  userId: number;
  name: string;
  description: string | null;
  createdAt: string;
}

interface Document {
  id: number;
  subjectId: number;
  userId: number;
  filename: string;
  originalName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  processingStatus: string;
  createdAt: string;
}

interface QuizResult {
  title: string;
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
  }>;
  totalQuestions: number;
}

interface FlashCardSet {
  title: string;
  cards: Array<{
    front: string;
    back: string;
    category: string;
  }>;
  totalCards: number;
}



interface Transcription {
  id: number;
  userId: number;
  filename: string;
  originalText: string;
  duration: number;
  createdAt: string;
  sourceType: string;
}

export default function SubjectDetailPage() {
  // Enhanced duration formatting function to handle chunked files correctly
  const formatDuration = (seconds: number) => {
    // Handle edge cases for invalid or missing duration
    if (!seconds || isNaN(seconds) || seconds <= 0) {
      return '0:00';
    }
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Try both route patterns
  const [match1, params1] = useRoute(
    "/learning-platform/sais/:saiId/subjects/:subjectId",
  );
  const [match2, params2] = useRoute("/subject/:subjectId");

  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadMethod, setUploadMethod] = useState<"file" | "text" | "import">("file");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [pastedText, setPastedText] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [selectedTranscriptionIds, setSelectedTranscriptionIds] = useState<number[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const saveContentMutation = useSaveContent();

  // Carousel state for flashcards
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
  
  // Knowledge base summary state
  const [knowledgeSummary, setKnowledgeSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Ref for auto-scrolling chat
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Get subjectId from either route pattern
  const params = params1 || params2;
  const subjectId = params?.subjectId ? parseInt(params.subjectId) : null;
  const saiId = params1?.saiId ? parseInt(params1.saiId) : null;

  // Auto-scroll to bottom when chat history changes
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  // Fetch subject details
  const { data: subjectData, isLoading: subjectLoading } = useQuery<{
    subject: Subject;
  }>({
    queryKey: ["/api/subjects", subjectId],
    enabled: !!subjectId,
  });

  // Fetch documents for this subject
  const { data: documentsData, isLoading: documentsLoading } = useQuery<{
    documents: Document[];
  }>({
    queryKey: ["/api/subjects", subjectId, "documents"],
    enabled: !!subjectId,
  });

  // Fetch transcriptions for import (only file uploads from "Your Transcribed Files" page)
  const { data: transcriptionsData, isLoading: transcriptionsLoading } = useQuery<{
    transcriptions: Transcription[];
  }>({
    queryKey: ["/api/transcriptions/files"],
    queryFn: async () => {
      const response = await fetch("/api/transcriptions/files", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch transcriptions");
      }
      return response.json();
    },
    enabled: uploadMethod === "import",
  });

  // Fetch generated flashcards
  const { data: flashcardsData, isLoading: flashcardsLoading } =
    useQuery<FlashCardSet>({
      queryKey: ["/api/subjects", subjectId, "generate-flashcards"],
      queryFn: async () => {
        const response = await fetch(
          `/api/subjects/${subjectId}/generate-flashcards`,
          {
            credentials: "include",
          },
        );
        if (!response.ok) {
          if (response.status === 404) {
            return null; // No flashcards generated yet
          }
          throw new Error("Failed to fetch flashcards");
        }
        return response.json();
      },
      enabled: !!subjectId,
      retry: false,
    });

  // Fetch generated quiz
  const { data: quizData, isLoading: quizLoading } = useQuery<QuizResult>({
    queryKey: ["/api/subjects", subjectId, "generate-quiz"],
    queryFn: async () => {
      const response = await fetch(`/api/subjects/${subjectId}/generate-quiz`, {
        credentials: "include",
      });
      if (!response.ok) {
        if (response.status === 404) {
          return null; // No quiz generated yet
        }
        throw new Error("Failed to fetch quiz");
      }
      return response.json();
    },
    enabled: !!subjectId,
    retry: false,
  });



  // Generate flashcards mutation
  const generateFlashcardsMutation = useMutation<
    FlashCardSet,
    Error,
    { numberOfCards?: number }
  >({
    mutationFn: async (data: { numberOfCards?: number } = {}) => {
      return await apiRequest(`/api/subjects/${subjectId}/generate-flashcards`, {
        method: "POST",
        body: JSON.stringify(data)
      }) as FlashCardSet;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "generate-flashcards"],
      });

      // Navigate to first new flashcard if adding more
      const wasAddingMore = flashcardsData && flashcardsData.totalCards > 0;

      // Auto-save flashcards to content library
      saveContentMutation.mutate({
        subjectId: subjectId!,
        contentType: "flashcards",
        title: data.title,
        content: data,
        metadata: {
          totalCards: data.totalCards,
          generatedAt: new Date().toISOString(),
          isAddedContent: wasAddingMore,
          previousCardCount: wasAddingMore
            ? flashcardsData?.totalCards || 0
            : 0,
          newCardsAdded: wasAddingMore
            ? data.totalCards - (flashcardsData?.totalCards || 0)
            : data.totalCards,
        },
        updateExisting: wasAddingMore, // Update existing content when adding more flashcards
      });

      if (wasAddingMore) {
        setTimeout(() => {
          setFlashcardIndex(flashcardsData.totalCards); // Start from first new card
          setFlippedCards(new Set());
        }, 100);
        toast({
          title: "More Flashcards Added!",
          description: `${data.totalCards - flashcardsData.totalCards} new flashcards added (${data.totalCards} total)`,
        });
      } else {
        toast({
          title: "Flashcards generated successfully",
          description: `Created ${data.totalCards} flashcards based on your documents.`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error generating flashcards",
        description:
          error.message || "Failed to generate flashcards. Please try again.",
        variant: "destructive",
      });
    },
  });



  // Generate knowledge base summary
  const generateKnowledgeSummary = useCallback(async () => {
    if (!documentsData?.documents || documentsData.documents.length === 0) {
      setKnowledgeSummary("No documents uploaded yet. Upload documents to generate a knowledge base summary.");
      return;
    }

    setSummaryLoading(true);
    try {
      const response = await fetch(`/api/subjects/${subjectId}/knowledge-summary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          documentIds: documentsData.documents.map(doc => doc.id)
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate knowledge summary');
      }

      const data = await response.json();
      setKnowledgeSummary(data.summary);
    } catch (error) {
      console.error('Error generating knowledge summary:', error);
      setKnowledgeSummary("Unable to generate summary at this time. Please try again later.");
    } finally {
      setSummaryLoading(false);
    }
  }, [subjectId, documentsData?.documents]);

  // Generate summary when documents change
  useEffect(() => {
    if (documentsData?.documents && documentsData.documents.length > 0 && !knowledgeSummary && !summaryLoading) {
      generateKnowledgeSummary();
    }
  }, [documentsData?.documents, knowledgeSummary, summaryLoading, generateKnowledgeSummary]);

  // Handler functions

  const handleGenerateFlashcards = () => {
    // Check if documents exist before generating flashcards
    if (!documentsData?.documents || documentsData.documents.length === 0) {
      toast({
        title: "No documents found",
        description:
          "Please upload documents to the Knowledge Base first before generating flashcards.",
        variant: "destructive",
      });
      return;
    }

    const currentFlashcardCount = flashcardsData?.totalCards || 0;
    generateFlashcardsMutation.mutate({ numberOfCards: 10 });

    // After mutation succeeds, set index to first new flashcard
    setTimeout(() => {
      if (flashcardsData && flashcardsData.totalCards > currentFlashcardCount) {
        setFlashcardIndex(currentFlashcardCount); // Start from first new card
        setFlippedCards(new Set());
      }
    }, 100);
  };



  // Flashcard navigation handlers
  const handleFlashcardPrev = () => {
    if (flashcardsData && flashcardIndex > 0) {
      setFlashcardIndex(flashcardIndex - 1);
    }
  };

  const handleFlashcardNext = () => {
    if (flashcardsData && flashcardIndex < flashcardsData.cards.length - 1) {
      setFlashcardIndex(flashcardIndex + 1);
    }
  };

  const handleFlashcardFlip = (index: number) => {
    const newFlipped = new Set(flippedCards);
    if (newFlipped.has(index)) {
      newFlipped.delete(index);
    } else {
      newFlipped.add(index);
    }
    setFlippedCards(newFlipped);
  };



  // Upload document mutation
  const uploadDocumentMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      return fetch(`/api/subjects/${subjectId}/documents`, {
        method: "POST",
        body: formData,
      }).then((res) => res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "documents"],
      });
      toast({
        title: "File uploaded successfully",
        description: "Your document has been added to the Knowledge Base.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error uploading file",
        description: error.message || "Failed to upload file",
        variant: "destructive",
      });
    },
  });

  // Upload text mutation
  const uploadTextMutation = useMutation({
    mutationFn: async (data: { title: string; content: string }) => {
      return apiRequest(`/api/subjects/${subjectId}/documents/text`, {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "documents"],
      });
      toast({
        title: "Content uploaded successfully",
        description: "Your content has been added to the Knowledge Base.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error uploading content",
        description:
          error.message || "Failed to upload content. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Import transcriptions mutation
  const importTranscriptionsMutation = useMutation({
    mutationFn: async (transcriptionIds: number[]) => {
      return apiRequest(`/api/subjects/${subjectId}/documents/import`, {
        method: "POST",
        body: JSON.stringify({ transcriptionIds })
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "documents"],
      });
      toast({
        title: "Transcriptions imported successfully",
        description: `${data.imported} transcription(s) imported to Knowledge Base.`,
      });
      setSelectedTranscriptionIds([]);
    },
    onError: (error: any) => {
      toast({
        title: "Error importing transcriptions",
        description:
          error.message || "Failed to import transcriptions. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete document mutation
  const deleteDocumentMutation = useMutation({
    mutationFn: async (documentId: number) => {
      return apiRequest(`/api/documents/${documentId}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/subjects", subjectId, "documents"],
      });
      toast({
        title: "Document deleted successfully",
        description: "The document has been removed from your subject.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting document",
        description:
          error.message || "Failed to delete document. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Dropzone configuration
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      acceptedFiles.forEach((file) => {
        uploadDocumentMutation.mutate(file);
      });
    },
    [uploadDocumentMutation],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      // Document formats
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "text/html": [".html"],

      // Presentation formats
      "application/vnd.ms-powerpoint": [".ppt"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],

      // Spreadsheet formats
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "text/csv": [".csv"],

      // E-book formats
      "application/epub+zip": [".epub"],

      // Apple formats
      "application/vnd.apple.pages": [".pages"],

      // Image formats (OCR support)
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/heic": [".heic"],
    },
    maxSize: 15 * 1024 * 1024, // 15MB for multimedia files
  });

  // Chat with AI mutation
  const chatMutation = useMutation({
    mutationFn: async (data: {
      message: string;
      conversationHistory: Array<{
        role: "user" | "assistant";
        content: string;
      }>;
    }) => {
      const response = await fetch(`/api/subjects/${subjectId}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ 
            message: `Request failed (HTTP ${response.status})`,
            suggestion: "Please try again or contact support if the problem persists"
          }));
        
        // Create more informative error message
        let displayMessage = errorData.message || `HTTP ${response.status}`;
        if (errorData.suggestion) {
          displayMessage += `\n\nSuggestion: ${errorData.suggestion}`;
        }
        
        throw new Error(displayMessage);
      }

      const result = await response.json();
      console.log("Raw fetch response:", result);
      return result;
    },
    onError: (error: any) => {
      toast({
        title: "Error sending message",
        description:
          error.message || "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!chatMessage.trim() || chatMutation.isPending) return;

    // Check if the message is requesting educational content generation and no documents exist
    const isEducationalRequest =
      chatMessage.toLowerCase().includes("quiz") ||
      chatMessage.toLowerCase().includes("flashcard") ||
      chatMessage.toLowerCase().includes("note") ||
      chatMessage.toLowerCase().includes("generate");

    if (
      isEducationalRequest &&
      (!documentsData?.documents || documentsData.documents.length === 0)
    ) {
      toast({
        title: "No documents found",
        description:
          "Please upload documents to the Knowledge Base first before requesting educational content generation.",
        variant: "destructive",
      });
      return;
    }

    const userMessage = { role: "user" as const, content: chatMessage };
    const currentMessage = chatMessage;
    const currentHistory = chatHistory;

    // Add user message immediately and clear input
    setChatHistory((prev) => [...prev, userMessage]);
    setChatMessage("");

    // Send to AI in the background
    chatMutation.mutate(
      {
        message: currentMessage,
        conversationHistory: currentHistory,
      },
      {
        onSuccess: (response) => {
          console.log("AI Response received:", response);
          console.log("Response keys:", Object.keys(response || {}));
          console.log("Response.response:", response?.response);

          // Extract the AI response text
          const responseText = response?.response;
          if (
            responseText &&
            typeof responseText === "string" &&
            responseText.trim().length > 0
          ) {
            const aiResponse = {
              role: "assistant" as const,
              content: responseText,
            };
            setChatHistory((prev) => [...prev, aiResponse]);

            // Handle educational content generation
            if (response?.actionType && response?.actionType !== "chat") {
              let successMessage = "";
              let tabToHighlight = "";

              switch (response.actionType) {
                case "quiz":
                  successMessage =
                    "Quiz generated successfully! Check the Quizzes tab to take it.";
                  tabToHighlight = "Quizzes";
                  // Invalidate quiz cache to refresh data
                  queryClient.invalidateQueries({
                    queryKey: ["/api/subjects", subjectId, "generate-quiz"],
                  });
                  break;
                case "flashcards":
                  successMessage =
                    "Flashcards created successfully! Check the Flashcards tab to review them.";
                  tabToHighlight = "Flashcards";
                  // Invalidate flashcards cache to refresh data
                  queryClient.invalidateQueries({
                    queryKey: [
                      "/api/subjects",
                      subjectId,
                      "generate-flashcards",
                    ],
                  });
                  break;

              }

              if (successMessage) {
                toast({
                  title: "Educational Content Generated",
                  description: `${successMessage}`,
                });
              }
            }
          } else {
            console.error("Invalid AI response format:", response);
            console.error(
              "Expected string response, got:",
              typeof responseText,
              responseText,
            );
            // Don't remove user message for invalid response format
            toast({
              title: "AI Response Error",
              description: "Received invalid response format from AI",
              variant: "destructive",
            });
          }
        },
        onError: (error) => {
          console.error("Chat error:", error);
          // Remove user message if there was an error sending
          setChatHistory(currentHistory);
          setChatMessage(currentMessage);
        },
      },
    );
  };

  const handleStartNewChat = () => {
    setChatHistory([]);
    setChatMessage("");
    toast({
      title: "New chat started",
      description: "Chat history cleared. You can start a fresh conversation.",
    });
  };

  const handleDeleteDocument = (documentId: number) => {
    if (
      confirm(
        "Are you sure you want to delete this document? This action cannot be undone.",
      )
    ) {
      deleteDocumentMutation.mutate(documentId);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Modal dropzone configuration
  const modalDropzone = useDropzone({
    onDrop: (acceptedFiles: File[]) => {
      const documents = documentsData?.documents || [];
      const currentFileCount = documents.length;
      const currentSelectionCount = selectedFiles.length;
      const maxFiles = 10;
      
      // Check if adding these files would exceed the limit
      const totalAfterAdd = currentFileCount + currentSelectionCount + acceptedFiles.length;
      const availableSlots = maxFiles - currentFileCount - currentSelectionCount;
      
      if (availableSlots <= 0) {
        toast({
          title: "File limit reached",
          description: `This subject already has the maximum of ${maxFiles} files. Delete some files to upload new ones.`,
          variant: "destructive",
        });
        return;
      }
      
      if (acceptedFiles.length > availableSlots) {
        toast({
          title: "Too many files selected",
          description: `You can only add ${availableSlots} more file(s) to this subject (${currentFileCount + currentSelectionCount}/${maxFiles} files).`,
          variant: "destructive",
        });
        return;
      }

      // Validate file size limits
      const validFiles: File[] = [];
      const rejectedFiles: File[] = [];

      acceptedFiles.forEach((file) => {
        const isImage = file.type.startsWith('image/');
        const maxSize = isImage ? 15 * 1024 * 1024 : 15 * 1024 * 1024; // 15MB for all files
        
        if (file.size > maxSize) {
          rejectedFiles.push(file);
          const limitText = "15MB";
          toast({
            title: "File too large",
            description: `File "${file.name}" exceeds the ${limitText} limit for ${isImage ? 'images' : 'documents'}. Please choose a smaller file.`,
            variant: "destructive",
          });
        } else {
          validFiles.push(file);
        }
      });

      // Only add valid files
      if (validFiles.length > 0) {
        setSelectedFiles((prev) => [...prev, ...validFiles]);
        setUploadMethod("file");
      }
    },
    onDropRejected: (rejectedFiles) => {
      rejectedFiles.forEach((rejectedFile) => {
        const errors = rejectedFile.errors;
        errors.forEach((error) => {
          if (error.code === 'file-too-large') {
            const isImage = rejectedFile.file.type.startsWith('image/');
            const limitText = "15MB";
            toast({
              title: "File too large",
              description: `File "${rejectedFile.file.name}" exceeds the ${limitText} limit for ${isImage ? 'images' : 'documents'}. Please choose a smaller file.`,
              variant: "destructive",
            });
          } else if (error.code === 'file-invalid-type') {
            toast({
              title: "Invalid file type",
              description: `File "${rejectedFile.file.name}" is not a supported format.`,
              variant: "destructive",
            });
          }
        });
      });
    },
    accept: {
      // Document formats
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
      "text/html": [".html"],

      // Presentation formats
      "application/vnd.ms-powerpoint": [".ppt"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],

      // Spreadsheet formats
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "text/csv": [".csv"],

      // E-book formats
      "application/epub+zip": [".epub"],

      // Apple formats
      "application/vnd.apple.pages": [".pages"],

      // Image formats (OCR support)
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/heic": [".heic"],
    },
    maxSize: 15 * 1024 * 1024, // 15MB to match UI text
    multiple: true,
  });

  // Handle upload submission
  const handleUploadSubmit = async () => {
    try {
      // Check file limit before any upload
      const documents = documentsData?.documents || [];
      const maxFiles = 10;
      const currentFileCount = documents.length;
      
      if (currentFileCount >= maxFiles) {
        toast({
          title: "File limit reached",
          description: `This subject already has the maximum of ${maxFiles} files. Delete some files to upload new ones.`,
          variant: "destructive",
        });
        return;
      }

      if (uploadMethod === "file" && selectedFiles.length > 0) {
        const availableSlots = maxFiles - currentFileCount;
        if (selectedFiles.length > availableSlots) {
          toast({
            title: "Too many files selected",
            description: `You can only upload ${availableSlots} more file(s) to this subject (${currentFileCount}/${maxFiles} files).`,
            variant: "destructive",
          });
          return;
        }

        for (const file of selectedFiles) {
          await uploadDocumentMutation.mutateAsync(file);
        }
        // Reset modal state after all files are uploaded
        setSelectedFiles([]);
        setShowUploadModal(false);
      } else if (
        uploadMethod === "text" &&
        textTitle.trim() &&
        pastedText.trim()
      ) {
        await uploadTextMutation.mutateAsync({
          title: textTitle.trim(),
          content: pastedText.trim(),
        });
        // Reset form state
        setTextTitle("");
        setPastedText("");
        setShowUploadModal(false);
      } else if (uploadMethod === "import" && selectedTranscriptionIds.length > 0) {
        const availableSlots = maxFiles - currentFileCount;
        if (selectedTranscriptionIds.length > availableSlots) {
          toast({
            title: "Too many files selected",
            description: `You can only import ${availableSlots} more file(s) to this subject (${currentFileCount}/${maxFiles} files).`,
            variant: "destructive",
          });
          return;
        }

        await importTranscriptionsMutation.mutateAsync(selectedTranscriptionIds);
        setShowUploadModal(false);
      }
    } catch (error) {
      console.error("Upload error:", error);
    }
  };

  // Function to remove a file from selection
  const removeFile = (indexToRemove: number) => {
    setSelectedFiles((prev) =>
      prev.filter((_, index) => index !== indexToRemove),
    );
  };

  // Function to clear all selected files
  const clearAllFiles = () => {
    setSelectedFiles([]);
  };

  // Function to reset upload form
  const resetUploadForm = () => {
    setSelectedFiles([]);
    setTextTitle("");
    setPastedText("");
    setSelectedTranscriptionIds([]);
    setUploadMethod("file");
  };

  // Check if upload can be submitted - calculate based on documents data
  const documentsForLimit = documentsData?.documents || [];
  const maxFiles = 10;
  const currentFileCount = documentsForLimit.length;
  const hasAvailableSlots = currentFileCount < maxFiles;
  
  const canSubmit =
    hasAvailableSlots && (
      (uploadMethod === "file" && selectedFiles.length > 0) ||
      (uploadMethod === "text" && textTitle.trim() && pastedText.trim()) ||
      (uploadMethod === "import" && selectedTranscriptionIds.length > 0)
    );

  if (subjectLoading || documentsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="animate-pulse">
            {/* Header Skeleton */}
            <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-6 bg-gray-200 rounded w-32"></div>
                  <div className="w-px h-8 bg-gray-200"></div>
                  <div className="h-8 bg-gray-200 rounded w-48"></div>
                </div>
                <div className="h-12 bg-gray-200 rounded-lg w-40"></div>
              </div>
            </div>

            {/* Two Column Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="h-[600px] bg-white rounded-xl shadow-lg animate-shimmer"></div>
              </div>
              <div className="space-y-6">
                <div className="h-[400px] bg-white rounded-xl shadow-lg animate-shimmer"></div>
                <div className="h-[200px] bg-white rounded-xl shadow-lg animate-shimmer"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const subject = subjectData?.subject;
  const documents = documentsData?.documents || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col">
      <Header />
      {/* Page Header */}
      <div className="relative bg-white border-b border-gray-200 shadow-xl overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-indigo-600/5"></div>
        <div className="relative max-w-7xl mx-auto px-4 py-4 sm:py-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-6 animate-slide-in-left">
              <Link href="/learning-platform">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2 border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300 transition-all duration-300"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Learning Platform
                </Button>
              </Link>
              <div className="w-px h-10 bg-gradient-to-b from-blue-200 to-purple-200"></div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent flex items-center gap-3">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                    <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  </div>
                  <span className="truncate">{subject?.name}</span>
                </h1>
                {subject?.description && (
                  <p className="text-gray-600 mt-2 text-base sm:text-lg">
                    {subject?.description}
                  </p>
                )}
              </div>
            </div>

            {/* Upload Button */}
            <div className="animate-slide-in-right w-full lg:w-auto">
              <Button
                size="lg"
                onClick={() => setShowUploadModal(true)}
                className="w-full lg:w-auto bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 px-6 sm:px-8 py-3 text-base sm:text-lg font-medium"
              >
                <Upload className="h-4 w-4 sm:h-5 sm:w-5 mr-2 sm:mr-3" />
                <span className="hidden sm:inline">Upload Knowledge</span>
                <span className="sm:hidden">Upload</span>
                <div className="absolute inset-0 bg-white/20 rounded-lg opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              </Button>
            </div>
          </div>
        </div>

        {/* Floating Background Elements */}
        <div className="absolute top-4 right-20 w-16 h-16 bg-blue-400/10 rounded-full animate-float"></div>
        <div className="absolute bottom-4 left-1/4 w-12 h-12 bg-purple-400/10 rounded-full animate-float-delay"></div>
      </div>
      {/* Main Content - Two Column Layout */}
      <div className="flex flex-1 w-full h-full py-4 sm:py-8">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-8 w-full h-full min-h-[calc(100vh-100px)] px-4 sm:px-6">
          {/* Left Side - AI Chat */}
          <div className="flex flex-col animate-slide-up h-full">
            <Card className="flex flex-col shadow-2xl border-0 bg-white/90 backdrop-blur-md hover:shadow-3xl transition-all duration-500 h-full min-h-[400px] xl:min-h-[calc(100vh-100px)] max-h-[600px] xl:max-h-[calc(100vh-100px)] rounded-lg overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white relative overflow-hidden rounded-t-lg">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 animate-pulse"></div>
                <div className="relative">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold">
                    <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <Brain className="h-5 w-5" />
                    </div>
                    AI Chat Assistant
                  </CardTitle>
                  <CardDescription className="text-blue-100 text-base mt-2">
                    Ask questions about your uploaded documents and get
                    intelligent insights
                  </CardDescription>
                </div>

                {/* Animated Background Elements */}
                <div className="absolute top-2 right-4 w-6 h-6 bg-white/10 rounded-full animate-bounce"></div>
                <div className="absolute bottom-2 left-8 w-4 h-4 bg-white/15 rounded-full animate-pulse"></div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-6 overflow-hidden">
                {/* Chat History */}
                <div
                  ref={chatContainerRef}
                  className="flex-1 overflow-y-auto border-2 border-gradient-to-r from-blue-100 to-purple-100 rounded-xl p-4 bg-gradient-to-br from-gray-50 to-blue-50/30 mb-4 min-h-0 backdrop-blur-sm scroll-smooth"
                  style={{ maxHeight: "calc(100vh - 250px)" }}
                >
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-12 animate-fade-in">
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-20 h-20 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full animate-pulse"></div>
                        </div>
                        <MessageSquare className="h-16 w-16 text-blue-500 mx-auto mb-6 relative animate-bounce" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        Ready to Chat!
                      </h3>
                      <p className="text-gray-600 mb-4">
                        Start a conversation by asking a question about your
                        documents
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 mt-4">
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                          "Summarize key points"
                        </span>
                        <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                          "What are main topics?"
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {chatHistory.map((message, index) => (
                        <div
                          key={index}
                          className={`flex ${message.role === "user" ? "justify-end" : "justify-start"} animate-slide-up`}
                          style={{ animationDelay: `${index * 100}ms` }}
                        >
                          <div
                            className={`max-w-[85%] p-4 rounded-2xl shadow-lg transition-all duration-300 hover:shadow-xl ${
                              message.role === "user"
                                ? "bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 text-white transform hover:scale-105"
                                : "bg-white border-2 border-gray-100 text-gray-900 hover:border-blue-200"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                  message.role === "user"
                                    ? "bg-white/20 text-white"
                                    : "bg-gradient-to-r from-blue-500 to-purple-500 text-white"
                                }`}
                              >
                                {message.role === "user" ? "You" : "AI"}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                  {message.content}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      {chatMutation.isPending && (
                        <div className="flex justify-start">
                          <div className="max-w-[85%] p-4 rounded-2xl shadow-lg bg-white border-2 border-gray-100 text-gray-900">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                                AI
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-2 bg-blue-500 rounded-full animate-bounce"></div>
                                  <div
                                    className="h-2 w-2 bg-purple-500 rounded-full animate-bounce"
                                    style={{ animationDelay: "0.1s" }}
                                  ></div>
                                  <div
                                    className="h-2 w-2 bg-indigo-500 rounded-full animate-bounce"
                                    style={{ animationDelay: "0.2s" }}
                                  ></div>
                                  <span className="text-xs text-gray-500 ml-2">
                                    AI is thinking...
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Chat Controls */}
                {chatHistory.length > 0 && (
                  <div className="flex justify-between items-center mb-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleStartNewChat}
                      className="text-gray-600 hover:text-blue-600 border-gray-300 hover:border-blue-300 transition-all duration-300"
                    >
                      Start New Chat
                    </Button>
                    <div className="text-sm text-gray-500">
                      {chatHistory.length} message
                      {chatHistory.length !== 1 ? "s" : ""}
                    </div>
                  </div>
                )}

                {/* Chat Input */}
                <div className="flex gap-2 sm:gap-4">
                  <Input
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Ask a question..."
                    onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                    className="flex-1 h-12 sm:h-14 rounded-xl border-2 border-gray-200 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 transition-all duration-300 bg-white/80 backdrop-blur-sm text-base sm:text-lg"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!chatMessage.trim()}
                    className="px-4 sm:px-8 h-12 sm:h-14 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 hover:from-blue-700 hover:via-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5 sm:mr-2" />
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Side - Educational Tools */}
          <div className="flex flex-col animate-slide-up-delay h-full">
            {/* Educational Tools */}
            <Card className="shadow-2xl border-0 bg-white/90 backdrop-blur-md hover:shadow-3xl transition-all duration-500 h-full min-h-[400px] xl:min-h-[calc(100vh-100px)] max-h-[600px] xl:max-h-[calc(100vh-100px)] rounded-lg overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white relative overflow-hidden rounded-t-lg">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-400/20 to-blue-400/20 animate-pulse"></div>
                <div className="relative">
                  <CardTitle className="flex items-center gap-3 text-xl font-bold">
                    <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <Zap className="h-5 w-5" />
                    </div>
                    Educational Tools
                  </CardTitle>
                  <CardDescription className="text-purple-100 text-base mt-2">
                    Interactive learning tools powered by your documents
                  </CardDescription>
                </div>

                {/* Animated Background Elements */}
                <div className="absolute top-2 right-4 w-6 h-6 bg-white/10 rounded-full animate-pulse"></div>
                <div className="absolute bottom-2 left-8 w-4 h-4 bg-white/15 rounded-full animate-bounce"></div>
              </CardHeader>
              <CardContent className="p-6 flex flex-col overflow-hidden h-full">
                <Tabs
                  defaultValue="overview"
                  className="w-full h-full flex flex-col"
                >
                  <TabsList className="grid w-full grid-cols-5 mb-6 bg-gradient-to-r from-gray-100 to-gray-200 rounded-xl p-1 shadow-inner flex-shrink-0">
                    <TabsTrigger
                      value="overview"
                      className="flex items-center gap-2 rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-gray-600 data-[state=active]:to-gray-800 data-[state=active]:text-white data-[state=active]:shadow-lg"
                    >
                      <Eye className="h-4 w-4" />
                      <span className="hidden sm:inline font-medium">
                        Overview
                      </span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="quizzes"
                      className="flex items-center gap-2 rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white data-[state=active]:shadow-lg"
                    >
                      <Target className="h-4 w-4" />
                      <span className="hidden sm:inline font-medium">
                        Quizzes
                      </span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="flashcards"
                      className="flex items-center gap-2 rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-blue-500 data-[state=active]:text-white data-[state=active]:shadow-lg"
                    >
                      <FileText className="h-4 w-4" />
                      <span className="hidden sm:inline font-medium">
                        Flashcards
                      </span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="notes"
                      className="flex items-center gap-2 rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-yellow-500 data-[state=active]:to-orange-500 data-[state=active]:text-white data-[state=active]:shadow-lg"
                    >
                      <Lightbulb className="h-4 w-4" />
                      <span className="hidden sm:inline font-medium">
                        Notes
                      </span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="knowledge"
                      className="flex items-center gap-2 rounded-lg transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-indigo-500 data-[state=active]:text-white data-[state=active]:shadow-lg"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span className="hidden sm:inline font-medium">
                        Knowledge Base
                      </span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent
                    value="overview"
                    className="flex-1 p-0 border-none"
                  >
                    <div className="max-h-[400px] xl:max-h-[calc(100vh-300px)] overflow-y-auto pb-8">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-4 sm:p-6 border border-blue-200">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-blue-500 flex items-center justify-center">
                              <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                            </div>
                            <h4 className="text-base sm:text-lg font-bold text-gray-900">
                              Documents
                            </h4>
                          </div>
                          <p className="text-2xl sm:text-3xl font-bold text-blue-600">
                            {documents.length}
                          </p>
                          <p className="text-gray-600 text-sm">
                            Total uploaded
                          </p>
                        </div>
                        <div className="bg-gradient-to-br from-purple-50 to-pink-100 rounded-xl p-4 sm:p-6 border border-purple-200">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-500 flex items-center justify-center">
                              <Brain className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                            </div>
                            <h4 className="text-base sm:text-lg font-bold text-gray-900">
                              AI Chats
                            </h4>
                          </div>
                          <p className="text-2xl sm:text-3xl font-bold text-purple-600">
                            {
                              chatHistory.filter((msg) => msg.role === "user")
                                .length
                            }
                          </p>
                          <p className="text-gray-600 text-sm">Your Messages</p>
                        </div>
                      </div>
                      <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl p-4 sm:p-6 border-2 border-gray-200">
                        <h4 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-3">
                          <Eye className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
                          Knowledge Base Summary
                          {summaryLoading && (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                          )}
                        </h4>
                        {summaryLoading ? (
                          <div className="flex items-center gap-3 py-4">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                            <p className="text-gray-600">Analyzing your knowledge base materials...</p>
                          </div>
                        ) : (
                          <>
                            <p className="text-gray-700 leading-relaxed mb-4">
                              {knowledgeSummary || "Upload documents to generate an AI-powered summary of your knowledge base."}
                            </p>
                            {documentsData?.documents && documentsData.documents.length > 0 && (
                              <div className="flex items-center justify-between mt-4">
                                <div className="flex flex-wrap gap-2">
                                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                                    {documentsData.documents.length} Documents
                                  </span>
                                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                                    AI-Generated
                                  </span>
                                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                                    Auto-Updated
                                  </span>
                                </div>
                                <Button
                                  onClick={generateKnowledgeSummary}
                                  disabled={summaryLoading}
                                  variant="outline"
                                  size="sm"
                                  className="text-blue-600 border-blue-300 hover:bg-blue-50"
                                >
                                  Refresh Summary
                                </Button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent
                    value="quizzes"
                    className="flex-1 p-0 border-none"
                  >
                    <div className="max-h-[400px] xl:max-h-[calc(100vh-300px)] overflow-y-auto pb-8">
                      <QuizComponent
                        subjectId={subjectId!}
                        quizData={quizData}
                        documents={documentsData?.documents || []}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent
                    value="flashcards"
                    className="flex-1 p-0 border-none"
                  >
                    <div className="max-h-[400px] xl:max-h-[calc(100vh-300px)] overflow-y-auto pb-8">
                      {flashcardsData ? (
                        <div className="space-y-6 h-full flex flex-col">
                          {/* Header with count */}
                          <div className="flex items-center justify-between mb-6 flex-shrink-0">
                            <div>
                              <h3 className="text-2xl font-bold text-gray-900">
                                {flashcardsData.title}
                              </h3>
                              <p className="text-gray-600 mt-1">
                                {flashcardsData.totalCards} flashcards generated
                                • Card {flashcardIndex + 1} of{" "}
                                {flashcardsData.totalCards}
                              </p>
                            </div>
                            <Button
                              onClick={() => handleGenerateFlashcards()}
                              disabled={
                                generateFlashcardsMutation.isPending ||
                                documents.length === 0
                              }
                              variant="outline"
                              className="border-green-500 text-green-600 hover:bg-green-50"
                            >
                              {generateFlashcardsMutation.isPending
                                ? "Generating..."
                                : "Generate More Cards"}
                            </Button>
                          </div>

                          {/* Carousel Container */}
                          <div className="flex-1 flex flex-col justify-center items-center">
                            {/* Navigation Counter */}
                            <div className="mb-4 text-center space-y-3">
                              <span className="text-sm text-gray-600 bg-gray-100 px-4 py-2 rounded-full">
                                {flashcardsData.totalCards - flashcardIndex - 1}{" "}
                                remaining
                              </span>
                              {/* User Guidance Note */}
                              <div className="p-3 bg-green-50 border border-green-200 rounded-lg max-w-md mx-auto">
                                <p className="text-sm text-green-700 text-center">
                                  🃏 Review all flashcards and use "Generate New
                                  Cards" for additional study materials.
                                </p>
                              </div>
                            </div>

                            {/* Flashcard Display */}
                            <div className="relative w-full max-w-lg mx-auto">
                              <div className="perspective-1000">
                                <div
                                  className={`relative w-full h-80 transition-transform duration-700 transform-style-preserve-3d cursor-pointer ${
                                    flippedCards.has(flashcardIndex)
                                      ? "rotate-y-180"
                                      : ""
                                  }`}
                                  onClick={() =>
                                    handleFlashcardFlip(flashcardIndex)
                                  }
                                >
                                  {/* Front of card */}
                                  <div className="absolute inset-0 w-full h-full backface-hidden bg-gradient-to-br from-green-100 to-blue-100 rounded-xl border-2 border-green-200 p-8 flex flex-col justify-center items-center shadow-xl hover:shadow-2xl transition-shadow">
                                    <div className="text-center">
                                      <h4 className="text-xl font-semibold text-gray-900 mb-4">
                                        Question
                                      </h4>
                                      <p className="text-gray-700 text-lg leading-relaxed">
                                        {
                                          flashcardsData.cards[flashcardIndex]
                                            ?.front
                                        }
                                      </p>
                                    </div>
                                    <div className="absolute bottom-4 right-4 text-sm text-gray-500 bg-white px-3 py-1 rounded-full">
                                      {
                                        flashcardsData.cards[flashcardIndex]
                                          ?.category
                                      }
                                    </div>
                                    <div className="absolute bottom-4 left-4 text-xs text-gray-400">
                                      Click to flip
                                    </div>
                                  </div>

                                  {/* Back of card */}
                                  <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl border-2 border-blue-200 p-8 flex flex-col justify-center items-center shadow-xl">
                                    <div className="text-center">
                                      <h4 className="text-xl font-semibold text-gray-900 mb-4">
                                        Answer
                                      </h4>
                                      <p className="text-gray-700 text-lg leading-relaxed">
                                        {
                                          flashcardsData.cards[flashcardIndex]
                                            ?.back
                                        }
                                      </p>
                                    </div>
                                    <div className="absolute bottom-4 right-4 text-sm text-gray-500 bg-white px-3 py-1 rounded-full">
                                      Card {flashcardIndex + 1}
                                    </div>
                                    <div className="absolute bottom-4 left-4 text-xs text-gray-400">
                                      Click to flip back
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Navigation Controls */}
                            <div className="flex items-center justify-center gap-6 mt-6">
                              <Button
                                onClick={handleFlashcardPrev}
                                disabled={flashcardIndex === 0}
                                variant="outline"
                                size="lg"
                                className="flex items-center gap-2"
                              >
                                <ArrowLeft className="h-5 w-5" />
                                Previous
                              </Button>

                              <div className="text-center">
                                <div className="text-lg font-semibold text-gray-900">
                                  {flashcardIndex + 1} /{" "}
                                  {flashcardsData.totalCards}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {flippedCards.has(flashcardIndex)
                                    ? "Showing answer"
                                    : "Showing question"}
                                </div>
                              </div>

                              <Button
                                onClick={handleFlashcardNext}
                                disabled={
                                  flashcardIndex ===
                                  flashcardsData.totalCards - 1
                                }
                                variant="outline"
                                size="lg"
                                className="flex items-center gap-2"
                              >
                                Next
                                <ArrowRight className="h-5 w-5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : flashcardsLoading ? (
                        <div className="text-center py-12">
                          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
                          <p className="text-gray-600">Loading flashcards...</p>
                        </div>
                      ) : (
                        <div className="text-center py-12 bg-gradient-to-br from-green-50 to-blue-50 rounded-xl border-2 border-green-100">
                          <div className="relative">
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-24 h-24 bg-gradient-to-r from-green-400/20 to-blue-400/20 rounded-full animate-pulse"></div>
                            </div>
                            <FileText className="h-20 w-20 text-green-500 mx-auto mb-6 relative animate-bounce" />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900 mb-3">
                            Smart Flashcards
                          </h3>
                          <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                            Create flashcards from key concepts in your
                            materials
                          </p>
                          <div className="space-y-4">
                            <Button
                              onClick={() => handleGenerateFlashcards()}
                              disabled={
                                generateFlashcardsMutation.isPending ||
                                documents.length === 0
                              }
                              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-8 py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {generateFlashcardsMutation.isPending
                                ? "Generating..."
                                : "Generate Cards"}
                            </Button>
                            <p className="text-sm text-green-600 bg-green-50 px-4 py-2 rounded-lg max-w-md mx-auto">
                              🃏 After reviewing these flashcards, use "Generate
                              New Cards" to create additional study materials
                              from your documents.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="notes" className="flex-1 p-0 border-none">
                    <div className="max-h-[400px] xl:max-h-[calc(100vh-300px)] overflow-y-auto pb-8">
                      <ManualNotesComponent subjectId={subjectId!} />
                    </div>
                  </TabsContent>

                  <TabsContent
                    value="knowledge"
                    className="flex-1 p-0 border-none"
                  >
                    <div className="max-h-[400px] xl:max-h-[calc(100vh-300px)] overflow-y-auto pb-8">
                      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl border-2 border-purple-100 p-6 h-full flex flex-col">
                        <div className="flex items-center justify-between mb-6 flex-shrink-0">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg">
                              <BookOpen className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-gray-900">
                                Knowledge Base
                              </h3>
                              <p className="text-gray-600">
                                Documents ({documents.length}/10)
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => setShowUploadModal(true)}
                              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                            >
                              <Upload className="h-4 w-4 mr-2" />
                              Upload Files
                            </Button>
                          </div>
                        </div>

                        {documents.length === 0 ? (
                          <div className="text-center py-8 flex-1 flex flex-col justify-center">
                            <div className="relative">
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-16 h-16 bg-gradient-to-r from-purple-200 to-indigo-200 rounded-full animate-pulse"></div>
                              </div>
                              <FileX2 className="h-12 w-12 text-purple-400 mx-auto mb-4 relative" />
                            </div>
                            <h4 className="text-lg font-semibold text-gray-700 mb-2">
                              No documents yet
                            </h4>
                            <p className="text-gray-500">
                              Upload documents to build your knowledge base
                            </p>
                          </div>
                        ) : (
                          <div className="flex-1 overflow-y-auto">
                            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                              {documents.map((document, index) => (
                                <div
                                  key={document.id}
                                  className="flex flex-col p-4 bg-white/80 backdrop-blur-sm border border-purple-200 rounded-xl hover:border-purple-300 hover:bg-purple-50/50 transition-all duration-300 transform hover:scale-[1.02] animate-slide-up"
                                  style={{ animationDelay: `${index * 100}ms` }}
                                >
                                  <div className="flex items-start gap-3 mb-3">
                                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-md flex-shrink-0">
                                      <FileText className="h-5 w-5 text-white" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p
                                        className="font-semibold text-gray-900 text-sm truncate"
                                        title={document.originalName}
                                      >
                                        {document.originalName}
                                      </p>
                                      <p className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                                        <span className="w-1.5 h-1.5 bg-purple-400 rounded-full"></span>
                                        {formatFileSize(document.fileSize)}
                                      </p>
                                      <p className="text-xs text-gray-400 mt-1">
                                        {new Date(
                                          document.createdAt,
                                        ).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Processing Status for documents */}
                                  {document.processingStatus ===
                                    "processing" && (
                                    <div className="mb-3">
                                      <DocumentProcessingStatus
                                        documentId={document.id}
                                        filename={document.originalName}
                                        onProcessingComplete={() => {
                                          queryClient.invalidateQueries({
                                            queryKey: [
                                              "/api/subjects",
                                              subjectId,
                                              "documents",
                                            ],
                                          });
                                        }}
                                      />
                                    </div>
                                  )}

                                  <div className="flex justify-end">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        handleDeleteDocument(document.id)
                                      }
                                      className="text-red-500 hover:text-red-700 hover:bg-red-50 hover:shadow-lg p-2 rounded-lg transition-all duration-300 transform hover:scale-110"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      {/* Footer */}
      <div className="mt-8">
        <Footer />
      </div>
      {/* Upload Modal */}
      <Dialog
        open={showUploadModal}
        onOpenChange={(open) => {
          setShowUploadModal(open);
          if (!open) {
            resetUploadForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-[600px] bg-gray-900 text-white border-gray-700 max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">
              Upload Knowledge
            </DialogTitle>
            <div className="flex items-center gap-2 mt-2 text-sm text-gray-300">
              <FileText className="h-4 w-4" />
              <span>Files: {documents.length}/10</span>
              {documents.length >= 10 && (
                <span className="px-2 py-1 bg-red-600/20 text-red-300 rounded-full text-xs font-medium">
                  Limit Reached
                </span>
              )}
            </div>
          </DialogHeader>

          <div className="space-y-6">
            {/* Upload Methods */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setUploadMethod("file")}
                className={`flex-1 py-3 border transition-all duration-200 ${
                  uploadMethod === "file"
                    ? "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
                    : "bg-blue-600/20 border-blue-500 text-blue-300 hover:bg-blue-600/30"
                }`}
              >
                <FileUp className="h-4 w-4 mr-2" />
                <div className="flex flex-col items-center">
                  <span>Files</span>
                  <span className="text-xs opacity-75">({10 - documents.length} left)</span>
                </div>
              </Button>

              <Button
                variant="outline"
                onClick={() => setUploadMethod("text")}
                className={`flex-1 py-3 border transition-all duration-200 ${
                  uploadMethod === "text"
                    ? "bg-purple-600 border-purple-600 text-white hover:bg-purple-700"
                    : "bg-purple-600/20 border-purple-500 text-purple-300 hover:bg-purple-600/30"
                }`}
              >
                <Type className="h-4 w-4 mr-2" />
                <div className="flex flex-col items-center">
                  <span>Paste Text</span>
                  <span className="text-xs opacity-75">({10 - documents.length} left)</span>
                </div>
              </Button>

              <Button
                variant="outline"
                onClick={() => setUploadMethod("import")}
                className={`flex-1 py-3 border transition-all duration-200 ${
                  uploadMethod === "import"
                    ? "bg-green-600 border-green-600 text-white hover:bg-green-700"
                    : "bg-green-600/20 border-green-500 text-green-300 hover:bg-green-600/30"
                }`}
              >
                <FileText className="h-4 w-4 mr-2" />
                <div className="flex flex-col items-center">
                  <span>Import Transcriptions</span>
                  <span className="text-xs opacity-75">({10 - documents.length} left)</span>
                </div>
              </Button>
            </div>

            {/* Upload Content */}
            {uploadMethod === "file" && (
              <div className="space-y-6">
                {/* Upload Limits & Guidelines */}
                <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">i</span>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div>
                        <h4 className="text-blue-300 font-semibold mb-2">File Upload Guidelines</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-blue-100">
                          <div>
                            <p className="font-medium text-blue-200">📁 Files per Subject:</p>
                            <p className="flex items-center gap-2">
                              <span>Maximum 10 files</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                documents.length >= 10 
                                  ? 'bg-red-600/20 text-red-300' 
                                  : documents.length >= 8 
                                  ? 'bg-yellow-600/20 text-yellow-300'
                                  : 'bg-green-600/20 text-green-300'
                              }`}>
                                {documents.length}/10
                              </span>
                            </p>
                          </div>
                          <div>
                            <p className="font-medium text-blue-200">⚡ Processing:</p>
                            <p>AI-powered OCR & text extraction</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="border-t border-blue-500/20 pt-3">
                        <h5 className="text-blue-200 font-medium mb-2">Size Limits by Format:</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-blue-100">
                          <div className="space-y-1">
                            <p><span className="text-blue-300">📄 Documents:</span> 15MB max</p>
                            <p className="text-blue-200/70">PDF, DOCX, PPTX, TXT, MD, HTML, EPUB</p>
                          </div>
                          <div className="space-y-1">
                            <p><span className="text-blue-300">🖼️ Images (OCR):</span> 15MB max</p>
                            <p className="text-blue-200/70">PNG, JPG, JPEG, WebP, HEIC, GIF</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="border-t border-blue-500/20 pt-3">
                        <h5 className="text-blue-200 font-medium mb-2">💡 Pro Tips:</h5>
                        <div className="text-xs text-blue-100 space-y-1">
                          <p>• Each subject limited to 10 files for optimal performance</p>
                          <p>• Upload multiple files at once for batch processing</p>
                          <p>• Images are processed with AI OCR for text extraction</p>
                          <p>• All formats support AI chat, quiz & flashcard generation</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* File Limit Warning */}
                {documents.length >= 8 && (
                  <div className={`p-3 rounded-lg border ${
                    documents.length >= 10 
                      ? 'bg-red-900/20 border-red-500/30' 
                      : 'bg-yellow-900/20 border-yellow-500/30'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        documents.length >= 10 
                          ? 'bg-red-500' 
                          : 'bg-yellow-500'
                      }`}>
                        <span className="text-white text-xs font-bold">!</span>
                      </div>
                      <div className="text-sm">
                        {documents.length >= 10 ? (
                          <div>
                            <p className="text-red-300 font-medium">File limit reached</p>
                            <p className="text-red-200 text-xs mt-1">
                              Delete some files to upload new ones. Each subject can have a maximum of 10 files.
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="text-yellow-300 font-medium">Approaching file limit</p>
                            <p className="text-yellow-200 text-xs mt-1">
                              You can upload {10 - documents.length} more file(s) to this subject.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Upload Dropzone */}
                <div
                  {...modalDropzone.getRootProps()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    documents.length >= 10
                      ? 'border-gray-600 bg-gray-800/30 cursor-not-allowed opacity-50'
                      : 'border-blue-400 bg-gray-800/50 cursor-pointer hover:border-blue-300'
                  }`}
                >
                  <input {...modalDropzone.getInputProps()} disabled={documents.length >= 10} />
                  <Upload className={`h-12 w-12 mx-auto mb-4 ${
                    documents.length >= 10 ? 'text-gray-500' : 'text-blue-400'
                  }`} />
                  <h3 className={`text-lg font-semibold mb-2 ${
                    documents.length >= 10 ? 'text-gray-500' : 'text-white'
                  }`}>
                    {documents.length >= 10 
                      ? 'File limit reached (10/10)' 
                      : 'Drag & drop files here, or browse'
                    }
                  </h3>
                  <p className={`mb-2 ${
                    documents.length >= 10 ? 'text-gray-600' : 'text-gray-400'
                  }`}>
                    {documents.length >= 10 
                      ? 'Delete some files to upload new ones'
                      : 'All document and image formats supported with intelligent processing'
                    }
                  </p>
                  <p className={`text-xs ${
                    documents.length >= 10 ? 'text-gray-600' : 'text-gray-500'
                  }`}>
                    {documents.length >= 10 
                      ? `Maximum 10 files per subject • ${documents.length}/10 files used`
                      : `15MB limit per file • ${10 - documents.length} slots available • Mobile: tap browse above`
                    }
                  </p>
                </div>
                
                {selectedFiles.length > 0 && (
                  <div className="mt-4 p-3 bg-blue-900/30 rounded-lg border border-blue-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-blue-300 text-sm font-medium">
                        {selectedFiles.length} file(s) selected
                      </p>
                      {(documents.length + selectedFiles.length) > 10 && (
                        <span className="px-2 py-1 bg-red-600/20 text-red-300 rounded-full text-xs font-medium">
                          Exceeds limit ({documents.length + selectedFiles.length}/10)
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {selectedFiles.map((file, index) => (
                        <div
                          key={index}
                          className="text-blue-200 text-xs flex justify-between items-center bg-blue-800/30 rounded px-2 py-1"
                        >
                          <div className="flex flex-col min-w-0 flex-1">
                            <span className="truncate">{file.name}</span>
                            <span className="text-blue-300">
                              {(file.size / 1024 / 1024).toFixed(1)}MB
                            </span>
                          </div>
                          <Button
                            onClick={() => removeFile(index)}
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-red-400 hover:text-red-300 hover:bg-red-900/20 ml-2"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-blue-700/50 flex justify-between items-center">
                      <p className="text-blue-300 text-xs">
                        {(documents.length + selectedFiles.length) <= 10 
                          ? `${10 - documents.length - selectedFiles.length} more file(s) can be added`
                          : `Remove ${(documents.length + selectedFiles.length) - 10} file(s) to stay within limit`
                        }
                      </p>
                      <Button
                        onClick={clearAllFiles}
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 text-xs"
                      >
                        Clear All
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {uploadMethod === "text" && (
              <div className="space-y-4">
                {/* File Limit Warning for Text Upload */}
                {documents.length >= 10 ? (
                  <div className="p-3 rounded-lg border bg-red-900/20 border-red-500/30">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-white text-xs font-bold">!</span>
                      </div>
                      <div className="text-sm">
                        <p className="text-red-300 font-medium">Cannot create text document</p>
                        <p className="text-red-200 text-xs mt-1">
                          This subject has reached the 10-file limit. Delete some files to add new text documents.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : documents.length >= 8 && (
                  <div className="p-3 rounded-lg border bg-yellow-900/20 border-yellow-500/30">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-yellow-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-white text-xs font-bold">!</span>
                      </div>
                      <div className="text-sm">
                        <p className="text-yellow-300 font-medium">Approaching file limit</p>
                        <p className="text-yellow-200 text-xs mt-1">
                          You can add {10 - documents.length} more file(s) to this subject.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-white font-medium">Title</Label>
                  <Input
                    value={textTitle}
                    onChange={(e) => setTextTitle(e.target.value)}
                    placeholder="Enter document title..."
                    className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 mt-2"
                    disabled={documents.length >= 10}
                  />
                </div>
                <div>
                  <Label className="text-white font-medium">Content</Label>
                  <Textarea
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder={documents.length >= 10 ? "File limit reached - delete files to add content" : "Paste your text content here..."}
                    className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 mt-2 min-h-[200px]"
                    rows={8}
                    disabled={documents.length >= 10}
                  />
                </div>
              </div>
            )}

            {uploadMethod === "import" && (
              <div className="space-y-4">
                {/* File Limit Warning for Import */}
                {documents.length >= 10 ? (
                  <div className="p-3 rounded-lg border bg-red-900/20 border-red-500/30">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-white text-xs font-bold">!</span>
                      </div>
                      <div className="text-sm">
                        <p className="text-red-300 font-medium">Cannot import transcriptions</p>
                        <p className="text-red-200 text-xs mt-1">
                          This subject has reached the 10-file limit. Delete some files to import transcriptions.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : documents.length >= 8 && (
                  <div className="p-3 rounded-lg border bg-yellow-900/20 border-yellow-500/30">
                    <div className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-yellow-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-white text-xs font-bold">!</span>
                      </div>
                      <div className="text-sm">
                        <p className="text-yellow-300 font-medium">Limited slots available</p>
                        <p className="text-yellow-200 text-xs mt-1">
                          You can import up to {10 - documents.length} more transcription(s) to this subject.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Import from Transcribed Files
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Select audio/video transcriptions to import into your Knowledge Base
                    {documents.length < 10 && ` (${10 - documents.length} slots available)`}
                  </p>
                </div>

                {transcriptionsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse bg-gray-700/50 rounded-lg p-4">
                        <div className="h-4 bg-gray-600 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-600 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {transcriptionsData?.transcriptions && transcriptionsData.transcriptions.length > 0 ? (
                      transcriptionsData.transcriptions.map((transcription) => (
                        <div
                          key={transcription.id}
                          className={`p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedTranscriptionIds.includes(transcription.id)
                              ? "bg-green-700/20 border-green-500"
                              : "bg-gray-700/50 border-gray-600 hover:bg-gray-700/70"
                          }`}
                          onClick={() => {
                            setSelectedTranscriptionIds(prev => 
                              prev.includes(transcription.id)
                                ? prev.filter(id => id !== transcription.id)
                                : [...prev, transcription.id]
                            );
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-white truncate">
                                {transcription.filename}
                              </h4>
                              <p className="text-sm text-gray-400 truncate">
                                {transcription.originalText.substring(0, 60)}...
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                {new Date(transcription.createdAt).toLocaleDateString()} • {formatDuration(transcription.duration)}
                              </p>
                            </div>
                            <div className="ml-3">
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                selectedTranscriptionIds.includes(transcription.id)
                                  ? "bg-green-500 border-green-500"
                                  : "border-gray-400"
                              }`}>
                                {selectedTranscriptionIds.includes(transcription.id) && (
                                  <Check className="w-3 h-3 text-white" />
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h4 className="text-white font-medium mb-2">
                          No transcriptions found
                        </h4>
                        <p className="text-gray-400 text-sm">
                          Upload audio/video files to create transcriptions first
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {selectedTranscriptionIds.length > 0 && (
                  <div className="mt-4 p-3 bg-green-900/20 rounded-lg border border-green-700/50">
                    <p className="text-green-300 text-sm">
                      {selectedTranscriptionIds.length} transcription(s) selected for import
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3 pt-4">
              {/* File Limit Status for Submit Button */}
              {documents.length >= 10 && (
                <div className="flex items-center justify-center gap-2 text-sm text-red-300 bg-red-900/10 border border-red-500/20 rounded-lg py-2 px-4">
                  <FileText className="h-4 w-4" />
                  <span>Cannot upload - file limit reached (10/10)</span>
                </div>
              )}
              
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-400">
                  {documents.length < 10 ? (
                    <span className="flex items-center gap-1">
                      <span className="text-green-400">✓</span>
                      {10 - documents.length} slot(s) available
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-red-400">
                      <span>⚠</span>
                      File limit reached
                    </span>
                  )}
                </div>
                
                <Button
                  onClick={handleUploadSubmit}
                  disabled={
                    !canSubmit ||
                    documents.length >= 10 ||
                    uploadDocumentMutation.isPending ||
                    uploadTextMutation.isPending ||
                    importTranscriptionsMutation.isPending
                  }
                  className={`px-8 ${
                    documents.length >= 10 
                      ? 'bg-gray-600 hover:bg-gray-600 cursor-not-allowed' 
                      : 'bg-blue-600 hover:bg-blue-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {uploadDocumentMutation.isPending ||
                  uploadTextMutation.isPending ||
                  importTranscriptionsMutation.isPending
                    ? uploadMethod === "import" ? "Importing..." : "Uploading..."
                    : documents.length >= 10
                    ? "Limit Reached"
                    : uploadMethod === "import" ? "Import" : "Submit"}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}