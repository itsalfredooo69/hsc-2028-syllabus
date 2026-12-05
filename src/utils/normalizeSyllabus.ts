import type {
  Chapter,
  Paper,
  PaperMarks,
  Subject,
  SyllabusData,
  Topic,
} from '../types/syllabus';

interface RawTopic {
  id: string;
  title?: string;
  titleEn?: string;
  titleBn?: string;
  weight?: 'high' | 'medium' | 'low';
}

interface RawChapter {
  id: string;
  number: number;
  title?: string;
  titleEn?: string;
  titleBn?: string;
  recommendedClass?: string;
  estimatedHours?: number;
  topics?: RawTopic[];
}

interface RawPaperOrSubject {
  id: string;
  code?: string;
  stream?: string;
  name?: string;
  nameEn?: string;
  nameBn?: string;
  paper?: number;
  marks?: PaperMarks;
  chapters?: RawChapter[];
  papers?: {
    id: string;
    subjectId?: string;
    paperNumber?: 1 | 2;
    title?: string;
    titleBn?: string;
    code?: string;
    chapters?: RawChapter[];
  }[];
}

interface RawSyllabusPayload {
  batch?: string;
  batchLabel?: string;
  stream?: string;
  academicYear?: string;
  subjects?: RawPaperOrSubject[];
}

function normalizeTopic(raw: RawTopic): Topic {
  const titleEn = raw.title ?? raw.titleEn ?? '';
  const titleBn = raw.titleBn ?? '';
  return {
    id: raw.id,
    title: titleEn || titleBn,
    titleBn: titleBn || undefined,
    weight: raw.weight,
  };
}

function normalizeChapter(raw: RawChapter): Chapter {
  const titleEn = raw.title ?? raw.titleEn ?? '';
  const titleBn = raw.titleBn ?? '';
  return {
    id: raw.id,
    number: raw.number,
    title: titleEn || titleBn,
    titleBn: titleBn || undefined,
    recommendedClass: raw.recommendedClass,
    estimatedHours: raw.estimatedHours,
    topics: Array.isArray(raw.topics) ? raw.topics.map(normalizeTopic) : [],
  };
}

function stripPaperSuffixEn(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .replace(/\s+(1st|2nd)\s+Paper.*$/i, '')
    .trim();
}

function stripPaperSuffixBn(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .replace(/\s+(১ম|২য়)\s+পত্র.*$/g, '')
    .trim();
}

function buildShortPaperLabelBn(nameBn: string, paperNumber: 1 | 2, isSingle: boolean): string {
  const base = stripPaperSuffixBn(nameBn);
  if (isSingle) return base;
  return `${base} ${paperNumber === 1 ? '১ম পত্র' : '২য় পত্র'}`;
}

export function normalizeSyllabusData(rawInput: unknown): SyllabusData {
  const raw = (rawInput ?? {}) as RawSyllabusPayload;
  const rawSubjects = Array.isArray(raw.subjects) ? raw.subjects : [];

  const subjectMap = new Map<string, Subject>();

  for (const entry of rawSubjects) {
    // Format A: Nested subject -> papers[]
    if (Array.isArray(entry.papers) && entry.papers.length > 0) {
      const subjectId = entry.id;
      const subjectName = entry.name ?? entry.nameEn ?? subjectId;
      const subjectNameBn = entry.nameBn ?? subjectName;
      const papers: Paper[] = entry.papers.map((p) => {
        const num: 1 | 2 = p.paperNumber === 2 ? 2 : 1;
        return {
          id: p.id,
          subjectId,
          paperNumber: num,
          isSinglePaper: entry.papers!.length === 1,
          title: p.title ?? subjectName,
          titleBn: p.titleBn,
          shortLabelBn: buildShortPaperLabelBn(
            p.titleBn ?? subjectNameBn,
            num,
            entry.papers!.length === 1
          ),
          code: p.code ?? entry.code,
          stream: entry.stream,
          chapters: Array.isArray(p.chapters) ? p.chapters.map(normalizeChapter) : [],
        };
      });

      subjectMap.set(subjectId, {
        id: subjectId,
        name: subjectName,
        nameBn: subjectNameBn,
        code: entry.code ?? '',
        stream: entry.stream,
        papers,
      });
      continue;
    }

    // Format B: Flat paper-level entries in subjects[] (e.g. "ban-1", "ban-2", "ict", "phy-1")
    const baseKey = entry.id.replace(/-(1|2)$/, '');
    const paperNum: 1 | 2 = entry.paper === 2 || entry.id.endsWith('-2') ? 2 : 1;
    const rawNameEn = entry.nameEn ?? entry.name ?? entry.id;
    const rawNameBn = entry.nameBn ?? rawNameEn;

    let subject = subjectMap.get(baseKey);
    if (!subject) {
      subject = {
        id: baseKey,
        name: stripPaperSuffixEn(rawNameEn),
        nameBn: stripPaperSuffixBn(rawNameBn),
        code: entry.code ?? '',
        stream: entry.stream,
        papers: [],
      };
      subjectMap.set(baseKey, subject);
    }

    const paper: Paper = {
      id: entry.id,
      subjectId: baseKey,
      paperNumber: paperNum,
      title: rawNameEn,
      titleBn: rawNameBn,
      shortLabelBn: rawNameBn,
      code: entry.code,
      stream: entry.stream,
      marks: entry.marks,
      chapters: Array.isArray(entry.chapters)
        ? entry.chapters.map(normalizeChapter)
        : [],
    };
    subject.papers.push(paper);
  }

  // Mark single-paper subjects (e.g. ICT) cleanly
  const subjects = Array.from(subjectMap.values()).map((subj) => {
    const isSingle = subj.papers.length === 1;
    return {
      ...subj,
      papers: subj.papers.map((p) => ({
        ...p,
        isSinglePaper: isSingle,
        shortLabelBn: buildShortPaperLabelBn(
          p.titleBn ?? subj.nameBn,
          p.paperNumber,
          isSingle
        ),
      })),
    };
  });

  return {
    batch: raw.batch ?? raw.batchLabel ?? 'HSC 2028',
    stream: raw.stream ?? 'Science',
    academicYear: raw.academicYear ?? '2026–2027',
    subjects,
  };
}
