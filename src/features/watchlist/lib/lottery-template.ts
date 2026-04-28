import crypto from "node:crypto";
import type {
  LotteryRecord,
  LotteryTemplate,
  TemplateStatistics,
  TemplateType,
} from "@/features/watchlist/types";

export const TEMPLATES_STORAGE_KEY = "movies-to-watch.lottery-templates.v1";
export const RECORDS_STORAGE_KEY = "movies-to-watch.lottery-records.v1";

function generateId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function generateTemplateHash(title: string, options: string[]): string {
  const normalizedOptions = [...options].sort().join("|");
  const data = `${title}:${normalizedOptions}`;
  if (crypto.createHash) {
    return crypto.createHash("sha256").update(data).digest("hex");
  }
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseTemplate(input: unknown): LotteryTemplate | null {
  if (!isRecord(input)) {
    return null;
  }

  const id = typeof input.id === "string" ? input.id : generateId();
  const type = (input.type === "quick" || input.type === "custom") ? input.type : "custom";
  const title = typeof input.title === "string" ? input.title : "";
  const options = Array.isArray(input.options) 
    ? input.options.filter((o): o is string => typeof o === "string")
    : [];
  const createdAt = typeof input.createdAt === "string" ? input.createdAt : new Date().toISOString();
  const updatedAt = typeof input.updatedAt === "string" ? input.updatedAt : createdAt;

  if (!title || options.length === 0) {
    return null;
  }

  return { id, type, title, options, createdAt, updatedAt } satisfies LotteryTemplate;
}

function parseRecord(input: unknown): LotteryRecord | null {
  if (!isRecord(input)) {
    return null;
  }

  const id = typeof input.id === "string" ? input.id : generateId();
  const templateId = typeof input.templateId === "string" ? input.templateId : "";
  const templateType = (input.templateType === "quick" || input.templateType === "custom") 
    ? input.templateType 
    : "custom";
  const templateTitle = typeof input.templateTitle === "string" ? input.templateTitle : "";
  const templateOptions = Array.isArray(input.templateOptions)
    ? input.templateOptions.filter((o): o is string => typeof o === "string")
    : [];
  const winner = typeof input.winner === "string" ? input.winner : "";
  const spunAt = typeof input.spunAt === "string" ? input.spunAt : new Date().toISOString();

  if (!templateId || !winner) {
    return null;
  }

  return {
    id,
    templateId,
    templateType,
    templateTitle,
    templateOptions,
    winner,
    spunAt,
  } satisfies LotteryRecord;
}

export function parseTemplates(input: unknown): LotteryTemplate[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input.map(parseTemplate).filter((t): t is LotteryTemplate => t !== null);
}

export function parseRecords(input: unknown): LotteryRecord[] {
  if (!Array.isArray(input)) {
    return [];
  }
  return input.map(parseRecord).filter((r): r is LotteryRecord => r !== null);
}

export function readTemplatesFromStorage(
  storage: Pick<Storage, "getItem"> | null,
): LotteryTemplate[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return parseTemplates(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeTemplatesToStorage(
  storage: Pick<Storage, "setItem"> | null,
  templates: LotteryTemplate[],
) {
  if (!storage) {
    return;
  }
  storage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates));
}

export function readRecordsFromStorage(
  storage: Pick<Storage, "getItem"> | null,
): LotteryRecord[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return parseRecords(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function writeRecordsToStorage(
  storage: Pick<Storage, "setItem"> | null,
  records: LotteryRecord[],
) {
  if (!storage) {
    return;
  }
  storage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
}

export function findOrCreateTemplate(
  templates: LotteryTemplate[],
  type: TemplateType,
  title: string,
  options: string[],
): { template: LotteryTemplate; isNew: boolean } {
  const targetHash = generateTemplateHash(title, options);
  
  const existing = templates.find((t) => {
    const existingHash = generateTemplateHash(t.title, t.options);
    return existingHash === targetHash && t.type === type;
  });

  if (existing) {
    return { template: existing, isNew: false };
  }

  const now = new Date().toISOString();
  const newTemplate: LotteryTemplate = {
    id: generateId(),
    type,
    title,
    options,
    createdAt: now,
    updatedAt: now,
  };

  return { template: newTemplate, isNew: true };
}

export function createLotteryRecord(
  template: LotteryTemplate,
  winner: string,
): LotteryRecord {
  return {
    id: generateId(),
    templateId: template.id,
    templateType: template.type,
    templateTitle: template.title,
    templateOptions: [...template.options],
    winner,
    spunAt: new Date().toISOString(),
  };
}

export function calculateStatistics(
  records: LotteryRecord[],
  templates: LotteryTemplate[],
): TemplateStatistics[] {
  const templateMap = new Map(templates.map((t) => [t.id, t]));
  const recordGroups = new Map<string, LotteryRecord[]>();

  for (const record of records) {
    const groupKey = record.templateId;
    if (!recordGroups.has(groupKey)) {
      recordGroups.set(groupKey, []);
    }
    recordGroups.get(groupKey)!.push(record);
  }

  const statistics: TemplateStatistics[] = [];

  for (const [templateId, groupRecords] of recordGroups.entries()) {
    const template = templateMap.get(templateId);
    if (!template) {
      continue;
    }

    const optionCounts: Record<string, number> = {};
    for (const option of template.options) {
      optionCounts[option] = 0;
    }

    let lastSpunAt: string | null = null;
    for (const record of groupRecords) {
      const winner = record.winner;
      if (winner in optionCounts) {
        const currentCount = optionCounts[winner];
        if (currentCount !== undefined) {
          optionCounts[winner] = currentCount + 1;
        }
      }
      if (!lastSpunAt || record.spunAt > lastSpunAt) {
        lastSpunAt = record.spunAt;
      }
    }

    const totalSpins = groupRecords.length;

    statistics.push({
      templateId: template.id,
      templateType: template.type,
      templateTitle: template.title,
      templateOptions: [...template.options],
      totalSpins,
      optionCounts,
      lastSpunAt,
    });
  }

  return statistics.sort((a, b) => {
    if (a.lastSpunAt && b.lastSpunAt) {
      return new Date(b.lastSpunAt).getTime() - new Date(a.lastSpunAt).getTime();
    }
    return b.totalSpins - a.totalSpins;
  });
}
