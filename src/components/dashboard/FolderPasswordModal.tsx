import { useState } from 'react';
import { Lock, Unlock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { folderAPI } from '@/services/folderAPI';

interface FolderPasswordModalProps {
  folderId: string;
  folderName: string;
  isPasswordProtected: boolean;
  isOpen: boolean;
  onClose: () => void;
  onPasswordSet: (isProtected: boolean) => void;
}

export default function FolderPasswordModal({ 
  folderId, 
  folderName,
  isPasswordProtected,
  isOpen, 
  onClose,
  onPasswordSet 
}: FolderPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'view' | 'set' | 'remove'>(
    isPasswordProtected ? 'view' : 'set'
  );
  const [verifying, setVerifying] = useState(false);

  const handleSubmit = async () => {
    if (!isPasswordProtected && password !== confirmPassword) {
      toast({
        title: 'Error',
        description: 'Passwords do not match',
        variant: 'destructive',
      });
      return;
    }

    if (!isPasswordProtected && password.length < 4) {
      toast({
        title: 'Error',
        description: 'Password must be at least 4 characters',
        variant: 'destructive',
      });
      return;
    }

    try {
      setLoading(true);
      
      if (mode === 'remove') {
        await folderAPI.setPassword(folderId, '', false);
        toast({
          title: 'Success',
          description: 'Password protection removed',
        });
        onPasswordSet(false);
      } else {
        await folderAPI.setPassword(folderId, password, true);
        toast({
          title: 'Success',
          description: 'Password protection enabled',
        });
        onPasswordSet(true);
      }
      
      setPassword('');
      setConfirmPassword('');
      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to set password',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPassword = async () => {
    if (!password) return;
    
    try {
      setVerifying(true);
      const result = await folderAPI.verifyPassword(folderId, password);
      
      if (result.valid) {
        toast({
          title: 'Success',
          description: 'Password verified!',
        });
        onClose();
      } else {
        toast({
          title: 'Error',
          description: 'Incorrect password',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to verify password',
        variant: 'destructive',
      });
    } finally {
      setVerifying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {isPasswordProtected ? (
              <>
                <Lock className="w-5 h-5" />
                Password Protected Folder
              </>
            ) : (
              <>
                <Unlock className="w-5 h-5" />
                Set Password Protection
              </>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground font-medium">
            {folderName}
          </p>

          {mode === 'view' ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                This folder is password protected. Enter password to access.
              </p>
              <div className="space-y-2">
                <label className="text-sm font-medium">Password</label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <Eye className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={handleVerifyPassword} disabled={verifying || !password}>
                  {verifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Verify
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setMode('remove');
                    setPassword('');
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {mode === 'remove' ? 'Enter password to confirm removal' : 'Set Password'}
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <Eye className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                </div>
              </div>

              {!isPasswordProtected && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Confirm Password</label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                  />
                </div>
              )}

              <div className="flex gap-2">
                <Button 
                  className="flex-1" 
                  onClick={handleSubmit} 
                  disabled={loading || (!isPasswordProtected && (!password || !confirmPassword))}
                >
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {mode === 'remove' ? 'Remove Protection' : 'Set Password'}
                </Button>
                {isPasswordProtected && (
                  <Button variant="outline" onClick={() => setMode('view')}>
                    Cancel
                  </Button>
                )}
              </div>

              {isPasswordProtected && (
                <Button 
                  variant="ghost" 
                  className="w-full text-destructive"
                  onClick={() => setMode('remove')}
                >
                  Remove Password Protection
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
