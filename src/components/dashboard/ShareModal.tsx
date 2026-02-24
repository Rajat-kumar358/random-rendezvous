import { useState } from 'react';
import { Share2, Copy, Check, Lock, Eye, Download, Clock, AlertCircle } from 'lucide-react';
import { shareAPI, ShareSettings } from '@/services/shareAPI';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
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

interface ShareModalProps {
  documentId: string;
  documentName: string;
  trigger?: React.ReactNode;
}

const ShareModal = ({ documentId, documentName, trigger }: ShareModalProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);
  
  // Share settings
  const [accessType, setAccessType] = useState<'view' | 'download'>('view');
  const [expiresIn, setExpiresIn] = useState<string>('never');
  const [enablePassword, setEnablePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [enablePin, setEnablePin] = useState(false);
  const [pin, setPin] = useState('');
  const [oneTimeAccess, setOneTimeAccess] = useState(false);
  const [maxOpens, setMaxOpens] = useState<string>('10');
  
  // Watermark settings
  const [enableWatermark, setEnableWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState('');
  const [includeEmail, setIncludeEmail] = useState(true);
  const [includeDate, setIncludeDate] = useState(true);
  const [watermarkPosition, setWatermarkPosition] = useState<'diagonal' | 'center' | 'corner'>('diagonal');
  const [watermarkOpacity, setWatermarkOpacity] = useState(30);
  const [watermarkFontSize, setWatermarkFontSize] = useState(24);
  
  const { toast } = useToast();

  const handleShare = async () => {
    setLoading(true);
    
    try {
      // Calculate expiration date
      let expiresAt = null;
      if (expiresIn !== 'never') {
        const days = parseInt(expiresIn);
        expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      }
      
      const settings: ShareSettings = {
        accessType,
        expiresAt,
        password: enablePassword ? password : undefined,
        pin: enablePin ? pin : undefined,
        oneTimeAccess,
        maxOpens: oneTimeAccess ? parseInt(maxOpens) : null,
        watermark: enableWatermark ? {
          enabled: true,
          text: watermarkText,
          includeEmail,
          includeDate,
          position: watermarkPosition,
          opacity: watermarkOpacity / 100,
          fontSize: watermarkFontSize,
        } : undefined,
      };
      
      const result = await shareAPI.createShare(documentId, settings);
      
      // Generate share link
      const link = `${window.location.origin}/shared/${result.shareToken}`;
      setShareLink(link);
      
      toast({
        title: 'Share link created!',
        description: enableWatermark ? 'Watermark will be applied to PDF' : 'Share link is ready',
        variant: 'default',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create share link',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="gap-2">
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share "{documentName}"
          </DialogTitle>
          <DialogDescription>
            Configure sharing options and watermark settings
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Access Type */}
          <div className="space-y-2">
            <Label>Access Type</Label>
            <Select value={accessType} onValueChange={(v) => setAccessType(v as 'view' | 'download')}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="view">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4" /> View only
                  </div>
                </SelectItem>
                <SelectItem value="download">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4" /> Download allowed
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Expiration */}
          <div className="space-y-2">
            <Label>Link Expiration</Label>
            <Select value={expiresIn} onValueChange={setExpiresIn}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">Never</SelectItem>
                <SelectItem value="1">1 day</SelectItem>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Password Protection */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox 
                id="enablePassword" 
                checked={enablePassword}
                onCheckedChange={(c) => setEnablePassword(!!c)}
              />
              <Label htmlFor="enablePassword" className="flex items-center gap-2 cursor-pointer">
                <Lock className="w-4 h-4" /> Password protection
              </Label>
            </div>
            {enablePassword && (
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </div>

          {/* PIN Protection */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox 
                id="enablePin" 
                checked={enablePin}
                onCheckedChange={(c) => setEnablePin(!!c)}
              />
              <Label htmlFor="enablePin" className="flex items-center gap-2 cursor-pointer">
                <Lock className="w-4 h-4" /> PIN protection (4-6 digits)
              </Label>
            </div>
            {enablePin && (
              <Input
                type="text"
                placeholder="Enter PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
              />
            )}
          </div>

          {/* One-time Access */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox 
                id="oneTime" 
                checked={oneTimeAccess}
                onCheckedChange={(c) => setOneTimeAccess(!!c)}
              />
              <Label htmlFor="oneTime" className="flex items-center gap-2 cursor-pointer">
                <AlertCircle className="w-4 h-4" /> One-time access only
              </Label>
            </div>
            {oneTimeAccess && (
              <div className="flex items-center gap-2">
                <Label>Max opens:</Label>
                <Input
                  type="number"
                  value={maxOpens}
                  onChange={(e) => setMaxOpens(e.target.value)}
                  className="w-20"
                  min={1}
                  max={100}
                />
              </div>
            )}
          </div>

          {/* Watermark Section */}
          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center gap-2">
              <Checkbox 
                id="enableWatermark" 
                checked={enableWatermark}
                onCheckedChange={(c) => setEnableWatermark(!!c)}
              />
              <Label htmlFor="enableWatermark" className="font-medium">
                Enable Watermark (PDF only)
              </Label>
            </div>
            
            {enableWatermark && (
              <div className="space-y-3 pl-6">
                <Input
                  placeholder="Watermark text (e.g., Confidential)"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                />
                
                <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="includeEmail" 
                      checked={includeEmail}
                      onCheckedChange={(c) => setIncludeEmail(!!c)}
                    />
                    <Label htmlFor="includeEmail" className="text-sm">Include email</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="includeDate" 
                      checked={includeDate}
                      onCheckedChange={(c) => setIncludeDate(!!c)}
                    />
                    <Label htmlFor="includeDate" className="text-sm">Include date</Label>
                  </div>
                </div>

                <Select value={watermarkPosition} onValueChange={(v) => setWatermarkPosition(v as any)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Position" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diagonal">Diagonal</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="corner">Corner</SelectItem>
                  </SelectContent>
                </Select>

                <div className="space-y-2">
                  <Label className="text-sm">Opacity: {watermarkOpacity}%</Label>
                  <Slider 
                    value={[watermarkOpacity]} 
                    onValueChange={([v]) => setWatermarkOpacity(v)}
                    max={100}
                    step={10}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Font Size: {watermarkFontSize}px</Label>
                  <Slider 
                    value={[watermarkFontSize]} 
                    onValueChange={([v]) => setWatermarkFontSize(v)}
                    min={12}
                    max={72}
                    step={4}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Share Link (after creation) */}
          {shareLink && (
            <div className="space-y-2">
              <Label>Share Link</Label>
              <div className="flex gap-2">
                <Input value={shareLink} readOnly className="flex-1" />
                <Button onClick={copyToClipboard} variant="outline" size="icon">
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              {enableWatermark && (
                <p className="text-xs text-amber-600">
                  ⚠️ Watermark will be applied when recipient views the PDF
                </p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button onClick={handleShare} disabled={loading}>
              {loading ? 'Creating...' : shareLink ? 'Update Share' : 'Create Share Link'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ShareModal;
