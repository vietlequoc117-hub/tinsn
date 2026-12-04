export interface CellData {
  questions: number;
  score: number;
}

export interface KnowledgeUnit {
  name: string;
  requirements?: {
    know: string;
    understand: string;
    apply: string;
  };
  levels: {
    mc: {
      know: CellData;
      understand: CellData;
      apply: CellData;
    };
    tf: {
      know: CellData;
      understand: CellData;
      apply: CellData;
    };
    sa: {
      know: CellData;
      understand: CellData;
      apply: CellData;
    };
    essay: {
      know: CellData;
      understand: CellData;
      apply: CellData;
    };
  };
}

export interface Topic {
  topicName: string;
  units: KnowledgeUnit[];
}

export interface MatrixTotals {
    totalQuestions: TotalRow;
    totalScores: TotalRow;
    percentage: TotalRow;
}

export interface TotalRow {
    mc: {
        know: number | string;
        understand: number | string;
        apply: number | string;
    };
    tf: {
        know: number | string;
        understand: number | string;
        apply: number | string;
    };
    sa: {
        know: number | string;
        understand: number | string;
        apply: number | string;
    };
    essay: {
        know: number | string;
        understand: number | string;
        apply: number | string;
    };
    total: {
        know: number | string;
        understand: number | string;
        apply: number | string;
    };
    scorePercentage: string;
}

export interface ScoreConfig {
  mc: number;
  tf: number;
  sa: number;
  essay: number;
}
