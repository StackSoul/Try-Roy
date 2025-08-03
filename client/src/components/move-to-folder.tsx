import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FolderOpen, Folder } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Folder {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

interface MoveToFolderProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: 'transcription' | 'recording';
  itemId: number;
  itemName: string;
  currentFolderId?: number | null;
}

export default function MoveToFolder({ 
  isOpen, 
  onClose, 
  itemType, 
  itemId, 
  itemName, 
  currentFolderId 
}: MoveToFolderProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string>("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch folders based on item type
  const folderType = itemType === 'transcription' ? 'transcriptions' : 'recordings';
  const { data: foldersData, isLoading } = useQuery({
    queryKey: ["/api/folders", folderType],
    queryFn: () => fetch(`/api/folders?type=${folderType}`, { credentials: 'include' }).then(res => res.json()),
    refetchOnWindowFocus: false,
  });

  const folders = foldersData?.folders || [];

  // Move item mutation
  const moveItemMutation = useMutation({
    mutationFn: ({ folderId }: { folderId: number | null }) => {
      const endpoint = itemType === 'transcription' 
        ? `/api/transcriptions/${itemId}/move`
        : `/api/audio-recordings/${itemId}/move`;
      
      return apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({ folderId })
      });
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/folders", folderType] });
      queryClient.invalidateQueries({ queryKey: ["/api/transcriptions/files"] });
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
      
      onClose();
      setSelectedFolderId("");
      
      const actionText = selectedFolderId === "none" ? "removed from folder" : "moved to folder";
      toast({
        title: "Success",
        description: `${itemName} ${actionText} successfully`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: `Failed to move ${itemName}`,
        variant: "destructive",
      });
    },
  });

  const handleMove = () => {
    const folderId = selectedFolderId === "none" ? null : parseInt(selectedFolderId);
    moveItemMutation.mutate({ folderId });
  };

  const handleClose = () => {
    onClose();
    setSelectedFolderId("");
  };

  if (isLoading) {
    return null;
  }

  // Find current folder name for display
  const currentFolder = currentFolderId ? folders.find((f: Folder) => f.id === currentFolderId) : null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move to Folder</DialogTitle>
          <DialogDescription>
            Choose a folder for "{itemName}"
            {currentFolder && (
              <span className="block mt-1 text-sm text-gray-600 dark:text-gray-400">
                Currently in: {currentFolder.name}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <Select value={selectedFolderId} onValueChange={setSelectedFolderId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a folder" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">
                <div className="flex items-center space-x-2">
                  <FolderOpen className="h-4 w-4" />
                  <span>No folder (move to main list)</span>
                </div>
              </SelectItem>
              {folders.map((folder: Folder) => (
                <SelectItem key={folder.id} value={folder.id.toString()}>
                  <div className="flex items-center space-x-2">
                    <Folder className="h-4 w-4" />
                    <span>{folder.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleMove}
            disabled={!selectedFolderId || moveItemMutation.isPending}
          >
            {moveItemMutation.isPending ? "Moving..." : "Move"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}