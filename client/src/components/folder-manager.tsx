import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Folder, FolderPlus, MoreVertical, Edit, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Folder {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

interface FolderManagerProps {
  children?: React.ReactNode;
  folderType?: 'transcriptions' | 'recordings';
  onFolderClick?: (folder: Folder) => void;
}

export default function FolderManager({ children, folderType = 'transcriptions', onFolderClick }: FolderManagerProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch folders
  const { data: foldersData, isLoading } = useQuery({
    queryKey: ["/api/folders", folderType],
    queryFn: () => fetch(`/api/folders?type=${folderType}`, { credentials: 'include' }).then(res => res.json()),
    refetchOnWindowFocus: false,
  });

  const folders = foldersData?.folders || [];

  // Create folder mutation
  const createFolderMutation = useMutation({
    mutationFn: (name: string) => apiRequest("/api/folders", {
      method: "POST",
      body: JSON.stringify({ name, type: folderType })
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders", folderType] });
      setIsCreateDialogOpen(false);
      setNewFolderName("");
      toast({
        title: "Success",
        description: "Folder created successfully",
      });
    },
    onError: (error: any) => {
      console.error("Folder creation error:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to create folder",
        variant: "destructive",
      });
    },
  });

  // Rename folder mutation
  const renameFolderMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      apiRequest(`/api/folders/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ name })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders", folderType] });
      setIsRenameDialogOpen(false);
      setSelectedFolder(null);
      setNewFolderName("");
      toast({
        title: "Success",
        description: "Folder renamed successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to rename folder",
        variant: "destructive",
      });
    },
  });

  // Delete folder mutation
  const deleteFolderMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/folders/${id}`, {
      method: "DELETE"
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders", folderType] });
      queryClient.invalidateQueries({ queryKey: ["/api/transcriptions/files"] });
      queryClient.invalidateQueries({ queryKey: ["/api/audio-recordings"] });
      setIsDeleteDialogOpen(false);
      setSelectedFolder(null);
      toast({
        title: "Success",
        description: "Folder deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete folder",
        variant: "destructive",
      });
    },
  });

  const handleCreateFolder = () => {
    if (newFolderName.trim()) {
      createFolderMutation.mutate(newFolderName.trim());
    }
  };

  const handleRenameFolder = () => {
    if (selectedFolder && newFolderName.trim()) {
      renameFolderMutation.mutate({ id: selectedFolder.id, name: newFolderName.trim() });
    }
  };

  const handleDeleteFolder = () => {
    if (selectedFolder) {
      deleteFolderMutation.mutate(selectedFolder.id);
    }
  };

  const openRenameDialog = (folder: Folder) => {
    setSelectedFolder(folder);
    setNewFolderName(folder.name);
    setIsRenameDialogOpen(true);
  };

  const openDeleteDialog = (folder: Folder) => {
    setSelectedFolder(folder);
    setIsDeleteDialogOpen(true);
  };

  if (isLoading) {
    return <div>Loading folders...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Folder management header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Folder className="h-5 w-5" />
          <h3 className="text-lg font-medium">Folders</h3>
        </div>
        <Button 
          onClick={() => setIsCreateDialogOpen(true)}
          size="sm"
          className="flex items-center space-x-2"
        >
          <FolderPlus className="h-4 w-4" />
          <span>New Folder</span>
        </Button>
      </div>

      {/* Folders list */}
      {folders.length > 0 ? (
        <div className="space-y-2">
          {folders.map((folder: Folder) => (
            <div key={folder.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
              <div 
                className="flex items-center space-x-3 cursor-pointer flex-1 p-2 -m-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                onClick={() => onFolderClick?.(folder)}
              >
                <Folder className="h-4 w-4 text-gray-500" />
                <span className="font-medium">{folder.name}</span>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => openRenameDialog(folder)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => openDeleteDialog(folder)}
                    className="text-red-600 dark:text-red-400"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <Folder className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No folders yet. Create your first folder to organize your recordings.</p>
        </div>
      )}

      {/* Create folder dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
            <DialogDescription>
              Enter a name for your new folder to organize your recordings and transcriptions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Folder name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleCreateFolder();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateFolder}
              disabled={!newFolderName.trim() || createFolderMutation.isPending}
            >
              {createFolderMutation.isPending ? "Creating..." : "Create Folder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename folder dialog */}
      <Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Folder</DialogTitle>
            <DialogDescription>
              Enter a new name for "{selectedFolder?.name}".
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Folder name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleRenameFolder();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRenameDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleRenameFolder}
              disabled={!newFolderName.trim() || renameFolderMutation.isPending}
            >
              {renameFolderMutation.isPending ? "Renaming..." : "Rename Folder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete folder confirmation dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Folder</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{selectedFolder?.name}"?
              <br /><br />
              <strong className="text-red-600 dark:text-red-400">
                Warning: This will remove all recordings and transcriptions from this folder. 
                The files will be moved back to your main list, but they won't be deleted.
              </strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteFolder}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={deleteFolderMutation.isPending}
            >
              {deleteFolderMutation.isPending ? "Deleting..." : "Delete Folder"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {children}
    </div>
  );
}