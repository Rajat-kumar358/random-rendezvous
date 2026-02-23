import { useState, useEffect } from "react";
import {
  Shield, FolderOpen, Star, Trash2, Clock, FileText, Plus,
  ChevronDown, ChevronRight, Home, Settings, LogOut, FolderPlus, X, User, FolderInput
} from "lucide-react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { folderAPI, type Folder } from "@/services/folderAPI";
import { getAuthToken, removeAuthToken } from "@/services/api";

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

  // Load folders from API
  useEffect(() => {
    loadFolders();
  }, []);

  const loadFolders = async () => {
    try {
      setLoading(true);
      const response = await folderAPI.getFolders();
      setFolders(response);
    } catch (err) {
      console.error("Failed to load folders:", err);
    } finally {
      setLoading(false);
    }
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
                    className={cn(
                      "group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                      activeFolder === folder._id
                        ? "bg-accent/10 text-accent font-medium"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <button
                      onClick={() => onFolderChange(folder._id)}
                      className="flex items-center gap-2 flex-1"
                    >
                      <FolderOpen className="w-4 h-4" style={{ color: folder.color }} />
                      <span className="truncate">{folder.name}</span>
                      {folder.isPinned && <Star className="w-3 h-3 text-accent flex-shrink-0" />}
                    </button>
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
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded transition-all"
                      title="Delete folder"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  </div>
                ))
              )}

              {/* New Folder button/input */}
              {showNewFolder ? (
                <div className="flex items-center gap-1 px-3 py-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Folder name"
                    className="flex-1 px-2 py-1 text-sm border rounded"
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
                  />
                  <button
                    onClick={handleCreateFolder}
                    className="p-1 text-accent hover:bg-accent/10 rounded"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => { setShowNewFolder(false); setNewFolderName(""); }}
                    className="p-1 text-muted-foreground hover:bg-secondary rounded"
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
    </aside>
  );
};

export default DashboardSidebar;
