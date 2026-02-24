import { useState, useEffect } from 'react';
import { commentAPI, Comment } from '@/services/commentAPI';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface CommentModalProps {
  documentId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function CommentModal({ documentId, isOpen, onClose }: CommentModalProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && documentId) {
      loadComments();
    }
  }, [isOpen, documentId]);

  const loadComments = async () => {
    try {
      setLoading(true);
      const data = await commentAPI.getComments(documentId);
      setComments(data);
    } catch (error) {
      console.error('Failed to load comments:', error);
      toast({
        title: 'Error',
        description: 'Failed to load comments',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      await commentAPI.addComment(documentId, newComment);
      setNewComment('');
      loadComments();
      toast({
        title: 'Success',
        description: 'Comment added',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add comment',
        variant: 'destructive',
      });
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!replyContent.trim()) return;

    try {
      await commentAPI.addComment(documentId, replyContent, parentId);
      setReplyContent('');
      setReplyingTo(null);
      loadComments();
      toast({
        title: 'Success',
        description: 'Reply added',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add reply',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await commentAPI.deleteComment(commentId);
      loadComments();
      toast({
        title: 'Success',
        description: 'Comment deleted',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete comment',
        variant: 'destructive',
      });
    }
  };

  const handleReaction = async (commentId: string, emoji: string) => {
    try {
      await commentAPI.addReaction(commentId, emoji);
      loadComments();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add reaction',
        variant: 'destructive',
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-2xl max-h-[80vh] bg-background rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Comments</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>

        {/* Comments List */}
        <div className="p-4 overflow-y-auto max-h-[50vh]">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading comments...</div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No comments yet. Be the first to comment!</div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <Card key={comment._id} className="p-4">
                  <div className="flex gap-3">
                    <Avatar>
                      <AvatarFallback>{getInitials(comment.userId.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{comment.userId.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(comment.createdAt)}
                          {comment.isEdited && ' (edited)'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm">{comment.content}</p>

                      {/* Reactions */}
                      <div className="flex items-center gap-2 mt-2">
                        {['👍', '❤️', '😄', '😮', '😢'].map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => handleReaction(comment._id, emoji)}
                            className="text-lg hover:scale-110 transition-transform"
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          Reply
                        </button>
                        <button
                          onClick={() => handleDeleteComment(comment._id)}
                          className="text-sm text-muted-foreground hover:text-red-500"
                        >
                          Delete
                        </button>
                      </div>

                      {/* Reply Form */}
                      {replyingTo === comment._id && (
                        <div className="mt-3 flex gap-2">
                          <Textarea
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="Write a reply..."
                            className="min-h-[60px]"
                          />
                          <div className="flex flex-col gap-1">
                            <Button size="sm" onClick={() => handleSubmitReply(comment._id)}>
                              Send
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setReplyingTo(null)}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Replies */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3 pl-4 border-l-2 space-y-3">
                          {comment.replies.map((reply) => (
                            <div key={reply._id} className="flex gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs">
                                  {getInitials(reply.userId.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-sm">{reply.userId.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {formatDate(reply.createdAt)}
                                  </span>
                                </div>
                                <p className="text-sm mt-0.5">{reply.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Add Comment Form */}
        <div className="p-4 border-t">
          <div className="flex gap-2">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment... Use @username to mention"
              className="min-h-[80px]"
            />
            <Button onClick={handleSubmitComment} className="self-end">
              Post
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
