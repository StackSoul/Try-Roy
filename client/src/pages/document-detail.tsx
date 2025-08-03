import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  FileText, 
  MessageCircle, 
  HelpCircle, 
  CreditCard,
  Calendar,
  Database,
  Download,
  Archive,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { DocumentChat } from "@/components/document-chat";
import { QuizGenerator } from "@/components/quiz-generator";
import { FlashcardGenerator } from "@/components/flashcard-generator";

interface Document {
  id: number;
  filename: string;
  originalName: string;
  fileType: string;
  fileSize: number;
  contentType: string;
  processingStatus: string;
  archived: boolean;
  createdAt: string;
  archivedAt?: string;
  originalText?: string;
  wordCount?: number;
  s3Url?: string;
  s3Key?: string;
  extractedAt?: string;
  processingTime?: number;
}

export function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");

  const { data: document, isLoading, error } = useQuery<Document>({
    queryKey: ['/api/aws-s3/documents', id],
    queryFn: () => apiRequest(`/api/aws-s3/documents/${id}`),
    enabled: !!id
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'processing':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'processing':
        return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
      case 'failed':
        return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      default:
        return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load document. Please try again or return to the library.
          </AlertDescription>
        </Alert>
        <Button onClick={() => setLocation('/library')} className="mt-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Library
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading document...</span>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Document not found.
          </AlertDescription>
        </Alert>
        <Button onClick={() => setLocation('/library')} className="mt-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Library
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => setLocation('/library')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Library
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{document.originalName || document.filename}</h1>
            <div className="flex items-center gap-2 mt-1">
              {getStatusIcon(document.processingStatus)}
              <Badge className={getStatusColor(document.processingStatus)}>
                {document.processingStatus}
              </Badge>
              <Badge variant="outline">{document.contentType}</Badge>
              {document.archived && (
                <Badge variant="secondary">
                  <Archive className="h-3 w-3 mr-1" />
                  Archived
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {document.s3Url && (
            <Button variant="outline" asChild>
              <a href={document.s3Url} target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-2" />
                Download
              </a>
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-2" disabled={document.processingStatus !== 'completed'}>
            <MessageCircle className="h-4 w-4" />
            AI Chat
          </TabsTrigger>
          <TabsTrigger value="quiz" className="flex items-center gap-2" disabled={document.processingStatus !== 'completed'}>
            <HelpCircle className="h-4 w-4" />
            Quiz
          </TabsTrigger>
          <TabsTrigger value="flashcards" className="flex items-center gap-2" disabled={document.processingStatus !== 'completed'}>
            <CreditCard className="h-4 w-4" />
            Flashcards
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Document Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Document Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">File Name:</span>
                    <p className="text-muted-foreground mt-1">{document.filename}</p>
                  </div>
                  <div>
                    <span className="font-medium">Original Name:</span>
                    <p className="text-muted-foreground mt-1">{document.originalName}</p>
                  </div>
                  <div>
                    <span className="font-medium">File Type:</span>
                    <p className="text-muted-foreground mt-1">{document.fileType.toUpperCase()}</p>
                  </div>
                  <div>
                    <span className="font-medium">File Size:</span>
                    <p className="text-muted-foreground mt-1">{formatFileSize(document.fileSize)}</p>
                  </div>
                  <div>
                    <span className="font-medium">Content Type:</span>
                    <p className="text-muted-foreground mt-1">{document.contentType}</p>
                  </div>
                  {document.wordCount && (
                    <div>
                      <span className="font-medium">Word Count:</span>
                      <p className="text-muted-foreground mt-1">{document.wordCount.toLocaleString()} words</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Processing Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="font-medium">Upload Date:</span>
                    <p className="text-muted-foreground mt-1">{formatDate(document.createdAt)}</p>
                  </div>
                  {document.extractedAt && (
                    <div>
                      <span className="font-medium">Processed Date:</span>
                      <p className="text-muted-foreground mt-1">{formatDate(document.extractedAt)}</p>
                    </div>
                  )}
                  {document.processingTime && (
                    <div>
                      <span className="font-medium">Processing Time:</span>
                      <p className="text-muted-foreground mt-1">{document.processingTime.toFixed(2)} seconds</p>
                    </div>
                  )}
                  {document.archivedAt && (
                    <div>
                      <span className="font-medium">Archived Date:</span>
                      <p className="text-muted-foreground mt-1">{formatDate(document.archivedAt)}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Document Content Preview */}
          {document.originalText && (
            <Card>
              <CardHeader>
                <CardTitle>Content Preview</CardTitle>
                <CardDescription>
                  First 1000 characters of extracted text
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                    {document.originalText.substring(0, 1000)}
                    {document.originalText.length > 1000 && '...'}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Status Alert */}
          {document.processingStatus !== 'completed' && (
            <Alert>
              <Database className="h-4 w-4" />
              <AlertDescription>
                {document.processingStatus === 'processing' && 
                  "Document is still being processed. AI features will be available once processing is complete."
                }
                {document.processingStatus === 'failed' && 
                  "Document processing failed. Please try uploading the document again or contact support."
                }
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        <TabsContent value="chat">
          <DocumentChat 
            documentId={document.id} 
            documentName={document.originalName || document.filename}
          />
        </TabsContent>

        <TabsContent value="quiz">
          <QuizGenerator 
            documentId={document.id} 
            documentName={document.originalName || document.filename}
          />
        </TabsContent>

        <TabsContent value="flashcards">
          <FlashcardGenerator 
            documentId={document.id} 
            documentName={document.originalName || document.filename}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}