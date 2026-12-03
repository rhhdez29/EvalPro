export type MatrixCellStatus =
  | 'completed'
  | 'fraud'
  | 'not_submitted'
  | 'needs_grading'
  | 'in_progress';

export interface MatrixExamColumn {
  id: number;
  title: string;
  start_date: string | null;
  end_date: string | null;
  total_score: number;
  status: string;
}

export interface MatrixCellResult {
  score: number;
  status: MatrixCellStatus;
}

export interface MatrixStudentRow {
  student_id: number;
  full_name: string;
  enrollment_id: string;
  email: string;
  results: Record<string, MatrixCellResult>;
}

export interface SubjectResultsMatrix {
  subject_id: number;
  subject_name: string;
  exams: MatrixExamColumn[];
  students: MatrixStudentRow[];
}
