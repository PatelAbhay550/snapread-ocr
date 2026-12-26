export const LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'por', label: 'Portuguese' },
] as const;

export type OcrLanguage = (typeof LANGUAGES)[number]['code'];

export type ItemStatus = 'queued' | 'processing' | 'done' | 'error';

export interface OcrItem {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
  status: ItemStatus;
  progress: number;
  stage: string;
  text: string;
  language: OcrLanguage;
  error?: string;
  durationMs?: number;
}

export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;

export const ACCEPTED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/bmp',
  'image/gif',
]);

export function languageLabel(code: OcrLanguage): string {
  return LANGUAGES.find((language) => language.code === code)?.label ?? code;
}
