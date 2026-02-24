import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Shield, Download, Eye, FileText, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { API_URL } from "../config";

interface SharedDoc {
  _id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  docType: string;
}

const SharedDocumentPage = () => {
  const { token, documentId } = useParams<{ token?: string; documentId?: string }>();
  const [sharedDoc, setSharedDoc] = useState<SharedDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    loadSharedDocument();
  }, [token, documentId]);

  const loadSharedDocument = async () => {
    try {
      setLoading(true);
      setError("");

      const endpoint = token 
        ? `${API_URL}/shares/verify/${token}`
        : `${API_URL}/documents/${documentId}`;

      const response = await fetch(endpoint);

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Document not found or access denied");
      }

      const data = await response.json();
      setSharedDoc(token ? data.document : data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!sharedDoc) return;

    try {
      setDownloading(true);
      
      const endpoint = token
        ? `${API_URL}/shares/download/${token}`
        : `${API_URL}/documents/${sharedDoc._id}/download`;

      const response = await fetch(endpoint);

      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = sharedDoc.originalName || sharedDoc.name;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      link.remove();
    } catch (err) {
      console.error("Download error:", err);
    } finally {
      setDownloading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.includes("pdf")) return "📄";
    if (mimeType?.includes("image")) return "🖼️";
    if (mimeType?.includes("word") || mimeType?.includes("document")) return "📝";
    if (mimeType?.includes("excel") || mimeType?.includes("sheet")) return "📊";
    return "📁";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading document...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md w-full mx-4">
          <CardHeader>
            <CardTitle className="text-center text-red-500">Access Denied</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-muted-foreground mb-4">{error}</p>
            <Link to="/">
              <Button>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!sharedDoc) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <span className="text-3xl">{getFileIcon(sharedDoc.mimeType)}</span>
          </div>
          <CardTitle className="text-xl">{sharedDoc.name || sharedDoc.originalName}</CardTitle>
          <p className="text-muted-foreground text-sm">
            {sharedDoc.docType} • {formatFileSize(sharedDoc.size)}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button className="flex-1" onClick={handleDownload} disabled={downloading}>
              {downloading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Download
            </Button>
            <Button variant="outline" asChild>
              <Link to="/login">Sign in to view</Link>
            </Button>
          </div>
          <p className="text-xs text-center text-muted-foreground">
            Shared via DocVault - Secure Document Management
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default SharedDocumentPage;
