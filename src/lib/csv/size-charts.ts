import { SizeChartRowInputSchema } from '@/lib/validation/schemas';

export const SIZE_CHART_CSV_HEADERS = [
  'brand_slug',
  'category_slug',
  'gender',
  'size_label',
  'sort_order',
  'chest_min',
  'chest_max',
  'waist_min',
  'waist_max',
  'hips_min',
  'hips_max',
  'shoulder_min',
  'shoulder_max',
  'sleeve_min',
  'sleeve_max',
  'inseam_min',
  'inseam_max',
  'height_min',
  'height_max',
] as const;

export interface CsvExportRow {
  brand_slug: string;
  category_slug: string;
  gender: string;
  size_label: string;
  sort_order: number;
  chest_min: number | null;
  chest_max: number | null;
  waist_min: number | null;
  waist_max: number | null;
  hips_min: number | null;
  hips_max: number | null;
  shoulder_min: number | null;
  shoulder_max: number | null;
  sleeve_min: number | null;
  sleeve_max: number | null;
  inseam_min: number | null;
  inseam_max: number | null;
  height_min: number | null;
  height_max: number | null;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Mitigate CSV formula injection in spreadsheet tools
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeSizeChartsToCsv(rows: CsvExportRow[]): string {
  const lines = [SIZE_CHART_CSV_HEADERS.join(',')];
  for (const row of rows) {
    const cells = SIZE_CHART_CSV_HEADERS.map((h) => escapeCsvCell(row[h]));
    lines.push(cells.join(','));
  }
  return lines.join('\n');
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedCsvResult {
  validRows: Array<{
    brand_id: string;
    category_id: string;
    gender: 'men' | 'women' | 'kids';
    size_label: string;
    sort_order: number;
    chest_min: number | null;
    chest_max: number | null;
    waist_min: number | null;
    waist_max: number | null;
    hips_min: number | null;
    hips_max: number | null;
    shoulder_min: number | null;
    shoulder_max: number | null;
    sleeve_min: number | null;
    sleeve_max: number | null;
    inseam_min: number | null;
    inseam_max: number | null;
    height_min: number | null;
    height_max: number | null;
  }>;
  errors: Array<{ line: number; message: string }>;
}

export function parseSizeChartCsv(params: {
  csvText: string;
  brandIdBySlug: Map<string, string>;
  categoryIdBySlug: Map<string, string>;
}): ParsedCsvResult {
  const { csvText, brandIdBySlug, categoryIdBySlug } = params;
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      validRows: [],
      errors: [{ line: 1, message: 'CSV must include a header row and at least one data row.' }],
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const requiredHeaders = ['brand_slug', 'category_slug', 'gender', 'size_label'];
  for (const req of requiredHeaders) {
    if (!headers.includes(req)) {
      return {
        validRows: [],
        errors: [{ line: 1, message: `Missing required CSV column: ${req}` }],
      };
    }
  }

  const validRows: ParsedCsvResult['validRows'] = [];
  const errors: ParsedCsvResult['errors'] = [];

  for (let idx = 1; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const cols = parseCsvLine(lines[idx]);
    const record: Record<string, string> = {};
    headers.forEach((h, i) => {
      record[h] = cols[i] ?? '';
    });

    const brandSlug = (record.brand_slug ?? '').toLowerCase();
    const categorySlug = (record.category_slug ?? '').toLowerCase();
    const brandId = brandIdBySlug.get(brandSlug);
    const categoryId = categoryIdBySlug.get(categorySlug);

    if (!brandId) {
      errors.push({ line: lineNo, message: `Unknown brand_slug "${brandSlug}"` });
      continue;
    }
    if (!categoryId) {
      errors.push({ line: lineNo, message: `Unknown category_slug "${categorySlug}"` });
      continue;
    }

    const parsed = SizeChartRowInputSchema.safeParse({
      brand_id: brandId,
      category_id: categoryId,
      gender: (record.gender ?? '').toLowerCase(),
      size_label: record.size_label,
      sort_order: record.sort_order || 0,
      chest_min: record.chest_min,
      chest_max: record.chest_max,
      waist_min: record.waist_min,
      waist_max: record.waist_max,
      hips_min: record.hips_min,
      hips_max: record.hips_max,
      shoulder_min: record.shoulder_min,
      shoulder_max: record.shoulder_max,
      sleeve_min: record.sleeve_min,
      sleeve_max: record.sleeve_max,
      inseam_min: record.inseam_min,
      inseam_max: record.inseam_max,
      height_min: record.height_min,
      height_max: record.height_max,
    });

    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => i.message).join('; ');
      errors.push({ line: lineNo, message: msg });
      continue;
    }

    validRows.push(parsed.data);
  }

  return { validRows, errors };
}
