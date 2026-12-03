export type BulkEnrollmentStatus =
  | 'enrolled'
  | 'already_enrolled'
  | 'not_found'
  | 'not_eligible'
  | 'invalid';

export interface BulkEnrollmentSummary {
  total_received: number;
  total_processed: number;
  duplicates_removed: number;
  enrolled: number;
  already_enrolled: number;
  not_found: number;
  not_eligible: number;
  invalid: number;
}

export interface BulkEnrollmentItemResult {
  email: string;
  status: BulkEnrollmentStatus;
  enrolled: boolean;
  reason: string;
}

export interface BulkEnrollmentResponse {
  subject_id: number;
  summary: BulkEnrollmentSummary;
  results: BulkEnrollmentItemResult[];
}
