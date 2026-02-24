import { useState, useEffect } from 'react';
import { documentAPI } from '@/services/documentAPI';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { QrCode, Copy, Download, X } from 'lucide-react';

interface QRCodeModalProps {
  documentId: string;
  documentName: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function QRCodeModal({ documentId, documentName, isOpen, onClose }: QRCodeModalProps) {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [documentUrl, setDocumentUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && documentId) {
      generateQR();
    }
  }, [isOpen, documentId]);

  const generateQR = async () => {
    setLoading(true);
    try {
      const data = await documentAPI.generateQRCode(documentId);
      setQrCode(data.qrCode);
      setDocumentUrl(data.documentUrl);
    } catch (error) {
      console.error('Failed to generate QR code:', error);
      toast({
        title: 'Error',
        description: 'Failed to generate QR code',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(documentUrl);
    toast({
      title: 'Copied!',
      description: 'Link copied to clipboard',
    });
  };

  const downloadQR = () => {
    if (!qrCode) return;
    
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `${documentName}-qrcode.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md p-6 bg-background">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Share via QR Code</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="text-center mb-4">
          <p className="text-sm text-muted-foreground">{documentName}</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : qrCode ? (
          <div className="flex flex-col items-center">
            <div className="bg-white p-4 rounded-lg mb-4">
              <img src={qrCode} alt="QR Code" className="w-48 h-48" />
            </div>

            <div className="w-full space-y-2">
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <p className="text-xs flex-1 truncate">{documentUrl}</p>
                <Button variant="ghost" size="sm" onClick={copyLink}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>

              <Button className="w-full" variant="outline" onClick={downloadQR}>
                <Download className="w-4 h-4 mr-2" />
                Download QR Code
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-4">
            Failed to generate QR code
          </p>
        )}

        <p className="text-xs text-center text-muted-foreground mt-4">
          Scan this QR code to quickly access this document
        </p>
      </Card>
    </div>
  );
}
