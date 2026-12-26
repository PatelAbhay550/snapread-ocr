import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  Plus,
  ScanLine,
  Trash2,
  X,
} from 'lucide-react';
import { ResultCard } from './components/ResultCard';
import { UploadPanel } from './components/UploadPanel';
import { useOcrQueue } from './hooks/useOcrQueue';
import { languageLabel, type OcrItem, type OcrLanguage } from './types';

const REPO_URL = 'https://github.com/PatelAbhay550/snapread-ocr';

const FAQS = [
  {
    question: 'How do I turn an image into text?',
    answer:
      'Drop one or more images into the upload panel, or click it to browse your files. SnapRead reads them one at a time and puts the editable text in a result box. Fix any mistakes, then copy the text or download it as a .txt file.',
  },
  {
    question: 'Are my images uploaded to a server?',
    answer:
      'No. OCR runs in your browser with Tesseract.js, so your images stay on your device. The OCR engine and language data download once from a public CDN and are cached after that.',
  },
  {
    question: 'Is SnapRead free?',
    answer:
      'Yes. SnapRead is free and open source, with no account and no paid tiers. There are no daily limits.',
  },
  {
    question: 'Which image formats and languages are supported?',
    answer:
      'Use PNG, JPG, WEBP, BMP, or GIF images up to 15 MB each, with up to 20 images in one batch. Text language can be English, Hindi, Spanish, French, German, or Portuguese.',
  },
  {
    question: 'Can I edit or export the OCR text?',
    answer:
      'Yes. Each result is editable before you export it. Copy one result, copy the whole batch, or download a single result or the full batch as a .txt file.',
  },
  {
    question: 'How accurate is the OCR?',
    answer:
      'Clear photos of printed text work best. Accuracy depends on lighting, blur, contrast, and language. Review each result and fix mistakes in the text box before export. Handwriting may be less accurate.',
  },
];

function GitHubIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.79-.25.79-.56v-2.18c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.78 1.2 1.78 1.2 1.04 1.77 2.72 1.26 3.38.97.1-.75.4-1.26.73-1.55-2.57-.3-5.27-1.28-5.27-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.28 5.69.41.36.78 1.07.78 2.15v3.19c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
    </svg>
  );
}

async function writeToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to the selection-based copy method below.
  }

  const helper = document.createElement('textarea');
  helper.value = text;
  helper.setAttribute('readonly', '');
  helper.style.position = 'fixed';
  helper.style.left = '-9999px';
  helper.style.opacity = '0';
  document.body.appendChild(helper);
  helper.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  helper.remove();
  return copied;
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function baseName(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '') || 'snapread-result';
}

function buildCombinedText(items: OcrItem[]): string {
  return items
    .filter((item) => item.status === 'done' && item.text.trim())
    .map((item) => `${item.name}\n${'-'.repeat(40)}\n\n${item.text.trim()}`)
    .join('\n\n\n');
}

interface Notice {
  id: number;
  text: string;
  tone: 'info' | 'warn';
}

