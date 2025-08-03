import { useState, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { Download, Edit, Save, Trash2, FileText, X, Copy, MessageCircle, Sparkles, Send, Loader2, ArrowLeft, Settings, Plus, Lightbulb, Clock, Calendar, Play, Pause, Volume2, Cloud, Cpu, Gauge, Zap, Hash, Star } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { apiRequest } from '@/lib/queryClient';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
// Dynamic import for DOCX to avoid bundling issues

interface Transcription {
  id: number;
  filename: string;
  originalText: string;
  duration: number;
  wordCount: number;
  processingTime: number;
  audioUrl?: string;
  shareToken?: string;
  isPublic: boolean;
  createdAt: string;
  // Phase 4: AWS S3 + AssemblyAI metadata
  s3Url?: string;
  s3AudioUrl?: string;
  assemblyAiId?: string;
  processingStatus?: string;
  confidence?: number;
  speakerData?: any;
  sentimentData?: any;
}

interface SummaryResult {
  summary: string;
  keyPoints: string[];
  wordCount: number;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function TranscriptionDetail() {
  const [match, params] = useRoute('/transcription/:id');
  const [location, setLocation] = useLocation();
  const transcriptionId = params?.id ? parseInt(params.id) : null;
  
  // Check if we came from audio recordings page
  const urlParams = new URLSearchParams(window.location.search);
  const urlSource = urlParams.get('source');
  
  // Determine the correct navigation source based on transcription type and URL parameter
  const getNavigationSource = () => {
    if (urlSource) {
      return urlSource; // Respect explicit URL parameter
    }
    
    // Auto-detect based on transcription source type
    if (transcription?.sourceType === 'aws_s3_audio_recording' || transcription?.sourceType === 'audio_recording') {
      return 'audio-recordings';
    }
    
    // Default to transcribe-files for file uploads and other types
    return 'transcribe-files';
  };
  const [editedFilename, setEditedFilename] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [emailContent, setEmailContent] = useState('');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailType, setEmailType] = useState<'student' | 'professional'>('student');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailPrompt, setEmailPrompt] = useState('');
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [selectedSummaryTemplate, setSelectedSummaryTemplate] = useState('default');
  const [selectedChatTemplate, setSelectedChatTemplate] = useState('default');
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [templateType, setTemplateType] = useState<'summary' | 'chat'>('summary');
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateContent, setNewTemplateContent] = useState('');
  const [customSummaryTemplates, setCustomSummaryTemplates] = useState<Record<string, string>>({});
  const [customChatTemplates, setCustomChatTemplates] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'transcript' | 'summary' | 'chat' | 'email'>('transcript');
  
  // Audio player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const queryClient = useQueryClient();



  // Fetch user templates
  const { data: userTemplates } = useQuery<{
    templates: Array<{
      id: number;
      name: string;
      type: string;
      content: string;
    }>;
  }>({
    queryKey: ['/api/templates'],
    enabled: !!transcriptionId,
  });

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: async ({ name, type, content }: { name: string; type: 'summary' | 'chat'; content: string }) => {
      return await apiRequest('/api/templates', {
        method: 'POST',
        body: JSON.stringify({ name, type, content })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      setIsTemplateDialogOpen(false);
      setNewTemplateName('');
      setNewTemplateContent('');
      toast({
        title: "Template created!",
        description: "Your custom template has been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Professional template management with structured approaches
  const summaryTemplates = {
    default: "Create a professional summary that includes: 1) Executive overview of main topics, 2) Key insights and findings, 3) Critical decisions or recommendations, 4) Action items and next steps. Focus on clarity and actionable content.",
    meeting: "Provide a comprehensive meeting summary with: 1) Participants and their roles, 2) Agenda items and discussion outcomes, 3) Decisions made with rationale, 4) Action items with assigned owners and deadlines, 5) Follow-up requirements and timeline.",
    interview: "Generate a structured interview analysis featuring: 1) Candidate/interviewee background and qualifications, 2) Key questions asked and responses provided, 3) Technical competencies demonstrated, 4) Cultural fit assessment, 5) Recommendations for next steps.",
    lecture: "Develop an educational content summary including: 1) Learning objectives and core concepts, 2) Key theories and frameworks presented, 3) Practical examples and case studies, 4) Student engagement points, 5) Recommended additional resources.",
    podcast: "Create a media content analysis with: 1) Host and guest credentials, 2) Main discussion themes and arguments, 3) Industry insights and expert opinions, 4) Actionable advice and recommendations, 5) Relevant resources and references mentioned.",
    research: "Produce an academic-style analysis containing: 1) Research objectives and hypotheses, 2) Methodology and data collection approaches, 3) Key findings and statistical significance, 4) Limitations and potential biases, 5) Implications for future research and practice."
  };

  const chatTemplates = {
    default: "I need to thoroughly understand this content. Please help me analyze the key concepts, identify important details I might have missed, and clarify any complex topics discussed.",
    analysis: "Conduct a comprehensive analysis of this transcription. Examine underlying patterns, strategic implications, and connections to broader industry trends. Provide insights that go beyond surface-level observations.",
    questions: "I have specific questions about this content and need detailed explanations. Help me understand technical aspects, methodologies, and the reasoning behind key decisions or recommendations presented.",
    actionable: "Transform this information into actionable intelligence. Identify concrete next steps, resource requirements, implementation strategies, and measurable outcomes I should consider.",
    creative: "Help me explore innovative applications and creative possibilities based on this content. Generate new ideas, identify opportunities for improvement, and suggest alternative approaches or solutions.",
    critique: "Provide a professional evaluation of the ideas, arguments, and proposals in this transcription. Assess strengths, weaknesses, potential risks, and areas for improvement with objective analysis."
  };

  // Combine built-in templates with user templates
  const allSummaryTemplates = {
    ...summaryTemplates,
    ...Object.fromEntries(
      (userTemplates?.templates || [])
        .filter((t: any) => t.type === 'summary')
        .map((t: any) => [t.id.toString(), t.content])
    )
  };

  const allChatTemplates = {
    ...chatTemplates,
    ...Object.fromEntries(
      (userTemplates?.templates || [])
        .filter((t: any) => t.type === 'chat')
        .map((t: any) => [t.id.toString(), t.content])
    )
  };

  const summaryTemplateSuggestions = [
    "Create an executive summary with: 1) Key objectives and outcomes, 2) Critical decisions made, 3) Action items with timelines, 4) Strategic implications and next steps.",
    "Provide a structured analysis including: 1) Main themes and arguments, 2) Supporting evidence and data points, 3) Conclusions drawn, 4) Areas requiring further investigation.",
    "Generate a professional overview covering: 1) Core topics discussed, 2) Stakeholder positions and consensus, 3) Risk factors identified, 4) Recommended follow-up actions.",
    "Deliver a comprehensive report featuring: 1) Problem statements addressed, 2) Solutions proposed and evaluated, 3) Resource requirements, 4) Success metrics and timelines.",
    "Produce a detailed summary with: 1) Technical concepts explained, 2) Implementation strategies, 3) Potential challenges and mitigation, 4) Performance indicators and benchmarks.",
    "Create a meeting recap highlighting: 1) Attendance and roles, 2) Agenda items covered, 3) Decisions reached and rationale, 4) Assigned responsibilities and deadlines."
  ];

  const chatTemplateSuggestions = [
    "I need clarification on the technical concepts and methodologies discussed. Please explain them in detail with practical examples.",
    "Help me analyze the strategic implications and potential business impact of the ideas presented in this transcription.",
    "I want to explore how these concepts relate to current industry trends and competitive landscape. Provide market context.",
    "Guide me through the implementation aspects - what resources, timeline, and steps would be required to execute these plans?",
    "Help me identify potential risks, challenges, and mitigation strategies based on what was discussed in this content.",
    "I need to prepare follow-up questions and research directions. What areas require deeper investigation or validation?"
  ];

  const { data: transcription, isLoading, error } = useQuery({
    queryKey: ['/api/transcriptions', transcriptionId],
    queryFn: async () => {
      const response = await fetch(`/api/transcriptions/${transcriptionId}`, {
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      if (!response.ok) {
        throw new Error('Failed to fetch transcription');
      }
      return response.json();
    },
    enabled: !!transcriptionId,
    staleTime: 0, // Always consider data stale
    gcTime: 0 // Don't cache data
  });

  // Fetch associated audio recording if this transcription is from an audio recording
  const { data: audioRecording } = useQuery({
    queryKey: ['/api/aws-s3/audio-recordings', 'by-transcription', transcriptionId],
    queryFn: async () => {
      const response = await fetch('/api/aws-s3/audio-recordings');
      if (!response.ok) {
        throw new Error('Failed to fetch audio recordings');
      }
      const recordings = await response.json();
      return recordings.find((r: any) => r.transcriptionId === transcriptionId);
    },
    enabled: !!transcriptionId && (transcription?.sourceType === 'aws_s3_audio_recording' || transcription?.sourceType === 'audio_recording')
  });

  const updateTranscriptionMutation = useMutation({
    mutationFn: async ({ filename }: { filename: string }) => {
      return await apiRequest(`/api/transcriptions/${transcriptionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ filename })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transcriptions', transcriptionId] });
      queryClient.invalidateQueries({ queryKey: ['/api/audio-recordings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transcriptions/files'] });
      queryClient.invalidateQueries({ queryKey: ['/api/transcriptions/recordings'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/transcriptions'] });
      toast({
        title: "Success",
        description: "Transcription updated successfully",
      });
      setIsRenaming(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const deleteTranscriptionMutation = useMutation({
    mutationFn: async () => {
      // For audio recordings, delete the recording (which will cascade delete the transcription)
      if (transcription?.sourceType === 'audio_recording' && audioRecording) {
        return await apiRequest(`/api/audio-recordings/${audioRecording.id}`, {
          method: 'DELETE'
        });
      } else {
        // For file uploads, delete the transcription
        return await apiRequest(`/api/transcriptions/${transcriptionId}`, {
          method: 'DELETE'
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Deleted successfully",
      });
      // Navigate based on source type
      const navigationSource = getNavigationSource();
      if (navigationSource === 'audio-recordings') {
        setLocation('/audio-recordings');
      } else {
        setLocation('/transcribe-files');
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Message copied to clipboard.",
    });
  };

  const summarizeMutation = useMutation({
    mutationFn: async () => {
      const template = allSummaryTemplates[selectedSummaryTemplate as keyof typeof allSummaryTemplates] || summaryTemplates.default;
      return await apiRequest(`/api/transcriptions/${transcriptionId}/summarize`, {
        method: 'POST',
        body: JSON.stringify({ customPrompt: template })
      });
    },
    onSuccess: (data: SummaryResult) => {
      setSummary(data);
      setActiveTab('summary');
      toast({
        title: "Summary generated!",
        description: "Your transcription has been summarized successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const chatMutation = useMutation({
    mutationFn: async ({ message }: { message: string }) => {
      return await apiRequest(`/api/transcriptions/${transcriptionId}/chat`, {
        method: 'POST',
        body: JSON.stringify({
          message: message,
          conversationHistory: chatMessages
        })
      });
    },
    onSuccess: (data: { response: string }) => {
      // Post-process to remove any asterisks that might have slipped through
      let cleanResponse = data.response;
      cleanResponse = cleanResponse.replace(/\*([^*]+)\*/g, '• $1');
      cleanResponse = cleanResponse.replace(/^\* /gm, '• ');
      cleanResponse = cleanResponse.replace(/\* /g, '• ');
      
      setChatMessages(prev => [
        ...prev,
        { role: 'user', content: chatInput },
        { role: 'assistant', content: cleanResponse }
      ]);
      setChatInput('');
      toast({
        title: "Response received!",
        description: "AI has responded to your question.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const generateEmailMutation = useMutation({
    mutationFn: async ({ templateType, subject, prompt }: { templateType: string; subject: string; prompt?: string }) => {
      const subjectLine = subject || (templateType === 'student' ? 'Follow-up on Discussion' : 'Meeting Summary and Next Steps');
      
      const basePrompt = templateType === 'student' 
        ? `Generate a professional email that a student would send to their professor or academic advisor based on this transcription. Use "${subjectLine}" as the subject line. The email should include: 1) Proper greeting and introduction, 2) Clear explanation of the content discussed, 3) Specific questions or follow-up requests, 4) Professional closing. Format it as a complete email ready to send with the subject line included.

CRITICAL FORMATTING REQUIREMENTS:
- ABSOLUTELY NEVER use asterisks (*) anywhere in the email
- ABSOLUTELY NEVER use emojis anywhere in the email
- Use numbered lists (1., 2., 3.) for sequences, steps, or action items
- Use bullet points (•) for general lists, features, or non-sequential items
- Choose the appropriate format based on content context
- Maintain professional, formal language throughout`
        : `Generate a professional business email based on this transcription. Use "${subjectLine}" as the subject line. The email should include: 1) Professional greeting, 2) Executive summary of key points, 3) Clear action items or next steps, 4) Professional closing. Format it as a complete email ready to send with the subject line included.

CRITICAL FORMATTING REQUIREMENTS:
- ABSOLUTELY NEVER use asterisks (*) anywhere in the email
- ABSOLUTELY NEVER use emojis anywhere in the email
- Use numbered lists (1., 2., 3.) for sequences, steps, or action items
- Use bullet points (•) for general lists, features, or non-sequential items
- Choose the appropriate format based on content context
- Maintain professional, formal language throughout`;
      
      const finalPrompt = prompt 
        ? `${basePrompt}\n\nAdditional instructions: ${prompt}`
        : basePrompt;

      return await apiRequest(`/api/transcriptions/${transcriptionId}/chat`, {
        method: 'POST',
        body: JSON.stringify({
          message: finalPrompt,
          conversationHistory: []
        })
      });
    },
    onSuccess: (data: { response: string }) => {
      // Post-process to remove any asterisks that might have slipped through
      let cleanResponse = data.response;
      cleanResponse = cleanResponse.replace(/\*([^*]+)\*/g, '• $1');
      cleanResponse = cleanResponse.replace(/^\* /gm, '• ');
      cleanResponse = cleanResponse.replace(/\* /g, '• ');
      
      setEmailContent(cleanResponse);
      toast({
        title: "Email generated!",
        description: "Professional email has been created based on your transcription.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    chatMutation.mutate({ message: chatInput });
  };

  const handleCreateTemplate = () => {
    if (!newTemplateName.trim() || !newTemplateContent.trim()) {
      toast({
        title: "Error",
        description: "Please fill in both template name and content",
        variant: "destructive",
      });
      return;
    }
    
    createTemplateMutation.mutate({
      name: newTemplateName.trim(),
      content: newTemplateContent.trim(),
      type: templateType
    });
  };

  const handleTemplateSuggestionClick = (suggestion: string) => {
    setNewTemplateContent(suggestion);
  };

  const formatDuration = (seconds: number) => {
    // Handle edge cases for invalid or missing duration
    if (!seconds || isNaN(seconds) || seconds <= 0) {
      return '0:00';
    }
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    if (transcription) {
      setEditedFilename(transcription.filename);
    }
  }, [transcription]);

  // Audio player setup - after transcription is loaded
  useEffect(() => {
    if (!transcription) return;

    // Set duration immediately from database, same as transcribed files page
    if (transcription.sourceType === 'audio_recording' && audioRecording) {
      setDuration(audioRecording.duration);
    } else {
      setDuration(transcription.duration || 0);
    }

    let audioSrc = '';
    let shouldSetupAudio = false;

    // Priority 1: Use AWS S3 audio URL for direct streaming (both file uploads and audio recordings)
    if (transcription.s3AudioUrl) {
      audioSrc = transcription.s3AudioUrl;
      shouldSetupAudio = true;
      console.log('[Audio] Using S3 audio URL:', audioSrc);
    }
    // Priority 2: Use s3Url as fallback for S3 content
    else if (transcription.s3Url) {
      audioSrc = transcription.s3Url;
      shouldSetupAudio = true;
      console.log('[Audio] Using S3 URL:', audioSrc);
    }
    // Priority 3: For file transcriptions, use MP3 conversion (legacy)
    else if (transcription.sourceType === 'file_upload' && transcription.mp3Path) {
      audioSrc = `/api/audio/${transcription.id}`;
      shouldSetupAudio = true;
      console.log('[Audio] Using server MP3 conversion:', audioSrc);
    }
    // Priority 4: For audio recording transcriptions, use original recording
    else if ((transcription.sourceType === 'aws_s3_audio_recording' || transcription.sourceType === 'audio_recording') && audioRecording) {
      const audioUrl = audioRecording.s3AudioUrl || audioRecording.s3Url;
      if (audioUrl) {
        audioSrc = audioUrl;
        shouldSetupAudio = true;
        console.log('[Audio] Using AWS S3 audio recording:', audioSrc);
      } else {
        audioSrc = `/api/audio-recordings/${audioRecording.id}/stream`;
        shouldSetupAudio = true;
        console.log('[Audio] Using audio recording stream:', audioSrc);
      }
    }

    if (!shouldSetupAudio) return;

    const audio = new Audio(audioSrc);
    audio.preload = 'metadata';
    
    audio.addEventListener('loadedmetadata', () => {
      // Always use database duration for consistency
      if ((transcription.sourceType === 'aws_s3_audio_recording' || transcription.sourceType === 'audio_recording') && audioRecording) {
        setDuration(audioRecording.duration);
      } else {
        // Use database duration instead of audio.duration to avoid metadata loading issues
        setDuration(transcription.duration || 0);
      }
    });
    
    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });
    
    audio.addEventListener('ended', () => {
      setIsPlaying(false);
    });
    
    audio.addEventListener('error', (e) => {
      console.error('Audio error:', e);
      toast({
        title: "Audio Error",
        description: "Failed to load audio file.",
        variant: "destructive",
      });
    });
    
    setAudioElement(audio);
    
    return () => {
      audio.pause();
    };
  }, [transcription?.id, transcription?.mp3Path, transcription?.sourceType, audioRecording]);



  // Audio control functions
  const playAudio = () => {
    if (!audioElement) return;
    
    audioElement.play().then(() => {
      setIsPlaying(true);
    }).catch((error) => {
      console.error('Audio play error:', error);
      toast({
        title: "Playback Error",
        description: "Failed to play audio. Please try again.",
        variant: "destructive",
      });
    });
  };

  const pauseAudio = () => {
    if (!audioElement) return;
    
    audioElement.pause();
    setIsPlaying(false);
  };

  const seekAudio = (time: number) => {
    if (!audioElement) return;
    
    audioElement.currentTime = time;
    setCurrentTime(time);
  };

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };



  // Cleanup audio on component unmount
  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause();
      }
    };
  }, [audioElement]);

  const handleSaveRename = () => {
    if (editedFilename.trim() !== transcription?.filename && editedFilename.trim()) {
      updateTranscriptionMutation.mutate({ filename: editedFilename.trim() });
    } else {
      setIsRenaming(false);
    }
  };

  const downloadAsText = async () => {
    if (!transcription) return;
    
    try {
      const response = await fetch(`/api/transcriptions/${transcription.id}/download/txt`, {
        method: 'GET',
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to download text file');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${transcription.filename.replace(/\.[^/.]+$/, '')}_transcript.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download Complete",
        description: "Transcription downloaded as text file.",
      });
    } catch (error) {
      console.error('Text download error:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download text file.",
        variant: "destructive",
      });
    }
  };

  const downloadAsHtml = () => {
    if (!transcription) return;
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>${transcription.filename}</title>
          <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
            .header { border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px; }
            .content { line-height: 1.6; white-space: pre-wrap; }
            .meta { margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; color: #666; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${transcription.filename}</h1>
            <p>Duration: ${formatDuration(transcription.duration)} | Words: ${transcription.wordCount}</p>
          </div>
          <div class="content">${transcription.originalText}</div>
          <div class="meta">
            <p>Generated on: ${new Date(transcription.createdAt).toLocaleDateString()}</p>
          </div>
        </body>
      </html>
    `;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${transcription.filename.replace(/\.[^/.]+$/, '')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAsPDF = () => {
    if (!transcription) return;
    
    const doc = new jsPDF();
    
    // Set font and add title
    doc.setFontSize(16);
    doc.text(transcription.filename, 20, 20);
    
    // Add metadata
    doc.setFontSize(12);
    doc.text(`Duration: ${formatDuration(transcription.duration)} | Words: ${transcription.wordCount}`, 20, 35);
    doc.text(`Generated on: ${new Date(transcription.createdAt).toLocaleDateString()}`, 20, 45);
    
    // Add separator line
    doc.line(20, 55, 190, 55);
    
    // Add transcription content
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(transcription.originalText, 170);
    doc.text(lines, 20, 65);
    
    // Save the PDF
    doc.save(`${transcription.filename.replace(/\.[^/.]+$/, '')}_transcript.pdf`);
    
    toast({
      title: "Download Complete",
      description: "Transcription downloaded as PDF file.",
    });
  };

  const downloadAsDocx = async () => {
    if (!transcription) return;
    
    try {
      // Use server-side DOCX generation to avoid browser compatibility issues
      const response = await fetch(`/api/transcriptions/${transcription.id}/download/docx`, {
        method: 'GET',
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to generate DOCX file');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${transcription.filename.replace(/\.[^/.]+$/, '')}_transcript.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Download Complete",
        description: "Transcription downloaded as DOCX file.",
      });
    } catch (error) {
      console.error('DOCX download error:', error);
      toast({
        title: "Download Failed",
        description: "Failed to generate DOCX file.",
        variant: "destructive",
      });
    }
  };



  if (!match) {
    return <div>Page not found</div>;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mb-4"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !transcription) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-red-600 dark:text-red-400">
                <h2 className="text-2xl font-bold mb-2">Error</h2>
                <p>Failed to load transcription. Please try again.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-900 dark:to-blue-900/20">
      <Header />
      <div className="py-8">
        <div className="max-w-6xl mx-auto px-4">
        <div className="mb-8">
          <Button 
            variant="ghost" 
            onClick={() => {
              const navigationSource = getNavigationSource();
              const targetRoute = navigationSource === 'audio-recordings' ? '/audio-recordings' : '/transcribe-files';
              setLocation(targetRoute);
            }}
            className="mb-6 hover:bg-white/50 dark:hover:bg-gray-800/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {getNavigationSource() === 'audio-recordings' ? 'Back to Audio Recordings' : 'Back to Transcriptions'}
          </Button>
          
          <div className="bg-white/80 dark:bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                {isRenaming ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={editedFilename}
                      onChange={(e) => setEditedFilename(e.target.value)}
                      className="text-2xl font-bold bg-white/50 dark:bg-gray-700/50 border-2 border-blue-200 dark:border-blue-700 focus:border-blue-400 dark:focus:border-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleSaveRename();
                        }
                      }}
                    />
                    <Button size="sm" onClick={handleSaveRename} className="bg-green-600 hover:bg-green-700">
                      <Save className="w-4 h-4" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setIsRenaming(false)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                      {transcription.filename}
                    </h1>
                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{formatDuration((transcription.sourceType === 'aws_s3_audio_recording' || transcription.sourceType === 'audio_recording') && audioRecording ? audioRecording.duration : transcription.duration)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        <span>{transcription.wordCount} words</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{format(new Date(transcription.createdAt), 'MMM d, yyyy')}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2 ml-4">

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRenaming(true)}
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Rename
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Transcription</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "{transcription.filename}"? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteTranscriptionMutation.mutate()}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex space-x-1">
                    <Button
                      variant={activeTab === 'transcript' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setActiveTab('transcript')}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Transcript
                    </Button>
                    <Button
                      variant={activeTab === 'summary' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setActiveTab('summary')}
                    >
                      <Sparkles className="w-4 h-4 mr-2" />
                      Summary
                    </Button>
                    <Button
                      variant={activeTab === 'chat' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setActiveTab('chat')}
                    >
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Chat
                    </Button>
                    <Button
                      variant={activeTab === 'email' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setActiveTab('email')}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Email
                    </Button>
                  </div>
                  <div className="flex space-x-2">
                    {activeTab === 'summary' && !summary && (
                      <Button
                        size="sm"
                        onClick={() => summarizeMutation.mutate()}
                        disabled={summarizeMutation.isPending}
                      >
                        {summarizeMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 mr-2" />
                        )}
                        Generate Summary
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {activeTab === 'transcript' && (
                  <div className="space-y-6">
                    {/* Audio Player Controls */}
                    {(transcription?.s3AudioUrl || transcription?.mp3Path || ((transcription?.sourceType === 's3_audio_recording' || transcription?.sourceType === 'audio_recording') && audioRecording)) ? (
                      <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-2">
                            <Volume2 className="w-5 h-5 text-blue-600" />
                            <div className="flex items-center space-x-2">
                              <h3 className="font-medium text-blue-700 dark:text-blue-300">Original Audio Playback</h3>
                              
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {isPlaying ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={pauseAudio}
                                className="text-red-600 border-red-200 hover:bg-red-50"
                              >
                                <Pause className="w-4 h-4 mr-2" />
                                Pause
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={playAudio}
                                disabled={!audioElement}
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                              >
                                <Play className="w-4 h-4 mr-2" />
                                Play
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          {/* Progress Bar */}
                          <div className="space-y-2">
                            <div className="flex justify-between text-xs text-blue-600 dark:text-blue-400">
                              <span>{formatTime(currentTime)}</span>
                              <span>{formatTime(duration)}</span>
                            </div>
                            <div 
                              className="w-full h-2 bg-blue-200 rounded-lg cursor-pointer dark:bg-blue-700"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const clickX = e.clientX - rect.left;
                                const newTime = (clickX / rect.width) * duration;
                                seekAudio(newTime);
                              }}
                            >
                              <div 
                                className="h-full bg-blue-600 rounded-lg transition-all duration-100"
                                style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-900/20 dark:to-blue-900/20 rounded-lg border border-gray-200 dark:border-gray-800">
                        <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
                          <Volume2 className="w-5 h-5" />
                          <p className="text-sm">Audio playback not available for this transcription. Upload a new file to enable audio playback.</p>
                        </div>
                      </div>
                    )}
                    
                    {/* Transcript Text */}
                    <div className="prose max-w-none">
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                        {transcription.originalText}
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'summary' && (
                  <div>
                    {summary ? (
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="font-semibold text-lg">Summary</h3>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(`${summary.summary}\n\nKey Points:\n• ${summary.keyPoints.join('\n• ')}`)}
                            >
                              <Copy className="w-4 h-4 mr-2" />
                              Copy All
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSummary(null);
                              }}
                            >
                              Regenerate
                            </Button>
                          </div>
                        </div>
                        <div>
                          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                            {summary.summary}
                          </p>
                        </div>
                        <Separator />
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <h3 className="font-semibold text-lg">Key Points</h3>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(summary.keyPoints.join('\n• '))}
                            >
                              <Copy className="w-4 h-4 mr-2" />
                              Copy Points
                            </Button>
                          </div>
                          <ul className="space-y-1">
                            {summary.keyPoints.map((point, index) => (
                              <li key={index} className="text-sm text-gray-700 dark:text-gray-300 flex items-start">
                                <span className="w-2 h-2 bg-blue-500 rounded-full mr-2 mt-2 flex-shrink-0"></span>
                                {point}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="text-center">
                          <Sparkles className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                          <h3 className="text-lg font-semibold mb-2">Generate AI Summary</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Choose a template and get an AI-generated summary with key points.
                          </p>
                        </div>

                        {/* Summary Template Selection */}
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="summary-template">Summary Template</Label>
                            <Dialog open={isTemplateDialogOpen && templateType === 'summary'} onOpenChange={(open) => {
                              setIsTemplateDialogOpen(open);
                              if (open) setTemplateType('summary');
                            }}>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Settings className="w-4 h-4 mr-2" />
                                  Manage Templates
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Summary Templates</DialogTitle>
                                  <DialogDescription>
                                    Create and manage custom summary templates
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4">
                                  <div>
                                    <Label htmlFor="template-name">Template Name</Label>
                                    <Input
                                      id="template-name"
                                      value={newTemplateName}
                                      onChange={(e) => setNewTemplateName(e.target.value)}
                                      placeholder="e.g., Meeting Notes"
                                    />
                                  </div>
                                  <div>
                                    <Label htmlFor="template-content">Template Content</Label>
                                    <Textarea
                                      id="template-content"
                                      value={newTemplateContent}
                                      onChange={(e) => setNewTemplateContent(e.target.value)}
                                      placeholder="Enter your custom summary prompt..."
                                      rows={4}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Quick Suggestions</Label>
                                    <div className="grid grid-cols-1 gap-2">
                                      {summaryTemplateSuggestions.map((suggestion, index) => (
                                        <Button
                                          key={index}
                                          variant="ghost"
                                          size="sm"
                                          className="justify-start text-left h-auto p-2"
                                          onClick={() => setNewTemplateContent(suggestion)}
                                        >
                                          <Lightbulb className="w-3 h-3 mr-2 flex-shrink-0" />
                                          <span className="text-xs">{suggestion}</span>
                                        </Button>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button variant="outline" onClick={() => setIsTemplateDialogOpen(false)}>
                                    Cancel
                                  </Button>
                                  <Button 
                                    onClick={() => {
                                      if (newTemplateName.trim() && newTemplateContent.trim()) {
                                        createTemplateMutation.mutate({
                                          name: newTemplateName.trim(),
                                          type: templateType,
                                          content: newTemplateContent.trim()
                                        });
                                      }
                                    }}
                                    disabled={!newTemplateName.trim() || !newTemplateContent.trim() || createTemplateMutation.isPending}
                                  >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add Template
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </div>
                          
                          <Select value={selectedSummaryTemplate} onValueChange={setSelectedSummaryTemplate}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="default">General Summary</SelectItem>
                              <SelectItem value="meeting">Meeting Summary</SelectItem>
                              <SelectItem value="interview">Interview Summary</SelectItem>
                              <SelectItem value="lecture">Lecture Summary</SelectItem>
                              <SelectItem value="podcast">Podcast Summary</SelectItem>
                              <SelectItem value="research">Research Summary</SelectItem>
                              {(userTemplates?.templates || [])
                                .filter((t: any) => t.type === 'summary')
                                .map((template: any) => (
                                  <SelectItem key={template.id} value={template.id.toString()}>
                                    {template.name} (Custom)
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>

                          <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                            <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                              {allSummaryTemplates[selectedSummaryTemplate] || summaryTemplates.default}
                            </p>
                          </div>
                        </div>

                        <Button 
                          onClick={() => summarizeMutation.mutate()} 
                          disabled={summarizeMutation.isPending}
                          className="w-full"
                        >
                          {summarizeMutation.isPending ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4 mr-2" />
                          )}
                          Generate Summary
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'chat' && (
                  <div className="space-y-4">
                    {/* Chat Header with Clear Button */}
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
                          <Label htmlFor="chat-template">Chat Template</Label>
                          <Dialog open={isTemplateDialogOpen && templateType === 'chat'} onOpenChange={(open) => {
                            setIsTemplateDialogOpen(open);
                            if (open) setTemplateType('chat');
                          }}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Settings className="w-4 h-4 mr-2" />
                                Manage Templates
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Chat Templates</DialogTitle>
                                <DialogDescription>
                                  Create and manage custom chat conversation starters
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <Label htmlFor="chat-template-name">Template Name</Label>
                                  <Input
                                    id="chat-template-name"
                                    value={newTemplateName}
                                    onChange={(e) => setNewTemplateName(e.target.value)}
                                    placeholder="e.g., Technical Analysis"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="chat-template-content">Template Content</Label>
                                  <Textarea
                                    id="chat-template-content"
                                    value={newTemplateContent}
                                    onChange={(e) => setNewTemplateContent(e.target.value)}
                                    placeholder="Enter your custom chat starter..."
                                    rows={4}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Quick Suggestions</Label>
                                  <div className="grid grid-cols-1 gap-2">
                                    {chatTemplateSuggestions.map((suggestion, index) => (
                                      <Button
                                        key={index}
                                        variant="ghost"
                                        size="sm"
                                        className="justify-start text-left h-auto p-2"
                                        onClick={() => setNewTemplateContent(suggestion)}
                                      >
                                        <Lightbulb className="w-3 h-3 mr-2 flex-shrink-0" />
                                        <span className="text-xs">{suggestion}</span>
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                              <DialogFooter>
                                <Button variant="outline" onClick={() => setIsTemplateDialogOpen(false)}>
                                  Cancel
                                </Button>
                                <Button 
                                  onClick={() => {
                                    if (newTemplateName.trim() && newTemplateContent.trim()) {
                                      createTemplateMutation.mutate({
                                        name: newTemplateName.trim(),
                                        type: templateType,
                                        content: newTemplateContent.trim()
                                      });
                                    }
                                  }}
                                  disabled={!newTemplateName.trim() || !newTemplateContent.trim() || createTemplateMutation.isPending}
                                >
                                  <Plus className="w-4 h-4 mr-2" />
                                  Add Template
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </div>
                        
                        <Select value={selectedChatTemplate} onValueChange={setSelectedChatTemplate}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="default">General Discussion</SelectItem>
                            <SelectItem value="analysis">Deep Analysis</SelectItem>
                            <SelectItem value="questions">Q&A Session</SelectItem>
                            <SelectItem value="actionable">Action Items</SelectItem>
                            <SelectItem value="creative">Creative Brainstorming</SelectItem>
                            <SelectItem value="critique">Critical Review</SelectItem>
                            {(userTemplates?.templates || [])
                              .filter((t: any) => t.type === 'chat')
                              .map((template: any) => (
                                <SelectItem key={template.id} value={template.id.toString()}>
                                  {template.name} (Custom)
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>

                        <div className="p-3 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-800">
                          <p className="text-xs text-green-700 dark:text-green-300 leading-relaxed">
                            {allChatTemplates[selectedChatTemplate] || chatTemplates.default}
                          </p>
                        </div>
                        
                        <Button 
                          onClick={() => {
                            const template = allChatTemplates[selectedChatTemplate] || chatTemplates.default;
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
                          <h3 className="text-lg font-semibold mb-2">Chat with AI</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Ask questions about your transcription content and get AI-powered insights.
                          </p>
                        </div>
                      ) : (
                        chatMessages.map((message, index) => (
                          <div
                            key={index}
                            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[80%] p-3 rounded-lg ${
                                message.role === 'user'
                                  ? 'bg-blue-500 text-white'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                              }`}
                            >
                              <div className="flex items-start justify-between">
                                <p className="text-sm whitespace-pre-wrap flex-1">{message.content}</p>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => copyToClipboard(message.content)}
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
                    <form onSubmit={handleChatSubmit} className="flex space-x-2">
                      <Input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask a question about the transcription..."
                        disabled={chatMutation.isPending}
                      />
                      <Button type="submit" disabled={!chatInput.trim() || chatMutation.isPending}>
                        <Send className="w-4 h-4" />
                      </Button>
                    </form>
                  </div>
                )}

                {activeTab === 'email' && !showEmailForm && (
                  <div className="space-y-4">
                    <div className="text-center py-8">
                      <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Generate Email</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
                        Generate professional emails based on your transcription content.
                      </p>
                      <div className="flex justify-center space-x-4">
                        <Button
                          onClick={() => {
                            setEmailType('student');
                            setEmailSubject('');
                            setEmailPrompt('');
                            setEmailContent('');
                            setShowEmailForm(true);
                          }}
                          disabled={generateEmailMutation.isPending}
                          className="flex-1 max-w-48"
                        >
                          Student Email
                        </Button>
                        <Button
                          onClick={() => {
                            setEmailType('professional');
                            setEmailSubject('');
                            setEmailPrompt('');
                            setEmailContent('');
                            setShowEmailForm(true);
                          }}
                          disabled={generateEmailMutation.isPending}
                          className="flex-1 max-w-48"
                        >
                          Business Email
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'email' && showEmailForm && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowEmailForm(false)}
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Back
                        </Button>
                        <h3 className="text-lg font-semibold">
                          Generate {emailType === 'student' ? 'Student' : 'Business'} Email
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="email-subject">Email Subject *</Label>
                        <Input
                          id="email-subject"
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                          placeholder={
                            emailType === 'student' 
                              ? "e.g., Follow-up on Today's Discussion" 
                              : "e.g., Meeting Summary and Action Items"
                          }
                          className="mt-1"
                        />
                      </div>

                      <div>
                        <Label htmlFor="email-prompt">Additional Instructions (Optional)</Label>
                        <Textarea
                          id="email-prompt"
                          value={emailPrompt}
                          onChange={(e) => setEmailPrompt(e.target.value)}
                          placeholder={
                            emailType === 'student' 
                              ? "e.g., Ask about specific assignment details, request office hours, mention upcoming deadline..."
                              : "e.g., Include action items, mention next meeting date, highlight key decisions made..."
                          }
                          rows={3}
                          className="mt-1"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Provide specific details you want included in the email
                        </p>
                      </div>

                      <Button
                        onClick={() => {
                          if (!emailSubject.trim()) {
                            toast({
                              title: "Subject Required",
                              description: "Please enter an email subject line.",
                              variant: "destructive",
                            });
                            return;
                          }
                          generateEmailMutation.mutate({ 
                            templateType: emailType, 
                            subject: emailSubject.trim(),
                            prompt: emailPrompt.trim()
                          });
                        }}
                        disabled={generateEmailMutation.isPending || !emailSubject.trim()}
                        className="w-full"
                      >
                        {generateEmailMutation.isPending ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 mr-2" />
                        )}
                        Generate Email
                      </Button>
                    </div>

                    {emailContent && (
                      <div className="space-y-2 mt-6">
                        <div className="flex items-center justify-between">
                          <Label>Generated Email</Label>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(emailContent)}
                          >
                            <Copy className="w-4 h-4 mr-2" />
                            Copy Email
                          </Button>
                        </div>
                        <Textarea
                          value={emailContent}
                          onChange={(e) => setEmailContent(e.target.value)}
                          rows={15}
                          className="text-sm"
                          placeholder="Generated email will appear here..."
                        />
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setEmailPrompt('');
                              setEmailContent('');
                            }}
                            className="flex-1"
                          >
                            Generate New Email
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowEmailForm(false);
                              setEmailContent('');
                              setEmailSubject('');
                              setEmailPrompt('');
                            }}
                            className="flex-1"
                          >
                            Start Over
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            

            

            <Card>
              <CardHeader>
                <CardTitle>Download Options</CardTitle>
                <CardDescription>
                  Export your transcription in different formats
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={downloadAsText}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Download as TXT
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={downloadAsPDF}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download as PDF
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={downloadAsDocx}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download as DOCX
                </Button>
              </CardContent>
            </Card>





            {transcription.audioUrl && (
              <Card>
                <CardHeader>
                  <CardTitle>Audio</CardTitle>
                </CardHeader>
                <CardContent>
                  <audio controls className="w-full">
                    <source src={transcription.audioUrl} type="audio/mpeg" />
                    Your browser does not support the audio element.
                  </audio>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
      </div>
      <Footer />
    </div>
  );
}