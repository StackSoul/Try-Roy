import React, { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
// Traditional upload dropzone import removed
import { CloudUpload, FileAudio, FileVideo, Loader2, Download, Trash2, Clock, History, FileText, Edit, MoreHorizontal, ExternalLink, File, FolderOpen, Search, Settings } from "lucide-react";
import AWSS3Upload from "@/components/aws-s3-upload";
import FolderManager from "@/components/folder-manager";
import FolderContents from "@/components/folder-contents";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/components/ui/dropdown-menu";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import jsPDF from 'jspdf';
import MoveToFolder from "@/components/move-to-folder";
// Dynamic import for DOCX to avoid bundling issues

interface Folder {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

interface FileUploadProps {
  onTranscriptionComplete: (result: any) => void;
  onProcessingStateChange: (isProcessing: boolean) => void;
  showFolderManagement?: boolean;
  selectedFolder?: Folder | null;
  setSelectedFolder?: (folder: Folder | null) => void;
}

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
  folderId?: number | null;
}

export default function FileUpload({ onTranscriptionComplete, onProcessingStateChange, showFolderManagement = false, selectedFolder, setSelectedFolder }: FileUploadProps) {
  // Traditional upload state removed - only AWS S3 upload now
  
  const [isProcessingTranscription, setIsProcessingTranscription] = useState(false);

  const [renamingTranscription, setRenamingTranscription] = useState<number | null>(null);
  const [newFilename, setNewFilename] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [transcriptionToDelete, setTranscriptionToDelete] = useState<number | null>(null);
  
  // Move to folder state
  const [moveToFolderOpen, setMoveToFolderOpen] = useState(false);
  const [selectedTranscriptionForMove, setSelectedTranscriptionForMove] = useState<Transcription | null>(null);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  
  const { toast } = useToast();

  // AWS S3 upload handlers
  const handleAWSS3UploadComplete = async (s3Url: string, file: File) => {
    setIsProcessingTranscription(true);
    onProcessingStateChange(true);
    
    try {
      // Send S3 URL to backend for transcription
      const response = await apiRequest('/api/aws-s3/transcription', {
        method: 'POST',
        body: JSON.stringify({
          s3Url,
          filename: file.name,
          fileSize: file.size,
          folderId: selectedFolder?.id || null
        })
      });

      if (response.transcriptionId) {
        toast({
          title: "Processing started",
          description: "Your file is being transcribed. Check back in a few minutes.",
        });
        
        // Poll for completion
        pollForTranscriptionCompletion(response.transcriptionId);
      }
      
    } catch (error) {
      console.error("Error starting AWS S3 transcription:", error);
      toast({
        variant: "destructive",
        title: "Processing failed",
        description: error instanceof Error ? error.message : "Failed to start transcription",
      });
      setIsProcessingTranscription(false);
      onProcessingStateChange(false);
    }
  };

  const handleAWSS3UploadError = (error: string) => {
    toast({
      variant: "destructive",
      title: "Upload failed",
      description: error,
    });
  };

  // Poll for transcription completion
  const pollForTranscriptionCompletion = async (transcriptionId: number) => {
    const maxAttempts = 30; // 5 minutes max
    let attempts = 0;
    
    const checkCompletion = async () => {
      try {
        const response = await apiRequest(`/api/transcriptions/${transcriptionId}`);
        
        if (response.processingStatus === 'completed') {
          setIsProcessingTranscription(false);
          onProcessingStateChange(false);
          onTranscriptionComplete(response);
          queryClient.invalidateQueries({ queryKey: ["/api/user/transcriptions"] });
          toast({
            title: "Transcription complete!",
            description: `${response.filename} has been successfully transcribed.`,
          });
          return;
        } else if (response.processingStatus === 'failed') {
          throw new Error('Transcription failed');
        }
        
        // Continue polling
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(checkCompletion, 10000); // Check every 10 seconds
        } else {
          throw new Error('Transcription timed out');
        }
        
      } catch (error) {
        setIsProcessingTranscription(false);
        onProcessingStateChange(false);
        toast({
          variant: "destructive",
          title: "Transcription failed",
          description: error instanceof Error ? error.message : "Unknown error occurred",
        });
      }
    };
    
    checkCompletion();
  };

  // Traditional upload functions completely removed - only AWS S3 upload now

  // Fetch only file upload transcriptions
  const { data: transcriptionsData, isLoading } = useQuery({
    queryKey: ["/api/transcriptions/files"],
    refetchInterval: 5000, // Refresh every 5 seconds to show new transcriptions
  });

  // Sort transcriptions with latest on top
  const transcriptions = ((transcriptionsData as { transcriptions: Transcription[] })?.transcriptions || [])
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Filter transcriptions based on search query
  const filteredTranscriptions = transcriptions.filter((transcription) =>
    transcription.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
    transcription.originalText.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Download as text
  const downloadTranscript = (transcription: Transcription) => {
    const blob = new Blob([transcription.originalText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${transcription.filename.replace(/\.[^/.]+$/, '')}_transcript.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Download as PDF
  const downloadPDF = (transcription: Transcription) => {
    const doc = new jsPDF();
    
    // Set font and size
    doc.setFontSize(16);
    doc.text(`Transcription: ${transcription.filename}`, 20, 20);
    
    // Add metadata
    doc.setFontSize(12);
    doc.text(`Generated on: ${format(new Date(), "MMM d, yyyy 'at' h:mm a")}`, 20, 35);
    doc.text(`Duration: ${formatTime(transcription.duration)}`, 20, 45);
    doc.text(`Words: ${transcription.wordCount}`, 20, 55);
    
    // Add a line separator
    doc.line(20, 65, 190, 65);
    
    // Add transcription content
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(transcription.originalText, 170);
    doc.text(lines, 20, 75);
    
    // Save the PDF
    doc.save(`${transcription.filename.replace(/\.[^/.]+$/, '')}_transcript.pdf`);
    
    toast({
      title: "Download Complete",
      description: "Transcription downloaded as PDF file.",
    });
  };

  // Download as DOCX
  const downloadDOCX = async (transcription: Transcription) => {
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



  // Rename transcription mutation
  const renameMutation = useMutation({
    mutationFn: async ({ id, filename }: { id: number; filename: string }) => {
      return await apiRequest(`/api/transcriptions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ filename })
      });
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/transcriptions/files"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/transcriptions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transcriptions", id] });
      setRenamingTranscription(null);
      setNewFilename("");
      toast({
        title: "Renamed successfully",
        description: "Transcription filename has been updated.",
      });
    },
    onError: (error) => {
      console.error('Rename error:', error);
      toast({
        title: "Error",
        description: "Failed to rename transcription.",
        variant: "destructive",
      });
    },
  });

  // Delete transcription mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/transcriptions/${id}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transcriptions/files"] });
      setDeleteConfirmOpen(false);
      setTranscriptionToDelete(null);
      toast({
        title: "Deleted successfully",
        description: "Transcription has been removed.",
      });
    },
    onError: (error) => {
      console.error('Delete error:', error);
      toast({
        title: "Error",
        description: "Failed to delete transcription.",
        variant: "destructive",
      });
    },
  });

  // Handle rename
  const handleRename = (transcription: Transcription) => {
    setRenamingTranscription(transcription.id);
    setNewFilename(transcription.filename);
  };

  const confirmRename = () => {
    if (renamingTranscription && newFilename.trim()) {
      renameMutation.mutate({ id: renamingTranscription, filename: newFilename.trim() });
    }
  };

  // Handle delete
  const handleDelete = (transcription: Transcription) => {
    setTranscriptionToDelete(transcription.id);
    setDeleteConfirmOpen(true);
  };

  // Handle move to folder
  const handleMoveToFolder = (transcription: Transcription) => {
    setSelectedTranscriptionForMove(transcription);
    setMoveToFolderOpen(true);
  };

  const confirmDelete = () => {
    if (transcriptionToDelete) {
      deleteMutation.mutate(transcriptionToDelete);
    }
  };

  const formatTime = (seconds: number) => {
    // Handle edge cases for invalid or missing duration
    if (!seconds || isNaN(seconds) || seconds <= 0) {
      return '0:00';
    }
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Traditional upload onDrop handler removed - only AWS S3 upload now

  // Traditional upload dropzone completely removed - only AWS S3 upload

  // Traditional upload progress component completely removed

  return (
    <div className="space-y-6">
      {/* File Upload Area */}
      <Card className="bg-white shadow-lg border border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CloudUpload className="h-5 w-5" />
            <span>Upload Files for Transcription</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            
            
            <AWSS3Upload
              onUploadComplete={handleAWSS3UploadComplete}
              onUploadError={handleAWSS3UploadError}
              disabled={isProcessingTranscription}
            />
            
            {isProcessingTranscription && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin text-yellow-600" />
                  <span className="text-sm font-medium text-yellow-800">Processing transcription...</span>
                </div>
                <p className="text-xs text-yellow-700 mt-1">
                  Your file is being transcribed. This typically takes 1-3 minutes.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      {/* Uploaded Files List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <History className="h-5 w-5" />
              <span>Your Transcribed Files</span>
            </div>
            <Badge variant="secondary">{filteredTranscriptions.length}</Badge>
          </CardTitle>
          <div className="flex items-center space-x-2 pt-4">
            <Search className="h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search transcriptions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse border rounded-lg p-4">
                  <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : transcriptions.length === 0 ? (
            <div className="text-center py-8">
              <CloudUpload className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No transcriptions yet</h3>
              <p className="text-slate-500">Upload your first audio or video file to get started.</p>
            </div>
          ) : filteredTranscriptions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-500">
                No transcriptions found matching "{searchQuery}". Try a different search term.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-600">
                      <input type="checkbox" className="rounded border-slate-300" />
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Name</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Uploaded</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Duration</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTranscriptions.map((transcription) => (
                    <tr 
                      key={transcription.id}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                        <td className="py-3 px-4">
                          <input type="checkbox" className="rounded border-slate-300" />
                        </td>
                        <td className="py-3 px-4">
                          {renamingTranscription === transcription.id ? (
                            <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                              <Input
                                value={newFilename}
                                onChange={(e) => setNewFilename(e.target.value)}
                                className="h-8"
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter') {
                                    e.stopPropagation();
                                    confirmRename();
                                  }
                                  if (e.key === 'Escape') {
                                    e.stopPropagation();
                                    setRenamingTranscription(null);
                                    setNewFilename("");
                                  }
                                }}
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                              />
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  confirmRename();
                                }}
                                disabled={renameMutation.isPending || !newFilename.trim()}
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRenamingTranscription(null);
                                  setNewFilename("");
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div>
                              <button
                                onClick={() => window.location.href = `/transcription/${transcription.id}`}
                                className="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 hover:underline text-left"
                              >
                                {transcription.filename}
                              </button>
                              <div className="text-sm text-slate-500 truncate max-w-xs">
                                {transcription.originalText}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-600">
                          {format(new Date(transcription.createdAt), "MMM d, yyyy, h:mm a")}
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-600">
                          {formatTime(transcription.duration)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-sm text-green-600 font-medium">Completed</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuSub>
                                  <DropdownMenuSubTrigger>
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </DropdownMenuSubTrigger>
                                  <DropdownMenuSubContent>
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        downloadTranscript(transcription);
                                      }}
                                    >
                                      <File className="h-4 w-4 mr-2" />
                                      Text (.txt)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        downloadPDF(transcription);
                                      }}
                                    >
                                      <FileText className="h-4 w-4 mr-2" />
                                      PDF (.pdf)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        downloadDOCX(transcription);
                                      }}
                                    >
                                      <FileText className="h-4 w-4 mr-2" />
                                      Word (.docx)
                                    </DropdownMenuItem>
                                  </DropdownMenuSubContent>
                                </DropdownMenuSub>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.location.href = `/transcription/${transcription.id}`;
                                  }}
                                >
                                  <ExternalLink className="h-4 w-4 mr-2" />
                                  Open Transcript
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRename(transcription);
                                  }}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Rename
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveToFolder(transcription);
                                  }}
                                >
                                  <FolderOpen className="h-4 w-4 mr-2" />
                                  Move to Folder
                                </DropdownMenuItem>

                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(transcription);
                                  }}
                                  className="text-red-600 hover:text-red-800"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      {/* Folder Management - only show if enabled */}
      {showFolderManagement && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FolderOpen className="h-5 w-5" />
              <span>Folder Management</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedFolder ? (
              <FolderContents
                folderId={selectedFolder.id}
                folderName={selectedFolder.name}
                folderType="transcriptions"
                onBack={() => setSelectedFolder && setSelectedFolder(null)}
              />
            ) : (
              <FolderManager
                folderType="transcriptions"
                onFolderClick={(folder) => setSelectedFolder && setSelectedFolder(folder)}
              />
            )}
          </CardContent>
        </Card>
      )}
      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transcription</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this transcription? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Move to Folder Dialog */}
      {selectedTranscriptionForMove && (
        <MoveToFolder
          isOpen={moveToFolderOpen}
          onClose={() => {
            setMoveToFolderOpen(false);
            setSelectedTranscriptionForMove(null);
          }}
          itemType="transcription"
          itemId={selectedTranscriptionForMove.id}
          itemName={selectedTranscriptionForMove.filename}
          currentFolderId={selectedTranscriptionForMove.folderId}
        />
      )}
    </div>
  );
}
