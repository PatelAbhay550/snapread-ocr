import {
  ChevronDown,
  ImagePlus,
  Images,
  Languages,
  LockKeyhole,
  Plus,
} from 'lucide-react';
import { LANGUAGES, MAX_FILES, type OcrLanguage } from '../types';

interface UploadPanelProps {
  hasImages: boolean;
  isBusy: boolean;
  language: OcrLanguage;
  onLanguageChange: (language: OcrLanguage) => void;
  onBrowse: () => void;
}

export function UploadPanel({
  hasImages,
  isBusy,
  language,
  onLanguageChange,
  onBrowse,
}: UploadPanelProps) {
  const statusLabel = hasImages ? (isBusy ? 'READING BATCH' : 'BATCH READY') : 'NEW BATCH';

  return (
    <section className="upload-panel" aria-label="Upload images for OCR">
      <div className="panel-topbar">
        <span className="window-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>{statusLabel}</span>
        <span className="panel-local">
          <LockKeyhole size={12} aria-hidden="true" />
          LOCAL ONLY
        </span>
      </div>

      {hasImages ? (
        <button type="button" className="add-more-zone" onClick={onBrowse}>
          <span className="add-icon" aria-hidden="true">
            <Plus size={22} />
          </span>
          <span className="add-copy">
            <strong>Add more images</strong>
            <small>Drop them anywhere, or click to browse</small>
          </span>
        </button>
      ) : (
        <button type="button" className="dropzone" onClick={onBrowse}>
          <span className="dropzone-icon-wrap" aria-hidden="true">
            <span className="ghost-card ghost-left" />
            <span className="ghost-card ghost-right" />
            <span className="dropzone-icon">
              <ImagePlus size={28} />
            </span>
          </span>
          <span className="dropzone-title">Drop images here</span>
          <span className="dropzone-sub">
            or <u>browse your files</u>
          </span>
          <span className="dropzone-meta">PNG, JPG, WEBP, BMP or GIF · up to 15 MB each</span>
        </button>
      )}

      <div className="upload-options">
        <div className="language-control">
          <label htmlFor="ocr-language">
            <Languages size={14} aria-hidden="true" />
            Text language
          </label>
          <div className="select-wrap">
            <select
              id="ocr-language"
              value={language}
              onChange={(event) => onLanguageChange(event.target.value as OcrLanguage)}
              title="Used for new images"
            >
              {LANGUAGES.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </div>
        </div>

        <span className="limit-note">
          <Images size={15} aria-hidden="true" />
          Up to {MAX_FILES} images at once
        </span>
      </div>
    </section>
  );
}
