import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Search, 
  Filter, 
  Archive, 
  RotateCcw, 
  Trash2, 
  FileText, 
  Image, 
  FileJson,
  Calendar,
  SortAsc,
  SortDesc,
  ChevronLeft,
  ChevronRight,
  Library,
  FolderArchive,
  CheckCircle2,
  Clock,
  AlertCircle
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
}

interface LibraryFilters {
  search: string;
  contentType: string;
  status: string;
  fileType: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface LibraryResponse {
  documents: Document[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  statistics: {
    total: number;
    byContentType: Record<string, number>;
    byStatus: Record<string, number>;
    byFileType: Record<string, number>;
    recentActivity: number;
  };
  filters: {
    contentTypes: string[];
    statuses: string[];
    fileTypes: string[];
  };
}

export function DocumentLibrary() {
  const [filters, setFilters] = useState<LibraryFilters>({
    search: '',
    contentType: '',
    status: '',
    fileType: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDocuments, setSelectedDocuments] = useState<Set<number>>(new Set());
  const [showArchived, setShowArchived] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch document library
  const { data: libraryData, isLoading, error } = useQuery<LibraryResponse>({
    queryKey: ['/api/aws-s3/library', filters, currentPage],
    queryFn: () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
        ...Object.fromEntries(Object.entries(filters).filter(([_, value]) => value))
      });
      return apiRequest(`/api/aws-s3/library?${params}`);
    }
  });

  // Archive document mutation
  const archiveMutation = useMutation({
    mutationFn: (documentId: number) => 
      apiRequest(`/api/aws-s3/documents/${documentId}/archive`, { method: 'POST' }),
    onSuccess: () => {
      toast({ title: "Document archived successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/aws-s3/library'] });
    },
    onError: () => {
      toast({ title: "Failed to archive document", variant: "destructive" });
    }
  });

  // Restore document mutation
  const restoreMutation = useMutation({
    mutationFn: (documentId: number) => 
      apiRequest(`/api/aws-s3/documents/${documentId}/restore`, { method: 'POST' }),
    onSuccess: () => {
      toast({ title: "Document restored successfully" });
      queryClient.invalidateQueries({ queryKey: ['/api/aws-s3/library'] });
    },
    onError: () => {
      toast({ title: "Failed to restore document", variant: "destructive" });
    }
  });

  // Bulk operations mutation
  const bulkOperationMutation = useMutation({
    mutationFn: ({ operation, documentIds, params }: { 
      operation: string; 
      documentIds: number[]; 
      params?: any 
    }) => 
      apiRequest('/api/aws-s3/documents/bulk-operation', {
        method: 'POST',
        body: JSON.stringify({ operation, documentIds, params })
      }),
    onSuccess: (data) => {
      toast({ 
        title: `Bulk operation completed`,
        description: `${data.successful} successful, ${data.failed} failed`
      });
      setSelectedDocuments(new Set());
      queryClient.invalidateQueries({ queryKey: ['/api/aws-s3/library'] });
    },
    onError: () => {
      toast({ title: "Bulk operation failed", variant: "destructive" });
    }
  });

  const handleFilterChange = (key: keyof LibraryFilters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleSelectDocument = (documentId: number, checked: boolean) => {
    setSelectedDocuments(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(documentId);
      } else {
        newSet.delete(documentId);
      }
      return newSet;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && libraryData?.documents) {
      setSelectedDocuments(new Set(libraryData.documents.map(doc => doc.id)));
    } else {
      setSelectedDocuments(new Set());
    }
  };

  const handleBulkOperation = (operation: string, params?: any) => {
    if (selectedDocuments.size === 0) {
      toast({ title: "No documents selected", variant: "destructive" });
      return;
    }

    bulkOperationMutation.mutate({
      operation,
      documentIds: Array.from(selectedDocuments),
      params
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

  const getFileTypeIcon = (fileType: string) => {
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'tiff'].includes(fileType)) {
      return <Image className="h-4 w-4 text-blue-600" />;
    } else if (['json', 'xml', 'html', 'csv'].includes(fileType)) {
      return <FileJson className="h-4 w-4 text-purple-600" />;
    } else {
      return <FileText className="h-4 w-4 text-gray-600" />;
    }
  };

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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load document library. Please try again.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Library className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Document Library</h1>
          <Badge variant="outline">Phase 3: Content Library & Archive System</Badge>
        </div>
      </div>

      {/* Statistics Cards */}
      {libraryData?.statistics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{libraryData.statistics.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {libraryData.statistics.byStatus['completed'] || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Processing</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {libraryData.statistics.byStatus['processing'] || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {libraryData.statistics.recentActivity}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Search</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search documents..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Content Type</label>
              <Select value={filters.contentType} onValueChange={(value) => handleFilterChange('contentType', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All types</SelectItem>
                  <SelectItem value="documents">Documents</SelectItem>
                  <SelectItem value="generated-content">Generated Content</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All statuses</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Sort By</label>
              <div className="flex gap-2">
                <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange('sortBy', value)}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt">Date</SelectItem>
                    <SelectItem value="filename">Name</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleFilterChange('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
                >
                  {filters.sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Operations */}
      {selectedDocuments.size > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {selectedDocuments.size} document(s) selected
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkOperation('archive')}
                  disabled={bulkOperationMutation.isPending}
                >
                  <Archive className="h-4 w-4 mr-1" />
                  Archive
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleBulkOperation('restore')}
                  disabled={bulkOperationMutation.isPending}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Restore
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleBulkOperation('delete')}
                  disabled={bulkOperationMutation.isPending}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Documents List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Documents</CardTitle>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedDocuments.size === libraryData?.documents?.length && libraryData?.documents?.length > 0}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm text-muted-foreground">Select All</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading documents...</div>
          ) : libraryData?.documents?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No documents found. Upload your first document to get started.
            </div>
          ) : (
            <div className="space-y-4">
              {libraryData?.documents?.map((document) => (
                <div
                  key={document.id}
                  className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <Checkbox
                    checked={selectedDocuments.has(document.id)}
                    onCheckedChange={(checked) => handleSelectDocument(document.id, checked as boolean)}
                  />
                  
                  <div className="flex items-center gap-2">
                    {getFileTypeIcon(document.fileType)}
                    {getStatusIcon(document.processingStatus)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium truncate">{document.originalName || document.filename}</h3>
                      {document.archived && (
                        <Badge variant="secondary">
                          <FolderArchive className="h-3 w-3 mr-1" />
                          Archived
                        </Badge>
                      )}
                      <Badge variant="outline">{document.contentType}</Badge>
                      <Badge variant="outline">{document.processingStatus}</Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {formatFileSize(document.fileSize)} • {document.fileType.toUpperCase()} • {formatDate(document.createdAt)}
                      {document.wordCount && ` • ${document.wordCount.toLocaleString()} words`}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = `/documents/${document.id}`}
                    >
                      View Details
                    </Button>
                    {!document.archived ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => archiveMutation.mutate(document.id)}
                        disabled={archiveMutation.isPending}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => restoreMutation.mutate(document.id)}
                        disabled={restoreMutation.isPending}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {libraryData?.pagination && libraryData.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted-foreground">
                Showing {((libraryData.pagination.page - 1) * libraryData.pagination.limit) + 1} to {Math.min(libraryData.pagination.page * libraryData.pagination.limit, libraryData.pagination.total)} of {libraryData.pagination.total} documents
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={libraryData.pagination.page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-3 py-2 text-sm">
                  Page {libraryData.pagination.page} of {libraryData.pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(libraryData.pagination.totalPages, prev + 1))}
                  disabled={libraryData.pagination.page >= libraryData.pagination.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}