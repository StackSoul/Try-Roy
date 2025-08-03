import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SaveContentParams {
  subjectId: number;
  contentType: 'quiz' | 'flashcards' | 'notes';
  title: string;
  content: any;
  metadata?: any;
  updateExisting?: boolean; // New parameter to enable updating existing content
}

export function useSaveContent() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: SaveContentParams) => {
      return apiRequest('/api/saved-content', {
        method: 'POST',
        body: JSON.stringify(params)
      });
    },
    onSuccess: () => {
      // Invalidate saved content queries
      queryClient.invalidateQueries({ queryKey: ['/api/saved-content'] });
      queryClient.invalidateQueries({ queryKey: ['/api/subjects'] });
      
      toast({
        title: "Content saved",
        description: "Your educational content has been saved to your library.",
      });
    },
    onError: (error) => {
      console.error('Error saving content:', error);
      toast({
        title: "Save failed",
        description: "Failed to save content to your library.",
        variant: "destructive",
      });
    }
  });
}

// Hook to get saved content for a subject
export function useSubjectSavedContent(subjectId: number, contentType?: 'quiz' | 'flashcards' | 'notes') {
  const queryKey = contentType 
    ? [`/api/subjects/${subjectId}/saved-content`, contentType]
    : [`/api/subjects/${subjectId}/saved-content`];

  return useQuery({
    queryKey,
    queryFn: async () => {
      const url = contentType 
        ? `/api/subjects/${subjectId}/saved-content?contentType=${contentType}`
        : `/api/subjects/${subjectId}/saved-content`;
      
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch saved content');
      return response.json();
    }
  });
}

// Hook to load specific saved content
export function useLoadSavedContent(contentId: number) {
  return useQuery({
    queryKey: [`/api/saved-content/${contentId}`],
    queryFn: async () => {
      const response = await fetch(`/api/saved-content/${contentId}`);
      if (!response.ok) throw new Error('Failed to fetch saved content');
      return response.json();
    },
    enabled: !!contentId
  });
}