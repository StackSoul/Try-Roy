import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Play,
  Pause,
  Download,
  Edit,
  Save,
  Trash2,
  Calendar,
  Clock,
  FileText,
  Volume2,
  Mic,
  MessageCircle,
  Sparkles,
  Send,
  Loader2,
  X,
  Copy,
  Plus,
  Lightbulb,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { queryClient } from "@/lib/queryClient";
import { format } from "date-fns";
import Header from "@/components/header";

interface AudioRecording {
  id: number;
  filename: string;
  filePath: string;
  duration: number;
  fileSize: number;
  transcriptionId: number | null;
  shareToken: string | null;
  isPublic: boolean;
  createdAt: string;
}

interface Transcription {
  id: number;
  filename: string;
  originalText: string;
  duration: number;
  wordCount: number;
  processingTime: number;
  createdAt: string;
}

interface Template {
  id: number;
  name: string;
  type: "summary" | "chat";
  content: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface SummaryResult {
  summary: string;
  keyPoints: string[];
  wordCount: number;
}

interface EmailData {
  type: "student" | "business";
  subject: string;
  prompt: string;
}

export default function RecordingDetail() {
  const [, params] = useRoute("/recording/:id");
  const recordingId = parseInt(params?.id || "0");

  const [activeTab, setActiveTab] = useState("recording");
  const [isEditing, setIsEditing] = useState(false);
  const [editedFilename, setEditedFilename] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [selectedChatTemplate, setSelectedChatTemplate] = useState("default");
  const [templateType, setTemplateType] = useState<"summary" | "chat">(
    "summary",
  );
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateContent, setNewTemplateContent] = useState("");
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [transcription, setTranscription] = useState<Transcription | null>(
    null,
  );
  const [emailStep, setEmailStep] = useState<"type" | "form" | null>(null);
  const [emailData, setEmailData] = useState<EmailData>({
    type: "student",
    subject: "",
    prompt: "",
  });

  const { toast } = useToast();

  // Fetch recording data
  const { data: recording, isLoading } = useQuery({
    queryKey: ["/api/audio-recordings", recordingId],
    queryFn: async () => {
      const response = await fetch(`/api/audio-recordings/${recordingId}`);
      if (!response.ok) throw new Error("Failed to fetch recording");
      return response.json();
    },
  });

  // Fetch transcription if exists
  const { data: transcriptionData } = useQuery({
    queryKey: ["/api/transcriptions", recording?.transcriptionId],
    queryFn: async () => {
      if (!recording?.transcriptionId) return null;
      const response = await fetch(
        `/api/transcriptions/${recording.transcriptionId}`,
      );
      if (!response.ok) throw new Error("Failed to fetch transcription");
      return response.json();
    },
    enabled: !!recording?.transcriptionId,
  });