function App() {
  const [language, setLanguage] = useState<OcrLanguage>('eng');
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const previousCountRef = useRef(0);

  const { items, addFiles, removeItem, retryItem, clearAll, updateText } = useOcrQueue(language);

  const showNotice = useCallback((text: string, tone: Notice['tone'] = 'info') => {
    setNotice({ id: Date.now(), text, tone });
  }, []);

  const handleFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      const result = addFiles(files);
      if (result.messages.length > 0) {
        showNotice(result.messages.join(' '), result.added > 0 ? 'info' : 'warn');
      }
    },
    [addFiles, showNotice],
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(Array.from(event.target.files ?? []));
    event.target.value = '';
  };

  useEffect(() => {
    if (!notice) return;
    const currentId = notice.id;
    const timer = window.setTimeout(() => {
      setNotice((current) => (current?.id === currentId ? null : current));
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const onDragEnter = (event: DragEvent) => {
      if (!Array.from(event.dataTransfer?.types ?? []).includes('Files')) return;
      event.preventDefault();
      setIsDragging(true);
    };
    const onDragOver = (event: DragEvent) => {
      if (!Array.from(event.dataTransfer?.types ?? []).includes('Files')) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    };
    const onDragLeave = (event: DragEvent) => {
      if (!Array.from(event.dataTransfer?.types ?? []).includes('Files')) return;
      event.preventDefault();
      if (event.clientX <= 0 || event.clientY <= 0) setIsDragging(false);
      if (event.relatedTarget === null) setIsDragging(false);
    };
    const onDrop = (event: DragEvent) => {
      if (!Array.from(event.dataTransfer?.types ?? []).includes('Files')) return;
      event.preventDefault();
      setIsDragging(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      handleFiles(files);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleFiles]);

  useEffect(() => {
    const previous = previousCountRef.current;
    previousCountRef.current = items.length;
    if (previous === 0 && items.length > 0) {
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultsRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [items.length]);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const markCopied = useCallback((key: string) => {
    setCopied(key);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(null), 1800);
  }, []);

  const handleCopyItem = useCallback(
    async (item: OcrItem) => {
      const ok = await writeToClipboard(item.text.trim());
      if (ok) {
        markCopied(item.id);
      } else {
        showNotice('Copy failed. Select the text in the box and copy it manually.', 'warn');
      }
    },
    [markCopied, showNotice],
  );

  const handleCopyAll = async () => {
    const content = buildCombinedText(items);
    if (!content) return;
    const ok = await writeToClipboard(content);
    if (ok) {
      markCopied('all');
    } else {
      showNotice('Copy failed. Try the copy button on each image instead.', 'warn');
    }
  };

  const handleDownloadItem = (item: OcrItem) => {
    downloadText(`${baseName(item.name)}.txt`, `${item.text.trim()}\n`);
  };

  const handleDownloadAll = () => {
    const content = buildCombinedText(items);
    if (!content) return;
    downloadText('snapread-ocr.txt', `${content}\n`);
  };

  const handleClearAll = () => {
    setCopied(null);
    clearAll();
  };

  const doneCount = items.filter((item) => item.status === 'done').length;
  const errorCount = items.filter((item) => item.status === 'error').length;
  const isBusy = items.some((item) => item.status === 'queued' || item.status === 'processing');
  const hasText = items.some((item) => item.status === 'done' && item.text.trim());
  const batchProgress =
    items.length > 0
      ? Math.round(items.reduce((sum, item) => sum + item.progress, 0) / items.length)
      : 0;
  const processingIndex = items.findIndex((item) => item.status === 'processing');
  const activePosition =
    processingIndex >= 0
      ? processingIndex + 1
      : Math.min(doneCount + errorCount + 1, Math.max(1, items.length));

  let batchHeading = 'Your batch is empty.';
  if (isBusy) {
    batchHeading = `Reading image ${activePosition} of ${items.length}.`;
  } else if (doneCount === items.length && items.length > 0) {
    batchHeading = items.length === 1 ? 'Your image is ready.' : `All ${items.length} images are ready.`;
  } else if (doneCount > 0) {
    batchHeading = `${doneCount} of ${items.length} images read.`;
  } else if (errorCount > 0) {
    batchHeading = 'These images need another try.';
  }

  const batchSubtext = isBusy
    ? 'SnapRead reads one image at a time. Keep this tab open while it works.'
    : errorCount > 0
      ? `Check your internet connection, then retry the ${errorCount === 1 ? 'failed image' : 'failed images'}.`
      : 'Edit any result before you copy or download it.';

  return (
    <div className="app-shell" id="top">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="SnapRead home">
          <span className="brand-mark" aria-hidden="true">
            <ScanLine size={21} strokeWidth={2.4} />
          </span>
          <span className="brand-name">SnapRead</span>
        </a>

        <nav className="site-nav" aria-label="Main navigation">
          <a className="github-link" href={REPO_URL} target="_blank" rel="noreferrer">
            <GitHubIcon size={17} />
            <span>GitHub</span>
          </a>
        </nav>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              Image to text,
              <br />
              <em>read in seconds.</em>
            </h1>

            <p className="hero-lead">
              Turn receipts, notes and labels into clean, editable text with image OCR that runs in
              your browser. Drop in a batch and let SnapRead read it.
            </p>

            <p className="hero-meta">
              Up to 20 images at once. Copy or download every result.
            </p>
          </div>

          <div className="panel-stage" id="workspace">
            <UploadPanel
              hasImages={items.length > 0}
              isBusy={isBusy}
              language={language}
              onLanguageChange={setLanguage}
              onBrowse={openFilePicker}
            />
            <p className="panel-footnote">
              Your images are never uploaded. The OCR engine downloads once from a public CDN, then
              your browser caches it.
            </p>
          </div>
        </section>

        {items.length > 0 && (
          <section className="workspace" id="results" ref={resultsRef} aria-labelledby="batch-title">
            <div className="workspace-head">
              <div>
                <h2 id="batch-title" aria-live="polite">
                  {batchHeading}
                </h2>
                <p>{batchSubtext}</p>
              </div>

              <div className="batch-actions">
                <button type="button" className="btn btn-ghost" onClick={openFilePicker}>
                  <Plus size={16} aria-hidden="true" />
                  Add images
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void handleCopyAll()}
                  disabled={!hasText}
                >
                  {copied === 'all' ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <Copy size={16} aria-hidden="true" />
                  )}
                  {copied === 'all' ? 'Copied all' : 'Copy all'}
                </button>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={handleDownloadAll}
                  disabled={!hasText}
                >
                  <Download size={16} aria-hidden="true" />
                  Download .txt
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={handleClearAll}
                  aria-label="Clear all images"
                  title="Clear all images"
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              className="batch-progress"
              role="progressbar"
              aria-label="Batch progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={batchProgress}
            >
              <span style={{ width: `${batchProgress}%` }} />
            </div>

            <div className={`results-grid${items.length === 1 ? ' single' : ''}`}>
              {items.map((item) => (
                <ResultCard
                  key={item.id}
                  item={item}
                  copied={copied === item.id}
                  onTextChange={updateText}
                  onRemove={removeItem}
                  onRetry={retryItem}
                  onCopy={(entry) => void handleCopyItem(entry)}
                  onDownload={handleDownloadItem}
                />
              ))}
            </div>
          </section>
        )}

        <section className="guide" id="faq" aria-labelledby="faq-title">
          <div className="guide-intro">
            <h2 id="faq-title">
              Image to text, <em>without the upload.</em>
            </h2>
            <p>
              SnapRead is a free OCR tool for receipts, typed notes, labels, screenshots and scanned
              pages. Tesseract.js runs in a Web Worker on your device, so the images you add stay in
              your browser. Edit each result, then copy it or save the batch as a text file.
            </p>
          </div>

          <div className="faq-list">
            {FAQS.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <span>SnapRead</span>
          <span className="footer-tag">Made for paper piles.</span>
        </div>
        <div className="footer-links">
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            Open source on GitHub
          </a>
          <a href="#top">Back to top</a>
        </div>
      </footer>

      <input
        ref={fileInputRef}
        className="sr-only"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/bmp,image/gif"
        multiple
        onChange={handleInputChange}
        aria-label="Choose images to read"
      />

      {isDragging && (
        <div className="drop-overlay" aria-hidden="true">
          <div>
            <strong>Drop images to add them</strong>
            <span>
              They join this batch and run on this device in {languageLabel(language)}.
            </span>
          </div>
        </div>
      )}

      {notice && (
        <div className={`toast ${notice.tone}`} role="status">
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message">
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
