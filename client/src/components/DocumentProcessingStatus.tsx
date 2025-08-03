import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, CheckCircle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface DocumentProcessingStatusProps {
  documentId: number;
  filename: string;
  onProcessingComplete?: () => void;
}

interface DocumentStatus {
  id: number;
  filename: string;
  processingStatus: 'processing' | 'completed' | 'failed';
}

export function DocumentProcessingStatus({ documentId, filename, onProcessingComplete }: DocumentProcessingStatusProps) {
  const { toast } = useToast();
  const [initialStatus, setInitialStatus] = useState<'processing' | 'completed' | 'failed'>('processing');

  const { data: status, isLoading } = useQuery<DocumentStatus>({
    queryKey: ['/api/documents', documentId, 'status'],
    enabled: !!documentId,
    refetchInterval: (query) => {
      // Only poll if processing, stop when completed/failed
      return query.state.data?.processingStatus === 'processing' ? 2000 : false;
    },
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (status?.processingStatus && status.processingStatus !== initialStatus) {
      setInitialStatus(status.processingStatus);
      
      if (status.processingStatus === 'completed') {
        toast({
          title: "Processing Complete!",
          description: "Document has been processed and is ready for use.",
        });
        onProcessingComplete?.();
      } else if (status.processingStatus === 'failed') {
        toast({
          title: "Processing Failed",
          description: "Document processing encountered an error.",
          variant: "destructive"
        });
      }
    }
  }, [status, initialStatus, toast, onProcessingComplete]);

  if (isLoading) {
    return (
      <Badge variant="outline" className="flex items-center gap-2">
        <Clock className="h-3 w-3 animate-spin" />
        Checking status...
      </Badge>
    );
  }

  if (!status) {
    return null;
  }

  const getStatusBadge = () => {
    switch (status.processingStatus) {
      case 'processing':
        return (
          <Badge variant="outline" className="flex items-center gap-2 bg-blue-50 text-blue-700 border-blue-200">
            <Clock className="h-3 w-3 animate-spin" />
            Processing...
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="outline" className="flex items-center gap-2 bg-green-50 text-green-700 border-green-200">
            <CheckCircle className="h-3 w-3" />
            Processed
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="outline" className="flex items-center gap-2 bg-red-50 text-red-700 border-red-200">
            <XCircle className="h-3 w-3" />
            Processing failed
          </Badge>
        );
      default:
        return null;
    }
  };

  return getStatusBadge();
}