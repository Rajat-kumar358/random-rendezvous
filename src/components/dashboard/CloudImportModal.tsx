import { useState, useEffect } from 'react';
import { Link, Cloud, Loader2, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { documentAPI } from '@/services/documentAPI';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CloudImportModalProps {
  folderId?: string;
  onSuccess?: () => void;
  trigger?: React.ReactNode;
}

interface ImportInfo {
  supportedProviders: Array<{
    name: string;
    patterns: string[];
    note: string;
  }>;
  supportedFileTypes: string[];
  maxFileSize: string;
}

const CloudImportModal = ({ folderId, onSuccess, trigger }: CloudImportModalProps) => {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [customName, setCustomName] = useState('');
  const [loading, setLoading] = useState(false);
  const [importInfo, setImportInfo] = useState<ImportInfo | null>(null);
  const [error, setError] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (open && !importInfo) {
      fetchImportInfo();
    }
  }, [open]);

  const fetchImportInfo = async () => {
    try {
      const info = await documentAPI.getImportInfo();
      setImportInfo(info);
    } catch (error) {
      console.error('Failed to fetch import info:', error);
    }
  };

  const handleImport = async () => {
    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      setError('Please enter a valid URL');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await documentAPI.importFromUrl(url, folderId, customName || undefined);
      
      toast({
        title: 'Success',
        description: 'File imported successfully!',
        variant: 'default',
      });
      
      setUrl('');
      setCustomName('');
      setOpen(false);
      onSuccess?.();
    } catch (error: any) {
      setError(error.message || 'Failed to import file');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <Cloud className="w-4 h-4" />
            Import from Cloud
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="w-5 h-5" />
            Import from Cloud Storage
          </DialogTitle>
          <DialogDescription>
            Import files directly from Google Drive, Dropbox, or any public URL
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* URL Input */}
          <div className="space-y-2">
            <Label htmlFor="url">File URL</Label>
            <div className="relative">
              <Link className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="url"
                placeholder="https://drive.google.com/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="pl-9"
                disabled={loading}
              />
            </div>
          </div>

          {/* Custom Name (optional) */}
          <div className="space-y-2">
            <Label htmlFor="customName">Custom Name (Optional)</Label>
            <Input
              id="customName"
              placeholder="My Document"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              disabled={loading}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          {/* Supported Providers */}
          {importInfo && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Info className="w-4 h-4" />
                Supported Providers
              </div>
              <div className="grid gap-2">
                {importInfo.supportedProviders.map((provider) => (
                  <div
                    key={provider.name}
                    className="flex items-start gap-2 text-sm bg-gray-50 dark:bg-gray-800 p-2 rounded"
                  >
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
                    <div>
                      <span className="font-medium">{provider.name}</span>
                      <p className="text-xs text-gray-500">{provider.note}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Max file size: {importInfo.maxFileSize}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={loading || !url.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Importing...
                </>
              ) : (
                'Import File'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CloudImportModal;
