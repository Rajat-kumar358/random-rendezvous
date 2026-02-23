import { useState } from 'react';
import { Users, UserCheck, UserX, Loader2, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { folderAPI } from '@/services/folderAPI';

interface FolderPermissionModalProps {
  folderId: string;
  folderName: string;
  currentPermission: string;
  isOpen: boolean;
  onClose: () => void;
  onPermissionChange: (permission: string) => void;
}

export default function FolderPermissionModal({ 
  folderId, 
  folderName,
  currentPermission,
  isOpen, 
  onClose,
  onPermissionChange 
}: FolderPermissionModalProps) {
  const [permission, setPermission] = useState(currentPermission || 'owner');
  const [shareEmail, setShareEmail] = useState('');
  const [sharePermission, setSharePermission] = useState<'view' | 'edit'>('view');
  const [loading, setLoading] = useState(false);

  const handleSavePermissions = async () => {
    try {
      setLoading(true);
      await folderAPI.setPermissions(folderId, permission);
      toast({
        title: 'Success',
        description: 'Permission level updated',
      });
      onPermissionChange(permission);
      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update permissions',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!shareEmail.trim()) return;
    
    try {
      setLoading(true);
      await folderAPI.shareFolder(folderId, shareEmail.trim(), sharePermission);
      toast({
        title: 'Success',
        description: `Folder shared with ${shareEmail}`,
      });
      setShareEmail('');
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to share folder',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Folder Permissions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground font-medium">
            {folderName}
          </p>

          {/* Permission Levels */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Permission Level</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPermission('owner')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  permission === 'owner' 
                    ? 'border-accent bg-accent/10' 
                    : 'border-border hover:border-accent/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4" />
                  <span className="text-sm font-medium">Owner</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Full access</p>
              </button>
              
              <button
                onClick={() => setPermission('edit')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  permission === 'edit' 
                    ? 'border-accent bg-accent/10' 
                    : 'border-border hover:border-accent/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span className="text-sm font-medium">Edit</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Can edit</p>
              </button>
              
              <button
                onClick={() => setPermission('view')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  permission === 'view' 
                    ? 'border-accent bg-accent/10' 
                    : 'border-border hover:border-accent/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4" />
                  <span className="text-sm font-medium">View</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Read only</p>
              </button>
              
              <button
                onClick={() => setPermission('no-access')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  permission === 'no-access' 
                    ? 'border-accent bg-accent/10' 
                    : 'border-border hover:border-accent/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <UserX className="w-4 h-4" />
                  <span className="text-sm font-medium">No Access</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Blocked</p>
              </button>
            </div>
          </div>

          {/* Share with user */}
          <div className="space-y-3 pt-3 border-t">
            <label className="text-sm font-medium flex items-center gap-2">
              <Share2 className="w-4 h-4" />
              Share with User
            </label>
            <div className="flex gap-2">
              <Input
                type="email"
                value={shareEmail}
                onChange={(e) => setShareEmail(e.target.value)}
                placeholder="Enter email address"
                className="flex-1"
              />
              <select
                value={sharePermission}
                onChange={(e) => setSharePermission(e.target.value as 'view' | 'edit')}
                className="px-3 py-2 border rounded-md text-sm"
              >
                <option value="view">View</option>
                <option value="edit">Edit</option>
              </select>
            </div>
            <Button 
              onClick={handleShare} 
              disabled={loading || !shareEmail.trim()}
              className="w-full"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Share Folder
            </Button>
          </div>

          <div className="flex gap-2 pt-3">
            <Button 
              onClick={handleSavePermissions} 
              disabled={loading}
              className="flex-1"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Permissions
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
