import { useState, useEffect, useRef } from "react";
import {
  Shield, FolderOpen, Star, Trash2, Clock, FileText, Plus,
  ChevronDown, ChevronRight, Home, Settings, LogOut, FolderPlus, X, User, FolderInput, Lock, Users, MoreVertical, GripVertical
} from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { folderAPI, type Folder } from "@/services/folderAPI";
import { getAuthToken, removeAuthToken } from "@/services/api";
import FolderPasswordModal from "./FolderPasswordModal";
import FolderPermissionModal from "./FolderPermissionModal";

interface SidebarProps {
  activeFolder: string;
  onFolderChange: (folder: string) => void;
}

const DashboardSidebar = ({ activeFolder, onFolderChange }: SidebarProps) => {
  const navigate = useNavigate();
  const [foldersExpanded, setFoldersExpanded] = useState(true);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [storageUsed, setStorageUsed] = useState(0);
  const [storageLimit] = useState(5 * 1024 * 1024 * 1024); // 5GB
  
  // Modal states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  
  // Drag and drop states
  const [draggedFolder, setDraggedFolder] = useState<Folder | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);

  // Load folders from API
  useEffect(() => {
    loadFolders();
  }, []);

  const loadFolders = async () => {
    try {
      setLoading(true);
      const response = await folderAPI.getFolders();
      // Sort by sortOrder if available
      const sorted = [...response].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      setFolders(sorted);
    } catch (err) {
      console.error("Failed to load folders:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle drag start
  const handleDragStart = (e: React.DragEvent, folder: Folder) => {
    setDraggedFolder(folder);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', folder._id);
  };

  // Handle drag over
  const handleDragOver = (e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedFolder && draggedFolder._id !== folderId) {
      setDragOverFolder(folderId);
    }
  };

  // Handle drag leave
  const handleDragLeave = () => {
    setDragOverFolder(null);
  };

  // Handle drop
  const handleDrop = async (e: React.DragEvent, targetFolder: Folder) => {
    e.preventDefault();
    setDragOverFolder(null);
    
    if (!draggedFolder || draggedFolder._id === targetFolder._id) {
      setDraggedFolder(null);
      return;
    }

    // Reorder folders
    const draggedId = draggedFolder._id;
    const targetId = targetFolder._id;
    
    // Create new array with reordered items
    const newFolders = [...folders];
    const draggedIndex = newFolders.findIndex(f => f._id === draggedId);
    const targetIndex = newFolders.findIndex(f => f._id === targetId);
    
    if (draggedIndex === -1 || targetIndex === -1) {
      setDraggedFolder(null);
      return;
    }

    // Remove dragged item and insert at target position
    const [removed] = newFolders.splice(draggedIndex, 1);
    newFolders.splice(targetIndex, 0, removed);
    
    // Update local state immediately
    setFolders(newFolders);
    
    // Save new order to server
    try {
      const folderIds = newFolders.map(f => f._id);
      await folderAPI.reorderFolders(folderIds);
      toast.success("Folder order saved");
    } catch (err) {
      console.error("Failed to save folder order:", err);
      toast.error("Failed to save order");
      // Reload folders on error
      await loadFolders();
    }
    
    setDraggedFolder(null);
  };

  // Handle drag end
  const handleDragEnd = () => {
    setDraggedFolder(null);
    setDragOverFolder(null);
  };

  // Create new folder
  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      await folderAPI.createFolder(newFolderName.trim());
      setNewFolderName("");
      setShowNewFolder(false);
      await loadFolders();
    } catch (err) {
      console.error("Failed to create folder:", err);
    }
  };

  // Handle sign out
  const handleSignOut = () => {
    removeAuthToken();
    navigate("/login");
  };

  // Calculate storage percentage
  const storagePercent = (storageUsed / storageLimit) * 100;

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col shrink-0">
      {/* Logo */}
      <div className="h-16 px-5 flex items-center gap-2.5 border-b border-border">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gold-gradient flex items-center justify-center">
            <Shield className="w-4 h-4 text-accent-foreground" />
          </div>
          <span className="text-lg font-display font-bold text-foreground">DocVault</span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {/* Folders section */}
        <div>
          <button
            onClick={() => setFoldersExpanded(!foldersExpanded)}
            className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-3 w-full text-left"
          >
            {foldersExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            Folders
          </button>
          
          {foldersExpanded && (
            <div className="space-y-0.5">
              {/* All Documents */}
              <button
                onClick={() => onFolderChange("all")}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                  activeFolder === "all"
                    ? "bg-accent/10 text-accent font-medium"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Home className="w-4 h-4" />
                All Documents
              </button>

              {/* Dynamic folders from DB */}
              {loading ? (
                <div className="px-3 py-2 text-xs text-muted-foreground">Loading...</div>
              ) : (
                folders.map((folder) => (
                  <div
                    key={folder._id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, folder)}
                    onDragOver={(e) => handleDragOver(e, folder._id)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, folder)}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      "group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors cursor-move",
                      activeFolder === folder._id
                        ? "bg-accent/10 text-accent font-medium"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      dragOverFolder === folder._id && "border-2 border-dashed border-accent",
                      draggedFolder?._id === folder._id && "opacity-50"
                    )}
                  >
                    <GripVertical className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 cursor-grab" />
                    <button
                      onClick={() => onFolderChange(folder._id)}
                      className="flex items-center gap-2 flex-1"
                    >
                      <FolderOpen className="w-4 h-4" style={{ color: folder.color }} />
                      <span className="truncate">{folder.name}</span>
                      {folder.isPinned && <Star className="w-3 h-3 text-accent flex-shrink-0" />}
                      {folder.isPasswordProtected && <Lock className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
                    </button>
                    
                    {/* Folder Options Menu */}
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpen(menuOpen === folder._id ? null : folder._id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-secondary rounded transition-all"
                        title="Folder options"
                      >
                        <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                      
                      {/* Dropdown Menu */}
                      {menuOpen === folder._id && (
                        <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-lg shadow-lg py-1 z-50 min-w-[180px]">
                          <button
                            onClick={() => {
                              setSelectedFolder(folder);
                              setShowPasswordModal(true);
                              setMenuOpen(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-secondary transition-colors"
                          >
                            <Lock className="w-4 h-4" />
                            {folder.isPasswordProtected ? "Change Password" : "Set Password"}
                          </button>
                          {folder.isPasswordProtected && (
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                  await folderAPI.setPassword(folder._id, '', false);
                                  toast.success("Password removed");
                                  setFolders(prev => prev.map(f => 
                                    f._id === folder._id ? { ...f, isPasswordProtected: false } : f
                                  ));
                                } catch (err) {
                                  toast.error("Failed to remove password");
                                }
                                setMenuOpen(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-secondary transition-colors"
                            >
                              <Lock className="w-4 h-4" />
                              Remove Password
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedFolder(folder);
                              setShowPermissionModal(true);
                              setMenuOpen(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-secondary transition-colors"
                          >
                            <Users className="w-4 h-4" />
                            Permissions
                          </button>
                          <hr className="my-1 border-border" />
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (confirm(`Delete "${folder.name}"? It will go to trash.`)) {
                                try {
                                  await folderAPI.deleteFolder(folder._id);
                                  toast.success("Folder moved to trash");
                                  await loadFolders();
                                } catch (err) {
                                  toast.error("Failed to delete folder");
                                }
                              }
                              setMenuOpen(null);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-secondary transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {/* New Folder button/input */}
              {showNewFolder ? (
                <div className="flex items-center gap-2 px-3 py-2 bg-secondary rounded-lg">
                  <FolderOpen className="w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Enter folder name"
                    className="flex-1 px-2 py-1 text-sm border rounded bg-background"
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
                  />
                  <button
                    onClick={handleCreateFolder}
                    disabled={!newFolderName.trim()}
                    className="px-3 py-1 bg-accent text-accent-foreground text-sm rounded hover:bg-accent/90 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => { setShowNewFolder(false); setNewFolderName(""); }}
                    className="p-1 text-muted-foreground hover:bg-background rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setShowNewFolder(true)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                >
                  <FolderPlus className="w-4 h-4" />
                  New Folder
                </button>
              )}
            </div>
          )}
        </div>

        {/* Quick Access */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-3">
            Quick Access
          </p>
          <div className="space-y-0.5">
            <button
              onClick={() => onFolderChange("favorites")}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                activeFolder === "favorites"
                  ? "bg-accent/10 text-accent font-medium"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Star className="w-4 h-4" />
              Favorites
            </button>
            <button
              onClick={() => onFolderChange("trash")}
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                activeFolder === "trash"
                  ? "bg-accent/10 text-accent font-medium"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Trash2 className="w-4 h-4" />
              Trash
            </button>
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="p-3 border-t border-border space-y-1">
        {/* Storage usage */}
        <div className="px-3 py-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>Storage Used</span>
            <span>{(storageUsed / (1024 * 1024 * 1024)).toFixed(1)} GB / {(storageLimit / (1024 * 1024 * 1024)).toFixed(0)} GB</span>
          </div>
          <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
            <div 
              className="h-full bg-accent rounded-full" 
              style={{ width: `${Math.min(storagePercent, 100)}%` }} 
            />
          </div>
        </div>
        <Link 
          to="/profile"
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <User className="w-4 h-4" />
          Profile
        </Link>
        <button 
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {/* Folder Password Modal */}
      {selectedFolder && (
        <FolderPasswordModal
          folderId={selectedFolder._id}
          folderName={selectedFolder.name}
          isPasswordProtected={selectedFolder.isPasswordProtected || false}
          isOpen={showPasswordModal}
          onClose={() => {
            setShowPasswordModal(false);
            setSelectedFolder(null);
          }}
          onPasswordSet={(isProtected) => {
            setFolders(prev => prev.map(f => 
              f._id === selectedFolder._id ? { ...f, isPasswordProtected: isProtected } : f
            ));
          }}
        />
      )}

      {/* Folder Permission Modal */}
      {selectedFolder && (
        <FolderPermissionModal
          folderId={selectedFolder._id}
          folderName={selectedFolder.name}
          currentPermission={selectedFolder.permissions || 'owner'}
          isOpen={showPermissionModal}
          onClose={() => {
            setShowPermissionModal(false);
            setSelectedFolder(null);
          }}
          onPermissionChange={(permission) => {
            setFolders(prev => prev.map(f => 
              f._id === selectedFolder._id ? { ...f, permissions: permission } : f
            ));
          }}
        />
      )}
    </aside>
  );
};

export default DashboardSidebar;
