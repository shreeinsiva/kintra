import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Heart,
  ImageOff,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { postService } from '../services/postService';
import { canModifyItem, validateCommentText } from '../utils/feedHelpers';
import { formatRelativeTime } from '../utils/formatDate';
import { getInitials } from '../utils/tableHelpers';
import { ConfirmDialog } from './ConfirmDialog';
import { Skeleton } from './Skeleton';

export function PostCard({
  post,
  isSaved = false,
  onToggleSave,
  onPostUpdated,
  onPostDeleted,
  onTopicClick,
}) {
  const { user } = useAuth();
  const toast = useToast();
  const menuRef = useRef(null);

  const author = post.author || { id: post.authorId, name: 'Team Member' };
  const isAuthor = canModifyItem(author.id || post.authorId, user?.id);

  // Post edit / delete menu state
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editPostText, setEditPostText] = useState(post.text || '');
  const [savingPostEdit, setSavingPostEdit] = useState(false);
  const [confirmDeletePostOpen, setConfirmDeletePostOpen] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);
  const [imageBroken, setImageBroken] = useState(false);

  // Like state
  const [liking, setLiking] = useState(false);

  // Comments state
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Comment edit / delete state
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [savingCommentEdit, setSavingCommentEdit] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [deletingComment, setDeletingComment] = useState(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function handleOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  async function handleToggleLike() {
    if (liking) return;
    setLiking(true);
    const nextLiked = !post.likedByMe;
    try {
      const res = nextLiked
        ? await postService.likePost(post.id)
        : await postService.unlikePost(post.id);

      onPostUpdated?.({
        ...post,
        likedByMe: typeof res?.likedByMe === 'boolean' ? res.likedByMe : nextLiked,
        likesCount:
          typeof res?.likesCount === 'number'
            ? res.likesCount
            : Math.max(0, Number(post.likesCount || 0) + (nextLiked ? 1 : -1)),
      });
    } catch (err) {
      toast.error('Could not update like', err?.message || 'Please try again.');
    } finally {
      setLiking(false);
    }
  }

  async function loadComments() {
    setCommentsLoading(true);
    setCommentsError('');
    try {
      const res = await postService.getComments(post.id);
      setComments(res?.comments || []);
      setCommentsLoaded(true);
    } catch (err) {
      setCommentsError(err?.message || 'Unable to load comments.');
    } finally {
      setCommentsLoading(false);
    }
  }

  function handleToggleComments() {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen && !commentsLoaded) {
      loadComments();
    }
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/feed#post-${post.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      toast.success('Post link copied', 'Share link copied to your clipboard.');
    } catch {
      toast.info('Share post', shareUrl);
    }
  }

  async function handleSavePostEdit(event) {
    event.preventDefault();
    const trimmed = editPostText.trim();
    if (!trimmed && !post.imageUrl) {
      toast.warning('Post cannot be empty', 'Enter text before saving your changes.');
      return;
    }

    setSavingPostEdit(true);
    try {
      const res = await postService.updatePost(post.id, { text: trimmed });
      onPostUpdated?.(
        res?.post || { ...post, text: trimmed, updatedAt: new Date().toISOString() }
      );
      setIsEditingPost(false);
      toast.success('Post updated', 'Your changes have been saved.');
    } catch (err) {
      toast.error('Update failed', err?.message || 'Unable to save post changes.');
    } finally {
      setSavingPostEdit(false);
    }
  }

  async function handleConfirmDeletePost() {
    setDeletingPost(true);
    try {
      await postService.deletePost(post.id);
      setConfirmDeletePostOpen(false);
      onPostDeleted?.(post.id);
      toast.info('Post deleted', 'Your post has been removed from the feed.');
    } catch (err) {
      toast.error('Delete failed', err?.message || 'Unable to delete this post.');
    } finally {
      setDeletingPost(false);
    }
  }

  async function handleAddComment(event) {
    event.preventDefault();
    const errMsg = validateCommentText(newCommentText);
    if (errMsg) {
      toast.warning('Check comment', errMsg);
      return;
    }

    setSubmittingComment(true);
    try {
      const res = await postService.addComment(post.id, { text: newCommentText });
      const created = res?.comment;
      const nextList = created ? [...comments, created] : comments;
      setComments(nextList);
      setNewCommentText('');
      onPostUpdated?.({
        ...post,
        commentsCount:
          typeof res?.commentsCount === 'number' ? res.commentsCount : nextList.length,
      });
    } catch (err) {
      toast.error('Comment failed', err?.message || 'Unable to add your comment.');
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleSaveCommentEdit(event, commentId) {
    event.preventDefault();
    const errMsg = validateCommentText(editingCommentText);
    if (errMsg) {
      toast.warning('Check comment', errMsg);
      return;
    }

    setSavingCommentEdit(true);
    try {
      const res = await postService.updateComment(commentId, { text: editingCommentText });
      const updated = res?.comment;
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? updated || { ...c, text: editingCommentText.trim(), updatedAt: new Date().toISOString() }
            : c
        )
      );
      setEditingCommentId(null);
      setEditingCommentText('');
      toast.success('Comment updated');
    } catch (err) {
      toast.error('Update failed', err?.message || 'Unable to update comment.');
    } finally {
      setSavingCommentEdit(false);
    }
  }

  async function handleConfirmDeleteComment() {
    if (!commentToDelete) return;
    setDeletingComment(true);
    try {
      const res = await postService.deleteComment(commentToDelete.id);
      const remaining = comments.filter((c) => c.id !== commentToDelete.id);
      setComments(remaining);
      onPostUpdated?.({
        ...post,
        commentsCount:
          typeof res?.commentsCount === 'number' ? res.commentsCount : remaining.length,
      });
      setCommentToDelete(null);
      toast.info('Comment deleted');
    } catch (err) {
      toast.error('Delete failed', err?.message || 'Unable to delete comment.');
    } finally {
      setDeletingComment(false);
    }
  }

  return (
    <article id={`post-${post.id}`} className="card post-card">
      {/* Header */}
      <div className="post-card__header">
        <div className="post-card__author">
          <span className="person-cell__avatar" aria-hidden="true">
            {author.avatarUrl ? (
              <img src={author.avatarUrl} alt="" />
            ) : (
              getInitials(author.name)
            )}
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="post-card__author-name">{author.name}</div>
            <div className="post-card__meta">
              {author.department && <span>{author.department}</span>}
              {author.department && <span aria-hidden="true">·</span>}
              <span>{formatRelativeTime(post.createdAt)}</span>
              {post.updatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Edited</span>
                </>
              )}
              {post.topic && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    className="auth-link-btn"
                    style={{ fontSize: '0.79rem', fontWeight: 500 }}
                    onClick={() => onTopicClick?.(post.topic)}
                  >
                    {post.topic}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Author-only Edit / Delete Menu */}
        {isAuthor && (
          <div className="post-menu-wrap" ref={menuRef}>
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={`Manage post by ${author.name}`}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="post-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="post-menu__item"
                  onClick={() => {
                    setEditPostText(post.text || '');
                    setIsEditingPost(true);
                    setMenuOpen(false);
                  }}
                >
                  <Pencil size={14} aria-hidden="true" />
                  <span>Edit post</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="post-menu__item post-menu__item--danger"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmDeletePostOpen(true);
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  <span>Delete post</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Body or Inline Edit Form */}
      {isEditingPost ? (
        <form onSubmit={handleSavePostEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <label htmlFor={`edit-post-${post.id}`} className="sr-only">
            Edit post text
          </label>
          <textarea
            id={`edit-post-${post.id}`}
            className="composer-textarea"
            value={editPostText}
            onChange={(e) => setEditPostText(e.target.value)}
            disabled={savingPostEdit}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setIsEditingPost(false)}
              disabled={savingPostEdit}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={savingPostEdit}
            >
              {savingPostEdit ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : (
        post.text && <p className="post-card__text">{post.text}</p>
      )}

      {/* Attached Image with Zero-Broken-Image Fallback */}
      {post.imageUrl && (
        <div className="post-card__media">
          {imageBroken ? (
            <div className="post-card__media-fallback">
              <ImageOff size={18} aria-hidden="true" />
              <span>Image preview unavailable</span>
            </div>
          ) : (
            <img
              src={post.imageUrl}
              alt={`Attachment shared by ${author.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImageBroken(true)}
            />
          )}
        </div>
      )}

      {/* Counts Strip */}
      <div className="post-card__counts tabular-nums">
        <span>
          {Number(post.likesCount || 0)}{' '}
          {Number(post.likesCount || 0) === 1 ? 'like' : 'likes'}
        </span>
        <span>
          {Number(post.commentsCount || 0)}{' '}
          {Number(post.commentsCount || 0) === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      {/* Action Buttons */}
      <div className="post-card__actions">
        <button
          type="button"
          className={`post-action-btn${post.likedByMe ? ' post-action-btn--liked' : ''}`}
          onClick={handleToggleLike}
          disabled={liking}
          aria-pressed={Boolean(post.likedByMe)}
          aria-label={post.likedByMe ? 'Unlike post' : 'Like post'}
        >
          <Heart
            size={16}
            fill={post.likedByMe ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span>{post.likedByMe ? 'Liked' : 'Like'}</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={handleToggleComments}
          aria-expanded={commentsOpen}
          aria-label={`Comments (${post.commentsCount || 0})`}
        >
          <MessageCircle size={16} aria-hidden="true" />
          <span>Comment</span>
        </button>

        <button
          type="button"
          className="post-action-btn"
          onClick={handleShare}
          aria-label="Share post link"
        >
          <Share2 size={16} aria-hidden="true" />
          <span>Share</span>
        </button>

        <button
          type="button"
          className={`post-action-btn${isSaved ? ' post-action-btn--saved' : ''}`}
          onClick={() => onToggleSave?.(post.id)}
          aria-pressed={isSaved}
          aria-label={isSaved ? 'Remove post from saved' : 'Save post'}
        >
          <Bookmark
            size={16}
            fill={isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Expandable Comments Section */}
      {commentsOpen && (
        <div className="comments-section" aria-label="Comments">
          <form className="comment-form" onSubmit={handleAddComment}>
            <span className="person-cell__avatar" style={{ width: 30, height: 30, fontSize: '0.72rem' }} aria-hidden="true">
              {getInitials(user?.name)}
            </span>
            <label htmlFor={`comment-input-${post.id}`} className="sr-only">
              Write a comment
            </label>
            <input
              id={`comment-input-${post.id}`}
              type="text"
              className="comment-input"
              placeholder="Write a comment..."
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              disabled={submittingComment}
              maxLength={600}
            />
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={!newCommentText.trim() || submittingComment}
              aria-label="Submit comment"
            >
              <Send size={14} aria-hidden="true" />
              <span>Reply</span>
            </button>
          </form>

          {commentsLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <Skeleton height={44} />
              <Skeleton height={44} />
            </div>
          ) : commentsError ? (
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={16} className="alert__icon" aria-hidden="true" />
              <div>
                <span>{commentsError}</span>{' '}
                <button type="button" className="auth-link-btn" onClick={loadComments}>
                  Retry
                </button>
              </div>
            </div>
          ) : comments.length === 0 ? (
            <p className="field__hint" style={{ padding: '0.25rem 0' }}>
              No comments yet. Start the conversation above.
            </p>
          ) : (
            <div className="comment-list">
              {comments.map((comment) => {
                const cAuthor = comment.author || { id: comment.authorId, name: 'Team Member' };
                const canEditComment = canModifyItem(cAuthor.id || comment.authorId, user?.id);
                const isEditingThis = editingCommentId === comment.id;

                return (
                  <div key={comment.id} className="comment-item">
                    <span
                      className="person-cell__avatar"
                      style={{ width: 30, height: 30, fontSize: '0.72rem' }}
                      aria-hidden="true"
                    >
                      {cAuthor.avatarUrl ? (
                        <img src={cAuthor.avatarUrl} alt="" />
                      ) : (
                        getInitials(cAuthor.name)
                      )}
                    </span>

                    <div className="comment-bubble">
                      <div className="comment-bubble__top">
                        <span className="comment-bubble__author">{cAuthor.name}</span>
                        <span className="comment-bubble__time">
                          {formatRelativeTime(comment.createdAt)}
                          {comment.updatedAt ? ' · Edited' : ''}
                        </span>
                      </div>

                      {isEditingThis ? (
                        <form
                          onSubmit={(e) => handleSaveCommentEdit(e, comment.id)}
                          style={{ marginTop: '0.4rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}
                        >
                          <input
                            type="text"
                            className="comment-input"
                            aria-label="Edit comment text"
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                            disabled={savingCommentEdit}
                          />
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <button
                              type="submit"
                              className="btn btn--primary btn--sm"
                              disabled={savingCommentEdit}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn btn--secondary btn--sm"
                              onClick={() => {
                                setEditingCommentId(null);
                                setEditingCommentText('');
                              }}
                              disabled={savingCommentEdit}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <p className="comment-bubble__text">{comment.text}</p>
                          {canEditComment && (
                            <div className="comment-bubble__actions">
                              <button
                                type="button"
                                className="comment-inline-btn"
                                onClick={() => {
                                  setEditingCommentId(comment.id);
                                  setEditingCommentText(comment.text);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="comment-inline-btn comment-inline-btn--danger"
                                onClick={() => setCommentToDelete(comment)}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Delete Post Confirm Dialog */}
      <ConfirmDialog
        open={confirmDeletePostOpen}
        title="Delete this post?"
        description="This will permanently remove the post and all of its comments from the workplace feed."
        confirmLabel="Delete post"
        cancelLabel="Cancel"
        variant="danger"
        isSubmitting={deletingPost}
        onConfirm={handleConfirmDeletePost}
        onCancel={() => setConfirmDeletePostOpen(false)}
      />

      {/* Delete Comment Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(commentToDelete)}
        title="Delete this comment?"
        description="This comment will be permanently removed from the discussion."
        confirmLabel="Delete comment"
        cancelLabel="Cancel"
        variant="danger"
        isSubmitting={deletingComment}
        onConfirm={handleConfirmDeleteComment}
        onCancel={() => setCommentToDelete(null)}
      />
    </article>
  );
}