  // Fetch user templates
  const { data: userTemplates } = useQuery<{ templates: Template[] }>({
    queryKey: ["/api/templates"],
    queryFn: async () => {
      const response = await fetch("/api/templates", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch templates");
      return response.json();
    },
  });

  useEffect(() => {
    if (recording) {
      setEditedFilename(recording.filename.replace(/\.[^/.]+$/, ""));
    }
  }, [recording]);

  useEffect(() => {
    if (transcriptionData) {
      setTranscription(transcriptionData);
    }
  }, [transcriptionData]);

  // Update filename mutation
  const updateFilenameMutation = useMutation({
    mutationFn: async (newFilename: string) => {
      const response = await fetch(`/api/audio-recordings/${recordingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: newFilename }),
      });
      if (!response.ok) throw new Error("Failed to update filename");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Filename updated",
        description: "The recording filename has been updated successfully.",
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/audio-recordings", recordingId],
      });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update filename.",
        variant: "destructive",
      });
    },
  });

  // Delete recording mutation
  const deleteRecordingMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/audio-recordings/${recordingId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete recording");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Recording deleted",
        description: "The recording has been permanently deleted.",
      });
      window.location.href = "/audio-recordings";
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete recording.",
        variant: "destructive",
      });
    },
  });

  // Create transcription mutation
  const createTranscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(
        `/api/audio-recordings/${recordingId}/transcribe`,
        {
          method: "POST",
        },
      );
      if (!response.ok) throw new Error("Failed to create transcription");
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Transcription created",
        description: "Your recording has been transcribed successfully.",
      });
      setTranscription(data);
      queryClient.invalidateQueries({
        queryKey: ["/api/audio-recordings", recordingId],
      });
      setActiveTab("transcript");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create transcription.",
        variant: "destructive",
      });
    },
  });

  // Template-related mutations and data
  const summaryTemplates = {
    default:
      "Please provide a comprehensive summary of the key points, main themes, and important details from this content.",
    executive:
      "Create an executive summary highlighting the most critical business insights, decisions, and action items.",
    academic:
      "Generate an academic-style summary focusing on the main arguments, evidence, and conclusions presented.",
    meeting:
      "Summarize this meeting content with key decisions, action items, and next steps clearly outlined.",
    technical:
      "Provide a technical summary emphasizing methodologies, processes, and technical specifications discussed.",
  };

  const chatTemplates = {
    default:
      "I'd like to discuss the content and explore its key themes and implications.",
    analysis:
      "Please analyze the main arguments and provide critical insights about this content.",
    questions:
      "What questions should I be asking about this content? Help me think more deeply about it.",
    actionable:
      "What actionable insights can be drawn from this content? How can I apply these ideas?",
    creative:
      "Let's brainstorm creative applications and innovative ideas based on this content.",
    critique:
      "Provide a balanced critique of the content, highlighting both strengths and potential weaknesses.",
  };

  const allSummaryTemplates: Record<string, string> = {
    ...summaryTemplates,
    ...(userTemplates?.templates || [])
      .filter((t: Template) => t.type === "summary")
      .reduce((acc: Record<string, string>, template: Template) => {
        acc[template.id.toString()] = template.content;
        return acc;
      }, {}),
  };

  const allChatTemplates: Record<string, string> = {
    ...chatTemplates,
    ...(userTemplates?.templates || [])
      .filter((t: Template) => t.type === "chat")
      .reduce((acc: Record<string, string>, template: Template) => {
        acc[template.id.toString()] = template.content;
        return acc;
      }, {}),
  };

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: async (templateData: {
      name: string;
      type: "summary" | "chat";
      content: string;
    }) => {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(templateData),
      });
      if (!response.ok) throw new Error("Failed to create template");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Template created",
        description: "Your custom template has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      setIsCreatingTemplate(false);
      setNewTemplateName("");
      setNewTemplateContent("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create template.",
        variant: "destructive",
      });
    },
  });

  // Summary mutation
  const summaryMutation = useMutation({
    mutationFn: async (template: string) => {
      if (!transcription) throw new Error("No transcription available");

      const response = await fetch(
        `/api/transcriptions/${transcription.id}/summarize`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ template }),
        },
      );
      if (!response.ok) throw new Error("Failed to generate summary");
      return response.json();
    },
    onSuccess: (data) => {
      setSummary(data);
      toast({
        title: "Summary generated",
        description: "AI summary has been generated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate summary.",
        variant: "destructive",
      });
    },
  });

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: async ({ message }: { message: string }) => {
      if (!transcription) throw new Error("No transcription available");

      const response = await fetch(
        `/api/transcriptions/${transcription.id}/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        },
      );
      if (!response.ok) throw new Error("Failed to chat with AI");
      return response.json();
    },
    onSuccess: (data, variables) => {
      setChatMessages((prev) => [
        ...prev,
        { role: "user", content: variables.message },
        { role: "assistant", content: data.response },
      ]);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to chat with AI.",
        variant: "destructive",
      });
    },
  });

  // Email generation mutation
  const emailMutation = useMutation({
    mutationFn: async (emailData: EmailData) => {
      if (!transcription) throw new Error("No transcription available");

      const response = await fetch(
        `/api/transcriptions/${transcription.id}/email`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(emailData),
        },
      );
      if (!response.ok) throw new Error("Failed to generate email");
      return response.json();
    },
    onSuccess: (data) => {
      setChatMessages((prev) => [
        ...prev,
        {
          role: "user",
          content: `Generate ${emailData.type} email: ${emailData.subject}`,
        },
        { role: "assistant", content: data.email },
      ]);
      setEmailStep(null);
      setEmailData({ type: "student", subject: "", prompt: "" });
      setActiveTab("email");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to generate email.",
        variant: "destructive",
      });
    },
  });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleDownload = () => {
    if (!recording) return;
    const link = document.createElement("a");
    link.href = `/api/audio-recordings/${recordingId}/download`;
    link.download = recording.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "Text has been copied to your clipboard.",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Loading recording...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!recording) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-12">
            <h1 className="text-xl font-semibold mb-4">Recording not found</h1>
            <Button
              onClick={() => (window.location.href = "/audio-recordings")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Recordings
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Navigation */}
        <div className="mb-6">
          <Button
            variant="ghost"
            className="text-slate-600 hover:text-slate-900"
            onClick={() => (window.location.href = "/audio-recordings")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Recordings
          </Button>
        </div>

        {/* Recording Header */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-orange-500 rounded-lg flex items-center justify-center">
                  <Mic className="h-6 w-6 text-white" />
                </div>
                <div>
                  {isEditing ? (
                    <div className="flex items-center space-x-2">
                      <Input
                        value={editedFilename}
                        onChange={(e) => setEditedFilename(e.target.value)}
                        className="text-xl font-bold"
                      />
                      <Button
                        size="sm"
                        onClick={() => {
                          if (editedFilename.trim()) {
                            updateFilenameMutation.mutate(
                              editedFilename.trim() + ".webm",
                            );
                          }
                        }}
                        disabled={updateFilenameMutation.isPending}
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setIsEditing(false);
                          setEditedFilename(
                            recording.filename.replace(/\.[^/.]+$/, ""),
                          );
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <h1 className="text-xl font-bold text-slate-900">
                      {recording.filename}
                    </h1>
                  )}
                  <div className="flex items-center space-x-4 text-sm text-slate-500 mt-1">
                    <div className="flex items-center space-x-1">
                      <Clock className="h-4 w-4" />
                      <span>{formatTime(recording.duration)}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {format(new Date(recording.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                    <span>{formatFileSize(recording.fileSize)}</span>
                  </div>
                </div>
              </div>

              {/* Audio Player */}
              <div className="mb-4">
                <audio
                  src={`/api/audio-recordings/${recordingId}/stream`}
                  controls
                  className="w-full max-w-md"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                onClick={() => setIsEditing(true)}
                disabled={isEditing}
              >
                <Edit className="h-4 w-4 mr-2" />
                Rename
              </Button>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Recording</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this recording? This
                      action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteRecordingMutation.mutate()}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Delete Recording
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <div className="border-b border-slate-200 px-6 py-4">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="recording">Recording</TabsTrigger>
                <TabsTrigger
                  value="transcript"
                  disabled={!transcription}
                  className={!transcription ? "text-slate-400" : ""}
                >
                  Transcript
                </TabsTrigger>
                <TabsTrigger
                  value="summary"
                  disabled={!transcription}
                  className={!transcription ? "text-slate-400" : ""}
                >
                  Summary
                </TabsTrigger>
                <TabsTrigger
                  value="chat"
                  disabled={!transcription}
                  className={!transcription ? "text-slate-400" : ""}
                >
                  Chat
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-6">
              <TabsContent value="recording">
                <div className="space-y-6">
                  <div className="text-center">
                    <Volume2 className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">
                      Audio Recording
                    </h3>
                    <p className="text-slate-600 mb-6">
                      Your recording is ready to play. You can transcribe it to
                      unlock AI-powered features.
                    </p>

                    {!transcription && (
                      <Button
                        onClick={() => createTranscriptionMutation.mutate()}
                        disabled={createTranscriptionMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {createTranscriptionMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4 mr-2" />
                        )}
                        Create Transcription
                      </Button>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="transcript">
                {transcription && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Transcription</h3>
                      <Badge variant="secondary">
                        {transcription.wordCount} words
                      </Badge>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4">
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {transcription.originalText}
                      </p>
                    </div>

                    <div className="flex justify-between items-center text-sm text-slate-500">
                      <span>
                        Duration: {formatTime(transcription.duration)}
                      </span>
                      <span>
                        Created:{" "}
                        {format(
                          new Date(transcription.createdAt),
                          "MMM d, yyyy",
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="summary">
                {transcription && (
                  <div className="space-y-6">
                    {/* Summary Templates */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label>Summary Template</Label>
                        <Dialog
                          open={
                            isCreatingTemplate && templateType === "summary"
                          }
                          onOpenChange={(open) => {
                            if (!open) {
                              setIsCreatingTemplate(false);
                              setNewTemplateName("");
                              setNewTemplateContent("");
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setTemplateType("summary");
                                setIsCreatingTemplate(true);
                              }}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Template
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Create Summary Template</DialogTitle>
                              <DialogDescription>
                                Create a custom template for AI summaries.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="template-name">
                                  Template Name
                                </Label>
                                <Input
                                  id="template-name"
                                  placeholder="Enter template name"
                                  value={newTemplateName}
                                  onChange={(e) =>
                                    setNewTemplateName(e.target.value)
                                  }
                                />
                              </div>
                              <div>
                                <Label htmlFor="template-content">
                                  Template Content
                                </Label>
                                <Textarea
                                  id="template-content"
                                  placeholder="Enter your summary template instructions..."
                                  value={newTemplateContent}
                                  onChange={(e) =>
                                    setNewTemplateContent(e.target.value)
                                  }
                                  rows={4}
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button
                                onClick={() => {
                                  if (
                                    newTemplateName.trim() &&
                                    newTemplateContent.trim()
                                  ) {
                                    createTemplateMutation.mutate({
                                      name: newTemplateName.trim(),
                                      type: "summary",
                                      content: newTemplateContent.trim(),
                                    });
                                  }
                                }}
                                disabled={
                                  !newTemplateName.trim() ||
                                  !newTemplateContent.trim() ||
                                  createTemplateMutation.isPending
                                }
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Template
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>

                      <Select defaultValue="default">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">
                            Comprehensive Summary
                          </SelectItem>
                          <SelectItem value="executive">
                            Executive Summary
                          </SelectItem>
                          <SelectItem value="academic">
                            Academic Summary
                          </SelectItem>
                          <SelectItem value="meeting">
                            Meeting Summary
                          </SelectItem>
                          <SelectItem value="technical">
                            Technical Summary
                          </SelectItem>
                          {(userTemplates?.templates || [])
                            .filter((t: Template) => t.type === "summary")
                            .map((template: Template) => (
                              <SelectItem
                                key={template.id}
                                value={template.id.toString()}
                              >
                                {template.name} (Custom)
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>

                      <Button
                        onClick={() =>
                          summaryMutation.mutate(allSummaryTemplates.default)
                        }
                        disabled={summaryMutation.isPending}
                        className="w-full"
                      >
                        {summaryMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4 mr-2" />
                        )}
                        Generate Summary
                      </Button>
                    </div>

                    {/* Summary Results */}
                    {summary && (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="font-semibold text-lg">Summary</h3>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              copyToClipboard(
                                `${summary.summary}\n\nKey Points:\n• ${summary.keyPoints.join("\n• ")}`,
                              )
                            }
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Copy All
                          </Button>
                        </div>
                        <div className="bg-slate-50 rounded-lg p-4">
                          <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                            {summary.summary}
                          </p>
                        </div>
                        <Separator />
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold text-lg">
                              Key Points
                            </h3>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                copyToClipboard(summary.keyPoints.join("\n• "))
                              }
                            >
                              <Copy className="w-4 h-4 mr-2" />
                              Copy Points
                            </Button>
                          </div>
                          <ul className="space-y-1">
                            {summary.keyPoints.map((point, index) => (
                              <li
                                key={index}
                                className="text-sm text-gray-700 dark:text-gray-300 flex items-start"
                              >
                                <span className="w-2 h-2 bg-blue-500 rounded-full mr-2 mt-2 flex-shrink-0"></span>
                                {point}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="chat">
                {transcription && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-lg">Chat with AI</h3>
                      {chatMessages.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setChatMessages([])}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Clear Chat
                        </Button>
                      )}
                    </div>

                    {/* Chat Template Selection - Always Available */}
                    <div className="space-y-4 mb-4">
                      <div className="flex items-center justify-between">
                        <Label>Chat Template</Label>
                        <Dialog
                          open={isCreatingTemplate && templateType === "chat"}
                          onOpenChange={(open) => {
                            if (!open) {
                              setIsCreatingTemplate(false);
                              setNewTemplateName("");
                              setNewTemplateContent("");
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setTemplateType("chat");
                                setIsCreatingTemplate(true);
                              }}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Template
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Create Chat Template</DialogTitle>
                              <DialogDescription>
                                Create a custom template for AI conversations.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="template-name">
                                  Template Name
                                </Label>
                                <Input
                                  id="template-name"
                                  placeholder="Enter template name"
                                  value={newTemplateName}
                                  onChange={(e) =>
                                    setNewTemplateName(e.target.value)
                                  }
                                />
                              </div>
                              <div>
                                <Label htmlFor="template-content">
                                  Template Content
                                </Label>
                                <Textarea
                                  id="template-content"
                                  placeholder="Enter your chat template instructions..."
                                  value={newTemplateContent}
                                  onChange={(e) =>
                                    setNewTemplateContent(e.target.value)
                                  }
                                  rows={4}
                                />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button
                                onClick={() => {
                                  if (
                                    newTemplateName.trim() &&
                                    newTemplateContent.trim()
                                  ) {
                                    createTemplateMutation.mutate({
                                      name: newTemplateName.trim(),
                                      type: "chat",
                                      content: newTemplateContent.trim(),
                                    });
                                  }
                                }}
                                disabled={
                                  !newTemplateName.trim() ||
                                  !newTemplateContent.trim() ||
                                  createTemplateMutation.isPending
                                }
                              >
                                <Plus className="h-4 w-4 mr-2" />
                                Add Template
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>

                      <Select
                        value={selectedChatTemplate}
                        onValueChange={setSelectedChatTemplate}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="default">
                            General Discussion
                          </SelectItem>
                          <SelectItem value="analysis">
                            Deep Analysis
                          </SelectItem>
                          <SelectItem value="questions">Q&A Session</SelectItem>
                          <SelectItem value="actionable">
                            Action Items
                          </SelectItem>
                          <SelectItem value="creative">
                            Creative Brainstorming
                          </SelectItem>
                          <SelectItem value="critique">
                            Critical Review
                          </SelectItem>
                          {(userTemplates?.templates || [])
                            .filter((t: Template) => t.type === "chat")
                            .map((template: Template) => (
                              <SelectItem
                                key={template.id}
                                value={template.id.toString()}
                              >
                                {template.name} (Custom)
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>

                      <div className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
                        <p className="text-xs text-green-700 dark:text-green-300 leading-relaxed">
                          {allChatTemplates[selectedChatTemplate] ||
                            chatTemplates.default}
                        </p>
                      </div>

                      <Button
                        onClick={() => {
                          const template =
                            allChatTemplates[selectedChatTemplate] ||
                            chatTemplates.default;
                          chatMutation.mutate({ message: template });
                        }}
                        disabled={chatMutation.isPending}
                        className="w-full"
                      >
                        {chatMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <MessageCircle className="w-4 h-4 mr-2" />
                        )}
                        Send Template to AI
                      </Button>
                    </div>

                    <div className="h-96 overflow-y-auto border rounded-lg p-4 space-y-3">
                      {chatMessages.length === 0 ? (
                        <div className="text-center py-8">
                          <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                          <h3 className="text-lg font-semibold mb-2">
                            Chat with AI
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Ask questions about your recording content and get
                            AI-powered insights.
                          </p>
                        </div>
                      ) : (
                        chatMessages.map((message, index) => (
                          <div
                            key={index}
                            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[80%] p-3 rounded-lg ${
                                message.role === "user"
                                  ? "bg-blue-500 text-white"
                                  : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <p className="text-sm whitespace-pre-wrap flex-1">
                                  {message.content}
                                </p>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    copyToClipboard(message.content)
                                  }
                                  className="ml-2 h-6 w-6 p-0 opacity-50 hover:opacity-100"
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                      {chatMutation.isPending && (
                        <div className="flex justify-start">
                          <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
                            <div className="flex items-center space-x-2">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span className="text-sm">AI is thinking...</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
