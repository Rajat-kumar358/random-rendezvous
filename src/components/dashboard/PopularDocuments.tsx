import { useState, useEffect } from 'react';
import { Eye, Download, TrendingUp } from 'lucide-react';
import { documentAPI, DocumentWithStats } from '@/services/documentAPI';
import { useToast } from '@/hooks/use-toast';

interface PopularDocumentsProps {
  onDocumentClick?: (doc: DocumentWithStats) => void;
}

const PopularDocuments = ({ onDocumentClick }: PopularDocumentsProps) => {
  const [documents, setDocuments] = useState<DocumentWithStats[]>([]);
  const [stats, setStats] = useState<{
    totalViews: number;
    totalDownloads: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'total' | 'views' | 'downloads'>('total');
  const { toast } = useToast();

  useEffect(() => {
    fetchPopularDocuments();
  }, [sortBy]);

  const fetchPopularDocuments = async () => {
    try {
      setLoading(true);
      const docs = await documentAPI.getPopularDocuments(sortBy, 5);
      setDocuments(docs as DocumentWithStats[]);

      // Also get stats
      const documentStats = await documentAPI.getDocumentStats();
      setStats({
        totalViews: documentStats.totalViews,
        totalDownloads: documentStats.totalDownloads,
      });
    } catch (error) {
      console.error('Error fetching popular documents:', error);
      toast({
        title: 'Error',
        description: 'Failed to load popular documents',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getTotalEngagement = (doc: DocumentWithStats) => {
    return (doc.viewCount || 0) + (doc.downloadCount || 0);
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stats Summary */}
      {stats && (
        <div className="flex gap-4 mb-4">
          <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <Eye className="w-4 h-4 text-blue-500" />
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
              {formatNumber(stats.totalViews)} views
            </span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <Download className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-green-700 dark:text-green-300">
              {formatNumber(stats.totalDownloads)} downloads
            </span>
          </div>
        </div>
      )}

      {/* Sort Options */}
      <div className="flex gap-2 mb-3">
        {(['total', 'views', 'downloads'] as const).map((option) => (
          <button
            key={option}
            onClick={() => setSortBy(option)}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              sortBy === option
                ? 'bg-accent text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            {option.charAt(0).toUpperCase() + option.slice(1)}
          </button>
        ))}
      </div>

      {/* Popular Documents List */}
      {documents.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No documents yet</p>
          <p className="text-sm">Start viewing and downloading to see popular documents</p>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc, index) => (
            <div
              key={doc._id}
              onClick={() => onDocumentClick?.(doc)}
              className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-accent dark:hover:border-accent cursor-pointer transition-all hover:shadow-md"
            >
              {/* Rank Badge */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                index === 0 
                  ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' 
                  : index === 1 
                  ? 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                  : index === 2
                  ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                  : 'bg-gray-50 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
              }`}>
                {index + 1}
              </div>

              {/* Document Info */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
                  {doc.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                  {doc.docType}
                </p>
              </div>

              {/* Engagement Stats */}
              <div className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-1 text-blue-500">
                  <Eye className="w-4 h-4" />
                  <span>{formatNumber(doc.viewCount || 0)}</span>
                </div>
                <div className="flex items-center gap-1 text-green-500">
                  <Download className="w-4 h-4" />
                  <span>{formatNumber(doc.downloadCount || 0)}</span>
                </div>
                <div className="flex items-center gap-1 text-accent font-medium">
                  <TrendingUp className="w-4 h-4" />
                  <span>{formatNumber(getTotalEngagement(doc))}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PopularDocuments;
