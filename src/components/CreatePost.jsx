import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Send, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { validatePostContent, validatePostImage } from '../utils/feedHelpers';
import { getInitials } from '../utils/tableHelpers';

const TOPIC_OPTIONS = [
  'Company News',
  'Engineering',
  'Design System',
  'Team Culture',
  'Product Launch',
];

export function CreatePost({ onCreatePost }) {
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [text, setText] = useState('');
  const [topic, setTopic] = useState('Company News');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  function handleImageSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validatePostImage(file);
    if (validationError) {
      setError(validationError);
      event.target.value = '';
      return;
    }

    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }

    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleRemoveImage() {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const validationError = validatePostContent({ text, imageFile });
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onCreatePost({ text, imageFile, topic });
      setText('');
      handleRemoveImage();
    } catch (err) {
      setError(err?.message || 'Unable to publish your post right now.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const canSubmit = Boolean(text.trim() || imageFile) && !isSubmitting;

  return (
    <section className="card composer-card" aria-label="Create a post">
      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="composer-top">
          <span className="person-cell__avatar" aria-hidden="true">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="" />
            ) : (
              getInitials(user?.name)
            )}
          </span>

          <div style={{ flex: 1, minWidth: 0 }}>
            <label htmlFor="create-post-textarea" className="sr-only">
              Share an update with your team
            </label>
            <textarea
              id="create-post-textarea"
              className="composer-textarea"
              placeholder={`Share an update, milestone, or question, ${(user?.name || 'team').split(' ')[0]}...`}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              disabled={isSubmitting}
              maxLength={2000}
            />
          </div>
        </div>

        {imagePreview && (
          <div className="composer-preview">
            <img src={imagePreview} alt="Attached post preview" />
            <button
              type="button"
              className="btn btn--sm composer-preview__remove"
              onClick={handleRemoveImage}
              disabled={isSubmitting}
              aria-label="Remove attached image"
            >
              <X size={14} aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        )}

        {error && (
          <p className="field__error" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        <div className="composer-footer">
          <div className="composer-tools">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="avatar-upload__file-input"
              onChange={handleImageSelect}
              disabled={isSubmitting}
              aria-label="Attach image to post"
            />
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
            >
              <ImagePlus size={16} aria-hidden="true" />
              <span>{imageFile ? 'Change photo' : 'Photo'}</span>
            </button>

            <label htmlFor="create-post-topic" className="sr-only">
              Post topic
            </label>
            <select
              id="create-post-topic"
              className="filter-select"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isSubmitting}
              aria-label="Post topic"
            >
              {TOPIC_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span className="field__hint tabular-nums">{text.length}/2000</span>
            <button type="submit" className="btn btn--primary btn--sm" disabled={!canSubmit}>
              {isSubmitting ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <Send size={14} aria-hidden="true" />
              )}
              <span>{isSubmitting ? 'Posting...' : 'Post'}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
