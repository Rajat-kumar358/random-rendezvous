import { useState, useEffect, useCallback, useMemo } from "react";
import {
  FileText, Image, File, MoreVertical, Star, Share2, Download,
  Upload, Plus, Trash2, Eye, Edit, FolderInput, X, Folder as FolderIcon,
  ExternalLink, Tag, FolderClosed, ChevronLeft, ChevronRight, Copy, Check
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { documentAPI, type Document } from "@/services/documentAPI";
import { folderAPI, type Folder } from "@/services/folderAPI";

interface DocGridProps {
  activeFolder: string;
  searchQuery: string;
  viewMode: "grid" | "list";
  filters: {
    docType: string;
    dateRange: string;
    sortBy: string;
  };
}

const getIcon = (type: string) => {
  switch (type) {
    case "pdf": return FileText;
    case "image": return Image;
    default: return File;
  }
};

const getTypeColor = (type: string) => {
  switch (type) {
    case "pdf": return "bg-destructive/10 text-destructive";
    case "image": return "bg-vault-info/10 text-vault-info";
    default: return "bg-muted text-muted-foreground";
  }
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

const formatDate = (date: string): string => {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const DocumentGrid = ({ activeFolder, searchQuery, viewMode, filters }: DocGridProps) => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [viewModeState, setViewModeState] = useState<"all" | "favorites" | "trash">("all");
  const [dragActive, setDragActive] = useState(false);
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [editName, setEditName] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editExpiryDate, setEditExpiryDate] = useState("");
  const [editIssueDate, setEditIssueDate] = useState("");
  
  // Preview state
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  
  // Share state
  const [shareDoc, setShareDoc] = useState<Document | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [copied, setCopied] = useState(false);
  
  // Batch operations state
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchAction, setBatchAction] = useState<"move" | "tag">("move");
  const [batchFolderId, setBatchFolderId] = useState("");
  const [batchTags, setBatchTags] = useState("");
  
  // Storage analytics state
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [storageStats, setStorageStats] = useState({
    totalSize: 0,
    docCount: 0,
    typeBreakdown: { pdf: 0, image: 0, document: 0, other: 0 }
  });

  // Load documents based on view mode
  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      
      let folderId: string | null = null;
      if (activeFolder !== "all" && activeFolder !== "favorites" && activeFolder !== "trash") {
        folderId = activeFolder;
      }

      const params: any = {
        folderId,
        limit: 100,
      };

      if (viewModeState === "favorites") {
        params.favorite = true;
      } else if (viewModeState === "trash") {
        params.deleted = "true";
      }

      if (searchQuery) {
        params.search = searchQuery;
      }

      // Apply filters
      if (filters.docType && filters.docType !== "all") {
        params.type = filters.docType;
      }

      const response = await documentAPI.getDocuments(params);
      setDocuments(response.documents);
      
      // Calculate storage stats
      const stats = {
        totalSize: response.documents.reduce((sum: number, doc: Document) => sum + doc.size, 0),
        docCount: response.documents.length,
        typeBreakdown: { pdf: 0, image: 0, document: 0, other: 0 } as any
      };
      response.documents.forEach((doc: Document) => {
        stats.typeBreakdown[doc.docType as keyof typeof stats.typeBreakdown]++;
      });
      setStorageStats(stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [activeFolder, searchQuery, viewModeState, filters.docType]);

  // Load folders
  const loadFolders = useCallback(async () => {
    try {
      // When in trash view, load trash folders
      if (activeFolder === "trash" || viewModeState === "trash") {
        const trashData = await folderAPI.getTrash();
        setFolders(trashData.folders);
      } else {
        const folderId = activeFolder !== "all" && activeFolder !== "favorites" && activeFolder !== "trash" 
          ? activeFolder 
          : undefined;
        const response = await folderAPI.getFolders(folderId);
        setFolders(response);
      }
    } catch (err) {
      console.error("Failed to load folders:", err);
    }
  }, [activeFolder, viewModeState]);

  // Handle restore folder
  const handleRestoreFolder = async (folderId: string) => {
    try {
      await folderAPI.restoreFolder(folderId);
      toast.success("Folder restored");
      loadFolders();
    } catch (err) {
      toast.error("Failed to restore folder");
    }
  };

  // Handle permanent delete folder
  const handlePermanentDeleteFolder = async (folderId: string) => {
    try {
      await folderAPI.permanentDeleteFolder(folderId);
      toast.success("Folder permanently deleted");
      loadFolders();
    } catch (err) {
      toast.error("Failed to delete folder");
    }
  };

  // Sync viewMode with activeFolder and trigger reload
  useEffect(() => {
    let newMode: "all" | "favorites" | "trash" = "all";
    if (activeFolder === "trash") {
      newMode = "trash";
    } else if (activeFolder === "favorites") {
      newMode = "favorites";
    }
    setViewModeState(newMode);
  }, [activeFolder]);

  // Load documents and folders when viewMode, activeFolder or searchQuery changes
  useEffect(() => {
    loadDocuments();
    loadFolders();
  }, [activeFolder, viewModeState, searchQuery, filters.docType]);

  // Filter and sort documents on client-side for date range and sort options
  const processedDocuments = useMemo(() => {
    let filtered = [...documents];

    // Filter by view mode
    filtered = filtered.filter(doc => {
      if (viewModeState === "favorites" && !doc.isFavorite) return false;
      if (viewModeState === "trash" && !doc.isDeleted) return false;
      if (viewModeState === "all" && doc.isDeleted) return false;
      return true;
    });

    // Filter by date range
    if (filters.dateRange && filters.dateRange !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter(doc => {
        const docDate = new Date(doc.createdAt);
        
        switch (filters.dateRange) {
          case "today":
            return docDate >= today;
          case "week":
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            return docDate >= weekAgo;
          case "month":
            const monthAgo = new Date(today);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            return docDate >= monthAgo;
          case "year":
            const yearAgo = new Date(today);
            yearAgo.setFullYear(yearAgo.getFullYear() - 1);
            return docDate >= yearAgo;
          default:
            return true;
        }
      });
    }

    // Sort documents
    if (filters.sortBy) {
      filtered.sort((a, b) => {
        switch (filters.sortBy) {
          case "newest":
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          case "oldest":
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          case "name_asc":
            return a.name.localeCompare(b.name);
          case "name_desc":
            return b.name.localeCompare(a.name);
          case "size":
            return b.size - a.size;
          default:
            return 0;
        }
      });
    }

    return filtered;
  }, [documents, viewModeState, filters.dateRange, filters.sortBy]);

  // Handle file upload
  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    try {
      setUploading(true);
      const folderId = activeFolder !== "all" && activeFolder !== "favorites" && activeFolder !== "trash"
        ? activeFolder
        : undefined;
      
      await documentAPI.upload(Array.from(files), folderId);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  // Handle drag and drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleUpload(e.dataTransfer.files);
  };

  // Handle favorite toggle
  const handleToggleFavorite = async (docId: string) => {
    try {
      await documentAPI.toggleFavorite(docId);
      setDocuments(prev => prev.map(doc => 
        doc._id === docId ? { ...doc, isFavorite: !doc.isFavorite } : doc
      ));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update favorite");
    }
  };

  // Handle delete - moves to trash
  const handleDelete = async (docId: string) => {
    try {
      await documentAPI.deleteDocument(docId);
      // Show success message
      toast.success("Document moved to trash");
      // Remove from current view
      setDocuments(prev => prev.filter(doc => doc._id !== docId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  // Handle restore
  const handleRestore = async (docId: string) => {
    try {
      await documentAPI.restoreDocument(docId);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore");
    }
  };

  // Handle permanent delete
  const handlePermanentDelete = async (docId: string) => {
    try {
      await documentAPI.permanentDelete(docId);
      setDocuments(prev => prev.filter(doc => doc._id !== docId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete permanently");
    }
  };

  // Handle download
  const handleDownload = async (doc: Document) => {
    try {
      const blob = await documentAPI.download(doc._id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  };

  // Handle bulk download
  const handleBulkDownload = async () => {
    try {
      for (const docId of selectedDocs) {
        const doc = documents.find(d => d._id === docId);
        if (doc) {
          await handleDownload(doc);
        }
      }
      toast.success(`Downloaded ${selectedDocs.length} files`);
      setSelectedDocs([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed");
    }
  };

  // Handle preview
  const handlePreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewLoading(true);
    try {
      // Preview is handled by the dialog component
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setPreviewLoading(false);
    }
  };

  // Handle share
  const handleShare = (doc: Document) => {
    setShareDoc(doc);
    // Generate shareable link
    const link = `${window.location.origin}/share/${doc._id}`;
    setShareLink(link);
    setCopied(false);
  };

  // Copy share link
  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  // Handle edit
  const handleEdit = (doc: Document) => {
    setEditingDoc(doc);
    setEditName(doc.name);
    setEditNotes(doc.notes || "");
    setEditTags(doc.tags?.join(", ") || "");
    setEditExpiryDate(doc.expiryDate ? doc.expiryDate.split('T')[0] : "");
    setEditIssueDate(doc.issueDate ? doc.issueDate.split('T')[0] : "");
  };

  // Save edit
  const handleSaveEdit = async () => {
    if (!editingDoc) return;

    try {
      await documentAPI.updateDocument(editingDoc._id, {
        name: editName,
        notes: editNotes,
        tags: editTags.split(",").map(t => t.trim()).filter(Boolean),
        expiryDate: editExpiryDate || undefined,
        issueDate: editIssueDate || undefined,
      });
      setEditingDoc(null);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    }
  };

  // Toggle selection
  const toggleSelect = (docId: string) => {
    setSelectedDocs(prev => 
      prev.includes(docId) 
        ? prev.filter(id => id !== docId)
        : [...prev, docId]
    );
  };

  // Select all
  const toggleSelectAll = () => {
    if (selectedDocs.length === processedDocuments.length) {
      setSelectedDocs([]);
    } else {
      setSelectedDocs(processedDocuments.map(doc => doc._id));
    }
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    try {
      await documentAPI.bulkOperation("delete", selectedDocs);
      setSelectedDocs([]);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk delete failed");
    }
  };

  // Handle batch operation (move or tag)
  const handleBatchOperation = async () => {
    try {
      if (batchAction === "move") {
        await documentAPI.bulkOperation("move", selectedDocs, { folderId: batchFolderId || null });
        toast.success(`Moved ${selectedDocs.length} documents`);
      } else if (batchAction === "tag") {
        const tags = batchTags.split(",").map(t => t.trim()).filter(Boolean);
        await documentAPI.bulkOperation("tag", selectedDocs, { tags });
        toast.success(`Tagged ${selectedDocs.length} documents`);
      }
      setShowBatchModal(false);
      setBatchFolderId("");
      setBatchTags("");
      setSelectedDocs([]);
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Batch operation failed");
    }
  };

  const getTitle = () => {
    if (activeFolder === "favorites" || viewModeState === "favorites") return "Favorites";
    if (activeFolder === "trash" || viewModeState === "trash") return "Trash";
    if (activeFolder !== "all") {
      const folder = folders.find(f => f._id === activeFolder);
      return folder?.name || "Documents";
    }
    return "All Documents";
  };

  // Render grid view item
  const renderGridItem = (doc: Document, idx: number) => {
    const Icon = getIcon(doc.docType);
    return (
      <div
        key={doc._id}
        className={cn(
          "group bg-card border border-border rounded-xl p-4 hover:border-accent/30 hover:shadow-vault transition-all cursor-pointer animate-fade-in",
          selectedDocs.includes(doc._id) && "border-accent ring-2 ring-accent"
        )}
        style={{ animationDelay: `${idx * 50}ms` }}
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey) {
            toggleSelect(doc._id);
          }
        }}
      >
        {/* Selection checkbox */}
        <div className="flex items-center justify-between mb-2">
          <input
            type="checkbox"
            checked={selectedDocs.includes(doc._id)}
            onChange={() => toggleSelect(doc._id)}
            className="w-4 h-4 rounded border-gray-300"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            {viewModeState === "trash" ? (
              <>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handleRestore(doc._id); }}
                  title="Restore"
                >
                  <FolderInput className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handlePermanentDelete(doc._id); }}
                  title="Delete permanently"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                </button>
              </>
            ) : (
              <>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handlePreview(doc); }}
                  title="Preview"
                >
                  <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handleShare(doc); }}
                  title="Share"
                >
                  <Share2 className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handleToggleFavorite(doc._id); }}
                  title={doc.isFavorite ? "Remove from favorites" : "Add to favorites"}
                >
                  <Star className={cn("w-3.5 h-3.5", doc.isFavorite ? "fill-accent text-accent" : "text-muted-foreground")} />
                </button>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handleEdit(doc); }}
                  title="Edit"
                >
                  <Edit className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handleDownload(doc); }}
                  title="Download"
                >
                  <Download className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
                <button 
                  className="p-1 rounded hover:bg-secondary transition-colors"
                  onClick={(e) => { e.stopPropagation(); handleDelete(doc._id); }}
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Preview area */}
        <div 
          className={cn("w-full h-28 rounded-lg flex items-center justify-center mb-3 cursor-pointer", getTypeColor(doc.docType))}
          onClick={(e) => { e.stopPropagation(); handlePreview(doc); }}
        >
          <Icon className="w-10 h-10 opacity-60" />
        </div>

        {/* Info */}
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate" title={doc.name}>
            {doc.name}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {formatFileSize(doc.size)} · {formatDate(doc.createdAt)}
          </p>
          {doc.tags && doc.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {doc.tags.slice(0, 3).map((tag, idx) => (
                <span key={idx} className="text-xs bg-secondary px-2 py-0.5 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Render list view item
  const renderListItem = (doc: Document, idx: number) => {
    const Icon = getIcon(doc.docType);
    return (
      <div
        key={doc._id}
        className={cn(
          "group flex items-center gap-4 p-3 bg-card border border-border rounded-lg hover:border-accent/30 transition-all cursor-pointer animate-fade-in",
          selectedDocs.includes(doc._id) && "border-accent ring-2 ring-accent"
        )}
        style={{ animationDelay: `${idx * 30}ms` }}
        onClick={(e) => {
          if (e.ctrlKey || e.metaKey) {
            toggleSelect(doc._id);
          }
        }}
      >
        {/* Selection checkbox */}
        <input
          type="checkbox"
          checked={selectedDocs.includes(doc._id)}
          onChange={() => toggleSelect(doc._id)}
          className="w-4 h-4 rounded border-gray-300"
          onClick={(e) => e.stopPropagation()}
        />

        {/* Icon */}
        <div 
          className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0 cursor-pointer", getTypeColor(doc.docType))}
          onClick={(e) => { e.stopPropagation(); handlePreview(doc); }}
        >
          <Icon className="w-5 h-5 opacity-60" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate" title={doc.name}>
            {doc.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {doc.tags && doc.tags.length > 0 && doc.tags.slice(0, 3).join(", ")}
          </p>
        </div>

        {/* Date */}
        <div className="text-xs text-muted-foreground shrink-0">
          {formatDate(doc.createdAt)}
        </div>

        {/* Size */}
        <div className="text-xs text-muted-foreground shrink-0 w-20 text-right">
          {formatFileSize(doc.size)}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {viewModeState === "trash" ? (
            <>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handleRestore(doc._id); }}
                title="Restore"
              >
                <FolderInput className="w-4 h-4 text-muted-foreground" />
              </button>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handlePermanentDelete(doc._id); }}
                title="Delete permanently"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
              </button>
            </>
          ) : (
            <>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handlePreview(doc); }}
                title="Preview"
              >
                <Eye className="w-4 h-4 text-muted-foreground" />
              </button>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handleShare(doc); }}
                title="Share"
              >
                <Share2 className="w-4 h-4 text-muted-foreground" />
              </button>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handleToggleFavorite(doc._id); }}
                title={doc.isFavorite ? "Remove from favorites" : "Add to favorites"}
              >
                <Star className={cn("w-4 h-4", doc.isFavorite ? "fill-accent text-accent" : "text-muted-foreground")} />
              </button>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handleEdit(doc); }}
                title="Edit"
              >
                <Edit className="w-4 h-4 text-muted-foreground" />
              </button>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handleDownload(doc); }}
                title="Download"
              >
                <Download className="w-4 h-4 text-muted-foreground" />
              </button>
              <button 
                className="p-1.5 rounded hover:bg-secondary transition-colors"
                onClick={(e) => { e.stopPropagation(); handleDelete(doc._id); }}
                title="Delete"
              >
                <Trash2 className="w-4 h-4 text-muted-foreground" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Error message */}
      {error && (
        <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md flex items-center justify-between">
          {error}
          <button onClick={() => setError("")}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Bulk actions bar */}
      {selectedDocs.length > 0 && (
        <div className="bg-accent/10 border border-accent/30 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedDocs.length === processedDocuments.length && processedDocuments.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm">{selectedDocs.length} selected</span>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleBulkDownload}>
              <Download className="w-4 h-4 mr-1" /> Download
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setBatchAction("move"); setShowBatchModal(true); }}>
              <FolderClosed className="w-4 h-4 mr-1" /> Move
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setBatchAction("tag"); setShowBatchModal(true); }}>
              <Tag className="w-4 h-4 mr-1" /> Tag
            </Button>
            {viewModeState === "trash" ? (
              <>
                <Button size="sm" variant="outline" onClick={async () => {
                  for (const id of selectedDocs) {
                    await documentAPI.restoreDocument(id);
                  }
                  setSelectedDocs([]);
                  await loadDocuments();
                }}>
                  Restore
                </Button>
                <Button size="sm" variant="destructive" onClick={async () => {
                  for (const id of selectedDocs) {
                    await documentAPI.permanentDelete(id);
                  }
                  setSelectedDocs([]);
                  await loadDocuments();
                }}>
                  Delete Permanently
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="outline" onClick={handleBulkDelete}>
                  <Trash2 className="w-4 h-4 mr-1" /> Delete
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSelectedDocs([])}>
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Upload zone (only in normal view) */}
      {viewModeState !== "trash" && (
        <div 
          className={cn(
            "border-2 border-dashed border-border rounded-xl p-8 text-center transition-all cursor-pointer group",
            dragActive ? "border-accent bg-accent/5" : "hover:border-accent/40 hover:bg-accent/5"
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-upload')?.click()}
        >
          <input
            type="file"
            id="file-upload"
            className="hidden"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx,.xls,.xlsx"
            onChange={(e) => handleUpload(e.target.files)}
          />
          <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mx-auto mb-3 group-hover:bg-accent/10 transition-colors">
            {uploading ? (
              <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            ) : (
              <Upload className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
            )}
          </div>
          <p className="text-sm font-medium text-foreground mb-1">
            Drop files here or click to upload
          </p>
          <p className="text-xs text-muted-foreground">
            PDF, JPG, PNG up to 50 MB
          </p>
        </div>
      )}

      {/* Section header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-display font-semibold text-foreground">
          {getTitle()}
        </h2>
        <div className="flex items-center gap-2">
          {/* Storage Analytics Button */}
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => setShowAnalytics(true)}
          >
            📊 Analytics
          </Button>
          {viewModeState === "trash" && (documents.length > 0 || folders.length > 0) && (
            <Button 
              size="sm" 
              variant="outline" 
              className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600"
              onClick={async () => {
                if (confirm("Are you sure you want to empty the trash? This action cannot be undone.")) {
                  try {
                    await folderAPI.emptyTrash();
                    toast.success("Trash emptied");
                    loadDocuments();
                    loadFolders();
                  } catch (err) {
                    toast.error("Failed to empty trash");
                  }
                }
              }}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Empty Trash
            </Button>
          )}
          <span className="text-sm text-muted-foreground">{processedDocuments.length} documents {folders.length > 0 && `· ${folders.length} folders`}</span>
        </div>
      </div>

      {/* Folders in trash view */}
      {viewModeState === "trash" && folders.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {folders.map((folder, i) => (
            <div
              key={folder._id}
              className="group bg-card border border-border rounded-xl p-4 hover:border-accent/30 hover:shadow-vault transition-all animate-fade-in"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FolderIcon className="w-5 h-5" style={{ color: folder.color }} />
                  <span className="text-sm font-medium truncate">{folder.name}</span>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    className="p-1 rounded hover:bg-secondary transition-colors"
                    onClick={() => handleRestoreFolder(folder._id)}
                    title="Restore"
                  >
                    <FolderInput className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <button 
                    className="p-1 rounded hover:bg-secondary transition-colors"
                    onClick={() => handlePermanentDeleteFolder(folder._id)}
                    title="Delete permanently"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Deleted {folder.deletedAt ? formatDate(folder.deletedAt) : 'recently'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="text-center py-16">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : processedDocuments.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground">No documents found</p>
        </div>
      ) : viewMode === "grid" ? (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {processedDocuments.map((doc, i) => renderGridItem(doc, i))}
        </div>
      ) : (
        /* List View */
        <div className="space-y-2">
          {/* List Header */}
          <div className="flex items-center gap-4 px-3 py-2 text-xs text-muted-foreground border-b">
            <input
              type="checkbox"
              checked={selectedDocs.length === processedDocuments.length && processedDocuments.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded"
            />
            <div className="w-10 shrink-0" />
            <div className="flex-1">Name</div>
            <div className="w-24 shrink-0">Date</div>
            <div className="w-20 text-right shrink-0">Size</div>
            <div className="w-32 shrink-0" />
          </div>
          {processedDocuments.map((doc, i) => renderListItem(doc, i))}
        </div>
      )}

      {/* Preview Modal */}
      <Dialog open={!!previewDoc} onOpenChange={() => setPreviewDoc(null)}>
        <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b">
            <h3 className="text-lg font-semibold">{previewDoc?.name}</h3>
            <div className="flex gap-2">
              {previewDoc && (
                <>
                  <Button size="sm" variant="outline" onClick={() => handleShare(previewDoc)}>
                    <Share2 className="w-4 h-4 mr-1" /> Share
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDownload(previewDoc)}>
                    <Download className="w-4 h-4 mr-1" /> Download
                  </Button>
                </>
              )}
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center bg-muted/20 rounded-lg overflow-hidden">
            {previewLoading ? (
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            ) : previewDoc?.docType === "image" ? (
              <img 
                src={`/api/documents/${previewDoc._id}/file`} 
                alt={previewDoc.name}
                className="max-w-full max-h-full object-contain"
              />
            ) : previewDoc?.docType === "pdf" ? (
              <iframe 
                src={`/api/documents/${previewDoc._id}/file`}
                className="w-full h-full"
                title={previewDoc.name}
              />
            ) : (
              <div className="text-center">
                <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">Preview not available for this file type</p>
                <Button className="mt-2" onClick={() => previewDoc && handleDownload(previewDoc)}>
                  <Download className="w-4 h-4 mr-2" /> Download to view
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Share Modal */}
      <Dialog open={!!shareDoc} onOpenChange={() => setShareDoc(null)}>
        <DialogContent className="max-w-md">
          <h3 className="text-lg font-semibold mb-4">Share Document</h3>
          <div className="space-y-4">
            <div>
              <Label>Share Link</Label>
              <div className="flex gap-2 mt-1">
                <Input 
                  value={shareLink} 
                  readOnly 
                  className="flex-1"
                />
                <Button onClick={copyShareLink}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Anyone with this link can view the document
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShareDoc(null)}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Batch Operation Modal */}
      <Dialog open={showBatchModal} onOpenChange={setShowBatchModal}>
        <DialogContent className="max-w-md">
          <h3 className="text-lg font-semibold mb-4">
            {batchAction === "move" ? "Move Documents" : "Tag Documents"}
          </h3>
          <div className="space-y-4">
            {batchAction === "move" ? (
              <div>
                <Label>Select Folder</Label>
                <select 
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                  value={batchFolderId}
                  onChange={(e) => setBatchFolderId(e.target.value)}
                >
                  <option value="">Root (No folder)</option>
                  {folders.map(folder => (
                    <option key={folder._id} value={folder._id}>{folder.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <Label>Tags (comma separated)</Label>
                <Input 
                  value={batchTags}
                  onChange={(e) => setBatchTags(e.target.value)}
                  placeholder="e.g., important, tax, 2025"
                  className="mt-1"
                />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowBatchModal(false)}>Cancel</Button>
              <Button onClick={handleBatchOperation}>
                {batchAction === "move" ? "Move" : "Apply Tags"} ({selectedDocs.length})
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Storage Analytics Modal */}
      <Dialog open={showAnalytics} onOpenChange={setShowAnalytics}>
        <DialogContent className="max-w-md">
          <h3 className="text-lg font-semibold mb-4">📊 Storage Analytics</h3>
          <div className="space-y-4">
            {/* Total Storage */}
            <div className="bg-muted/20 rounded-lg p-4">
              <p className="text-sm text-muted-foreground">Total Storage Used</p>
              <p className="text-2xl font-bold">{formatFileSize(storageStats.totalSize)}</p>
            </div>
            
            {/* Document Count */}
            <div className="bg-muted/20 rounded-lg p-4">
              <p className="text-sm text-muted-foreground">Total Documents</p>
              <p className="text-2xl font-bold">{storageStats.docCount}</p>
            </div>
            
            {/* Type Breakdown */}
            <div>
              <p className="text-sm text-muted-foreground mb-2">Documents by Type</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-destructive" />
                    <span className="text-sm">PDF</span>
                  </div>
                  <span className="text-sm font-medium">{storageStats.typeBreakdown.pdf}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-vault-info" />
                    <span className="text-sm">Images</span>
                  </div>
                  <span className="text-sm font-medium">{storageStats.typeBreakdown.image}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-accent" />
                    <span className="text-sm">Documents</span>
                  </div>
                  <span className="text-sm font-medium">{storageStats.typeBreakdown.document}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-muted" />
                    <span className="text-sm">Other</span>
                  </div>
                  <span className="text-sm font-medium">{storageStats.typeBreakdown.other}</span>
                </div>
              </div>
            </div>
            
            {/* Visual bar chart */}
            <div className="flex h-4 rounded-lg overflow-hidden">
              {storageStats.docCount > 0 && (
                <>
                  <div 
                    className="bg-destructive" 
                    style={{ width: `${(storageStats.typeBreakdown.pdf / storageStats.docCount) * 100}%` }}
                  />
                  <div 
                    className="bg-vault-info" 
                    style={{ width: `${(storageStats.typeBreakdown.image / storageStats.docCount) * 100}%` }}
                  />
                  <div 
                    className="bg-accent" 
                    style={{ width: `${(storageStats.typeBreakdown.document / storageStats.docCount) * 100}%` }}
                  />
                  <div 
                    className="bg-muted" 
                    style={{ width: `${(storageStats.typeBreakdown.other / storageStats.docCount) * 100}%` }}
                  />
                </>
              )}
            </div>
            
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setShowAnalytics(false)}>Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      {editingDoc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Edit Document</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Notes</label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                  rows={3}
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Tags (comma separated)</label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="w-full mt-1 px-3 py-2 border rounded-md"
                  placeholder="e.g., important, tax, 2025"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Issue Date</label>
                  <input
                    type="date"
                    value={editIssueDate}
                    onChange={(e) => setEditIssueDate(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border rounded-md"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Expiry Date</label>
                  <input
                    type="date"
                    value={editExpiryDate}
                    onChange={(e) => setEditExpiryDate(e.target.value)}
                    className="w-full mt-1 px-3 py-2 border rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setEditingDoc(null)}>Cancel</Button>
              <Button onClick={handleSaveEdit}>Save Changes</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentGrid;
