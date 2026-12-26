import { useCallback, useEffect, useRef, useState } from 'react';
import { createWorker } from 'tesseract.js';
import {
  ACCEPTED_MIME_TYPES,
  MAX_FILES,
  MAX_FILE_BYTES,
  type OcrItem,
  type OcrLanguage,
} from '../types';

type OcrWorker = Awaited<ReturnType<typeof createWorker>>;

const ACCEPTED_EXTENSION = /\.(png|jpe?g|webp|bmp|gif)$/i;

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function humanizeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/fetch|network|load|download|import|worker/i.test(message)) {
    return 'The OCR engine could not load. Check your internet connection, then try again.';
  }
  if (/memory|alloc|too large|size/i.test(message)) {
    return 'This image is too large for the browser to read. Try a smaller copy of the photo.';
  }
  return 'This image could not be read. Try a sharper photo, or a different text language.';
}

export interface AddFilesResult {
  added: number;
  messages: string[];
}

export function useOcrQueue(language: OcrLanguage) {
  const [items, setItems] = useState<OcrItem[]>([]);

  const itemsRef = useRef<OcrItem[]>([]);
  const pendingRef = useRef<string[]>([]);
  const processingRef = useRef(false);
  const currentIdRef = useRef<string | null>(null);
  const workerRef = useRef<OcrWorker | null>(null);
  const workerLangRef = useRef<OcrLanguage | null>(null);
  const disposedRef = useRef(false);
  const languageRef = useRef(language);
  languageRef.current = language;

  const commit = useCallback((updater: (previous: OcrItem[]) => OcrItem[]) => {
    const next = updater(itemsRef.current);
    itemsRef.current = next;
    setItems(next);
  }, []);

  const updateItem = useCallback(
    (id: string, patch: Partial<Omit<OcrItem, 'id'>>) => {
      commit((previous) =>
        previous.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [commit],
  );

  const onWorkerProgress = useCallback(
    (message: { status?: string; progress?: number }) => {
      const id = currentIdRef.current;
      if (!id) return;
      const item = itemsRef.current.find((entry) => entry.id === id);
      if (!item || item.status !== 'processing') return;

      const ratio = typeof message.progress === 'number' ? message.progress : 0;
      let progress = item.progress;
      let stage = item.stage;

      switch (message.status) {
        case 'loading tesseract core':
          stage = 'Loading the reader';
          progress = 3 + Math.round(ratio * 8);
          break;
        case 'initializing tesseract':
          stage = 'Starting the reader';
          progress = 11 + Math.round(ratio * 8);
          break;
        case 'loading language traineddata':
          stage = 'Loading language data';
          progress = 19 + Math.round(ratio * 16);
          break;
        case 'initializing api':
          stage = 'Getting ready';
          progress = 35 + Math.round(ratio * 10);
          break;
        case 'recognizing text':
          stage = 'Reading text';
          progress = 45 + Math.round(ratio * 54);
          break;
        default:
          return;
      }

      const rounded = Math.min(progress, 99);
      if (rounded !== item.progress || stage !== item.stage) {
        updateItem(id, { progress: rounded, stage });
      }
    },
    [updateItem],
  );

  const terminateWorker = useCallback(async () => {
    const worker = workerRef.current;
    workerRef.current = null;
    workerLangRef.current = null;
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // The worker may already be stopped. There is nothing left to clean up.
      }
    }
  }, []);

  const ensureWorker = useCallback(
    async (lang: OcrLanguage): Promise<OcrWorker> => {
      if (workerRef.current && workerLangRef.current === lang) {
        return workerRef.current;
      }

      const oldWorker = workerRef.current;
      workerRef.current = null;
      workerLangRef.current = null;
      if (oldWorker) {
        try {
          await oldWorker.terminate();
        } catch {
          // A failed terminate should not stop the next OCR job.
        }
      }

      const worker = await createWorker(lang, 1, {
        logger: (message) => {
          onWorkerProgress({
            status: message.status,
            progress: typeof message.progress === 'number' ? message.progress : 0,
          });
        },
        errorHandler: (error) => {
          console.error('OCR worker error:', error);
        },
      });

      if (disposedRef.current) {
        await worker.terminate();
        throw new Error('OCR was cancelled.');
      }

      workerRef.current = worker;
      workerLangRef.current = lang;
      return worker;
    },
    [onWorkerProgress],
  );

  const runQueueRef = useRef<() => void>(() => undefined);

  const schedule = useCallback(() => {
    if (processingRef.current) return;
    processingRef.current = true;

    void (async () => {
      try {
        while (pendingRef.current.length > 0) {
          const id = pendingRef.current.shift();
          if (!id) continue;

          const item = itemsRef.current.find((entry) => entry.id === id);
          if (!item || item.status !== 'queued') continue;

          currentIdRef.current = id;
          const startedAt = performance.now();
          updateItem(id, {
            status: 'processing',
            progress: 2,
            stage: 'Warming up',
            error: undefined,
            durationMs: undefined,
          });

          try {
            const worker = await ensureWorker(item.language);
            if (disposedRef.current || !itemsRef.current.some((entry) => entry.id === id)) {
              continue;
            }

            updateItem(id, { progress: 45, stage: 'Reading text' });
            const result = await worker.recognize(item.file);
            if (disposedRef.current || !itemsRef.current.some((entry) => entry.id === id)) {
              continue;
            }

            updateItem(id, {
              status: 'done',
              progress: 100,
              stage: 'Done',
              text: normalizeText(result.data.text ?? ''),
              durationMs: Math.round(performance.now() - startedAt),
            });
          } catch (error) {
            if (disposedRef.current || !itemsRef.current.some((entry) => entry.id === id)) {
              continue;
            }
            console.error('OCR failed:', error);
            updateItem(id, {
              status: 'error',
              progress: 100,
              stage: 'Could not read',
              error: humanizeError(error),
            });
          } finally {
            if (currentIdRef.current === id) currentIdRef.current = null;
          }
        }
      } finally {
        processingRef.current = false;
        if (pendingRef.current.length > 0) {
          queueMicrotask(() => runQueueRef.current());
        }
      }
    })();
  }, [ensureWorker, updateItem]);

  runQueueRef.current = schedule;

  const addFiles = useCallback(
    (incoming: File[]): AddFilesResult => {
      const messages: string[] = [];
      const next: OcrItem[] = [];
      const existing = itemsRef.current;
      const seen = new Set(existing.map((item) => `${item.name}:${item.size}:${item.file.lastModified}`));
      let overLimit = 0;

      for (const file of incoming) {
        const typeOk =
          ACCEPTED_MIME_TYPES.has(file.type) ||
          (file.type === '' && ACCEPTED_EXTENSION.test(file.name));

        if (!typeOk) {
          messages.push(`${file.name} is not a PNG, JPG, WEBP, BMP or GIF image.`);
          continue;
        }
        if (file.size === 0) {
          messages.push(`${file.name} is empty.`);
          continue;
        }
        if (file.size > MAX_FILE_BYTES) {
          messages.push(`${file.name} is larger than 15 MB.`);
          continue;
        }

        const key = `${file.name}:${file.size}:${file.lastModified}`;
        if (seen.has(key)) {
          messages.push(`${file.name} is already in this batch.`);
          continue;
        }

        if (existing.length + next.length >= MAX_FILES) {
          overLimit += 1;
          continue;
        }

        seen.add(key);
        next.push({
          id: makeId(),
          file,
          name: file.name,
          size: file.size,
          previewUrl: URL.createObjectURL(file),
          status: 'queued',
          progress: 0,
          stage: 'Waiting in line',
          text: '',
          language: languageRef.current,
        });
      }

      if (overLimit > 0) {
        messages.push(
          `A batch can hold up to ${MAX_FILES} images. ${overLimit} file${overLimit === 1 ? ' was' : 's were'} skipped.`,
        );
      }

      if (next.length > 0) {
        commit((previous) => [...previous, ...next]);
        pendingRef.current.push(...next.map((item) => item.id));
        schedule();
      }

      return { added: next.length, messages };
    },
    [commit, schedule],
  );

  const removeItem = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);

      pendingRef.current = pendingRef.current.filter((entry) => entry !== id);
      commit((previous) => previous.filter((item) => item.id !== id));

      if (currentIdRef.current === id) {
        currentIdRef.current = null;
        void terminateWorker();
      }
    },
    [commit, terminateWorker],
  );

  const retryItem = useCallback(
    (id: string) => {
      const item = itemsRef.current.find((entry) => entry.id === id);
      if (!item || item.status !== 'error') return;

      updateItem(id, {
        status: 'queued',
        progress: 0,
        stage: 'Waiting in line',
        error: undefined,
        durationMs: undefined,
      });
      if (!pendingRef.current.includes(id)) pendingRef.current.push(id);
      schedule();
    },
    [schedule, updateItem],
  );

  const clearAll = useCallback(() => {
    pendingRef.current = [];
    currentIdRef.current = null;
    itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    commit(() => []);
    void terminateWorker();
  }, [commit, terminateWorker]);

  const updateText = useCallback(
    (id: string, text: string) => {
      updateItem(id, { text });
    },
    [updateItem],
  );

  useEffect(() => {
    disposedRef.current = false;

    return () => {
      disposedRef.current = true;
      pendingRef.current = [];
      currentIdRef.current = null;
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      itemsRef.current = [];

      const worker = workerRef.current;
      workerRef.current = null;
      workerLangRef.current = null;
      if (worker) void worker.terminate();
    };
  }, []);

  return {
    items,
    addFiles,
    removeItem,
    retryItem,
    clearAll,
    updateText,
  };
}
