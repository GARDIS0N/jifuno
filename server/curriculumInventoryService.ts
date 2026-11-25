import fs from 'fs';
import path from 'path';

export interface CurriculumInventoryRecord {
  id: string;
  grade_id: string;
  stage: string;
  learning_area_code: string;
  learning_area_name: string;
  track: string;
  strand_code: string | null;
  strand_title: string | null;
  sub_strand_code: string | null;
  sub_strand_title: string | null;
  specific_learning_outcome: string | null;
  suggested_learning_experiences: string[];
  key_inquiry_questions: string[];
  assessment_guidance: string | null;
  source_title: string;
  source_url_or_doc_id: string;
  source_page_number: string | null;
  source_version: string;
  verification_status: 'KICD_VERIFIED' | 'BACKFILLED_UNVERIFIED_CITATION' | 'OER_SCOPE_ONLY' | 'UNVERIFIED';
  acquisition_method: string;
  licensing_and_permitted_use: string;
}

export interface AcquisitionQueueItem {
  id: string;
  grade_id: string;
  learning_area_code: string;
  learning_area_name: string;
  track: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  blocker_status: string;
  portal_url: string | null;
  document_url: string | null;
  recommended_action: string;
  notes: string | null;
}

export class CurriculumInventoryService {
  private readonly inventoryPath: string;
  private readonly queuePath: string;

  constructor(baseDir?: string) {
    const dir = baseDir || path.resolve(process.cwd(), 'docs', 'curriculum', 'inventory');
    this.inventoryPath = path.join(dir, 'grades-1-9-inventory.json');
    this.queuePath = path.join(dir, 'acquisition-queue.json');
  }

  public getInventory(filters?: {
    gradeId?: string;
    learningAreaCode?: string;
    verificationStatus?: string;
    track?: string;
  }): {
    generated_at: string;
    total_records: number;
    grade_summary: Record<string, any>;
    records: CurriculumInventoryRecord[];
  } {
    if (!fs.existsSync(this.inventoryPath)) {
      return { generated_at: '', total_records: 0, grade_summary: {}, records: [] };
    }
    const raw = JSON.parse(fs.readFileSync(this.inventoryPath, 'utf-8'));
    let records: CurriculumInventoryRecord[] = raw.records || [];
    if (filters?.gradeId && filters.gradeId !== 'ALL') {
      records = records.filter(r => r.grade_id === filters.gradeId);
    }
    if (filters?.learningAreaCode && filters.learningAreaCode !== 'ALL') {
      records = records.filter(r => r.learning_area_code === filters.learningAreaCode);
    }
    if (filters?.verificationStatus && filters.verificationStatus !== 'ALL') {
      records = records.filter(r => r.verification_status === filters.verificationStatus);
    }
    if (filters?.track && filters.track !== 'ALL') {
      records = records.filter(r => r.track === filters.track);
    }
    return {
      generated_at: raw.generated_at,
      total_records: records.length,
      grade_summary: raw.grade_summary || {},
      records
    };
  }

  public getAcquisitionQueue(filters?: {
    gradeId?: string;
    priority?: string;
    blockerStatus?: string;
  }): {
    generated_at: string;
    total_items: number;
    high_priority_count: number;
    grade_9_missing_or_broken: AcquisitionQueueItem[];
    items: AcquisitionQueueItem[];
  } {
    if (!fs.existsSync(this.queuePath)) {
      return { generated_at: '', total_items: 0, high_priority_count: 0, grade_9_missing_or_broken: [], items: [] };
    }
    const raw = JSON.parse(fs.readFileSync(this.queuePath, 'utf-8'));
    let items: AcquisitionQueueItem[] = raw.items || [];
    if (filters?.gradeId && filters.gradeId !== 'ALL') {
      items = items.filter(i => i.grade_id === filters.gradeId);
    }
    if (filters?.priority && filters.priority !== 'ALL') {
      items = items.filter(i => i.priority === filters.priority);
    }
    if (filters?.blockerStatus && filters.blockerStatus !== 'ALL') {
      items = items.filter(i => i.blocker_status === filters.blockerStatus);
    }
    return {
      generated_at: raw.generated_at,
      total_items: items.length,
      high_priority_count: items.filter(i => i.priority === 'HIGH').length,
      grade_9_missing_or_broken: raw.grade_9_missing_or_broken || [],
      items
    };
  }
}

export const curriculumInventoryService = new CurriculumInventoryService();
