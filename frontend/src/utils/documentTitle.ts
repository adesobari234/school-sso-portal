export const DEFAULT_DOCUMENT_TITLE = "Portal Sekolah Terpadu";

interface StudentDocumentTitleParams {
  documentType: string;
  studentName?: string;
  className?: string;
  periodLabel?: string;
}

function sanitizeFilenamePart(value: string): string {
  return value
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function formatClassLabel(className?: string): string {
  const cleaned = sanitizeFilenamePart(className || "");
  if (!cleaned || cleaned === "-") return "Tanpa Kelas";
  return /^kelas\b/i.test(cleaned) ? cleaned : `Kelas ${cleaned}`;
}

/**
 * Membangun judul halaman (`document.title`) agar saat dicetak/simpan PDF,
 * nama file otomatis mencerminkan jenis dokumen, nama siswa, dan kelasnya.
 */
export function buildStudentDocumentTitle({
  documentType,
  studentName,
  className,
  periodLabel,
}: StudentDocumentTitleParams): string {
  const parts = [
    sanitizeFilenamePart(documentType),
    sanitizeFilenamePart(studentName || "Siswa"),
    formatClassLabel(className),
  ];

  const cleanedPeriod = periodLabel ? sanitizeFilenamePart(periodLabel) : "";
  if (cleanedPeriod) {
    parts.push(cleanedPeriod);
  }

  return parts.filter(Boolean).join(" - ");
}
