import {
  Check,
  CircleAlert,
  Clock,
  Copy,
  Download,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { languageLabel, type OcrItem } from '../types';

interface ResultCardProps {
  item: OcrItem;
  index: number;
  copied: boolean;
  onTextChange: (id: string, text: string) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  onCopy: (item: OcrItem) => void;
  onDownload: (item: OcrItem) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export function ResultCard({
  item,
  index,
  copied,
  onTextChange,
  onRemove,
  onRetry,
  onCopy,
  onDownload,
}: ResultCardProps) {
  const wordCount = item.text.trim() ? item.text.trim().split(/\s+/).length : 0;
  const isPending = item.status === 'queued' || item.status === 'processing';

  return (
    <article
      className={`result-card status-${item.status}`}
      aria-label={`OCR result for ${item.name}`}
    >
      <div className="card-head">
        <div className="thumb-wrap">
          <img className="thumb" src={item.previewUrl} alt="" />
          <span className="thumb-index">{String(index + 1).padStart(2, '0')}</span>
        </div>

        <div className="file-info">
          <div className="file-top">
            <div className="file-name" title={item.name}>
              {item.name}
            </div>
            <button
              type="button"
              className="icon-btn subtle"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
              title="Remove image"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="file-meta">
            {formatBytes(item.size)}
            <i aria-hidden="true" />
            {languageLabel(item.language)}
          </div>

          {item.status === 'queued' && (
            <div className="status-row">
              <span className="status-chip queued">
                <Clock size={12} aria-hidden="true" />
                Waiting
              </span>
              <span className="status-note">Next in line</span>
            </div>
          )}

          {item.status === 'processing' && (
            <div className="processing-block">
              <div className="status-row">
                <span className="status-chip working">
                  <LoaderCircle className="spin" size={12} aria-hidden="true" />
                  {item.stage}
                </span>
                <span className="status-note">{Math.round(item.progress)}%</span>
              </div>
              <div className="mini-progress" aria-hidden="true">
                <span style={{ width: `${item.progress}%` }} />
              </div>
            </div>
          )}

          {item.status === 'done' && (
            <div className="status-row">
              <span className="status-chip done">
                <Check size={12} aria-hidden="true" />
                Read
              </span>
              <span className="status-note">
                {item.text
                  ? `${wordCount} ${wordCount === 1 ? 'word' : 'words'}${
                      item.durationMs ? ` · ${formatDuration(item.durationMs)}` : ''
                    }`
                  : 'No text found'}
              </span>
            </div>
          )}

          {item.status === 'error' && (
            <div className="status-row">
              <span className="status-chip error">
                <CircleAlert size={12} aria-hidden="true" />
                Failed
              </span>
              <button type="button" className="text-btn" onClick={() => onRetry(item.id)}>
                <RotateCcw size={12} aria-hidden="true" />
                Retry
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="receipt-divider" aria-hidden="true" />

      <div className="card-body">
        {isPending && (
          <div className="pending-block" aria-live="polite">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <p className="pending-note">
              <Sparkles size={14} aria-hidden="true" />
              {item.status === 'processing'
                ? 'Finding words and lines. This can take a few seconds.'
                : 'This image will start as soon as the one before it is done.'}
            </p>
          </div>
        )}

        {item.status === 'error' && (
          <div className="error-box" role="alert">
            <CircleAlert size={19} aria-hidden="true" />
            <div>
              <strong>We could not read this image.</strong>
              <p>{item.error}</p>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => onRetry(item.id)}>
                <RotateCcw size={14} aria-hidden="true" />
                Try again
              </button>
            </div>
          </div>
        )}

        {item.status === 'done' && (
          <>
            {!item.text && (
              <p className="empty-note">
                No text was found. Try a sharper photo, more light, or take the picture straight on.
              </p>
            )}
            <label className="sr-only" htmlFor={`ocr-text-${item.id}`}>
              Extracted text from {item.name}
            </label>
            <textarea
              id={`ocr-text-${item.id}`}
              className="ocr-text"
              value={item.text}
              onChange={(event) => onTextChange(item.id, event.target.value)}
              placeholder="No text found. You can type notes here."
              rows={12}
              spellCheck={false}
            />
            <div className="card-foot">
              <span className="char-count">
                {item.text.length} {item.text.length === 1 ? 'character' : 'characters'}
              </span>
              <div className="card-actions">
                <button
                  type="button"
                  className="btn btn-small btn-ghost"
                  onClick={() => onCopy(item)}
                  disabled={!item.text.trim()}
                >
                  {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-ghost"
                  onClick={() => onDownload(item)}
                  disabled={!item.text.trim()}
                >
                  <Download size={14} aria-hidden="true" />
                  .txt
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
