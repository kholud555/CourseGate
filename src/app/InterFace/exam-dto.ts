// exam-dto.ts  ✅ FIXED (match backend DTOs PascalCase)

export interface CreateExamDTO {
  title: string;
  description?: string;
  level: number;
  referenceId: number;
  timeLimit: number;
  isPublished: boolean;
}

export interface ExamDTO extends CreateExamDTO {
  id: number;
  createdAt: string;
}

export interface ExamDetailsDTO extends ExamDTO {
  studentsAttempted: number;
  questionsCount: number;
}

export enum ExamLevelEnum {
  Grade,
  Term,
  Unit,
  Lesson,
}

// =================== Questions & Choices ===================

export enum ExamTypeEnum {
  ChoiceType = 0,
  TrueFalseType = 1,
}

/** ✅ backend CreateQuestionDTO returns/uses: Id, QuestionHeader, Mark, Type, ExamId */
export interface HeaderQuestionDTO {
  Id?: number;
  QuestionHeader: string;
  Mark: number;
  Type: ExamTypeEnum;
  ExamId: number;
}

/**
 * ✅ payload you send to backend when creating a choice
 * backend expects: ChoiceText, IsCorrect, QuestionId
 */
export interface CreateQuestionChoicesDTO {
  ChoiceText: string;
  IsCorrect: boolean;
  QuestionId: number;
}

/** (optional) if backend returns choice with Id too */
export interface QuestionChoicesDTO extends CreateQuestionChoicesDTO {
  Id: number;
}
export interface QuestionDTO extends HeaderQuestionDTO {
  id?: number;
}


export interface ChoicesOfQuestionDTO {
  id: number;
  choiceText: string;
  isCorrect: boolean | null;
  questionId: number;
}

export interface QuestionsOfExamDTO {
  id: number;
  questionHeader: string;
  mark: number;
  type: ExamTypeEnum;
  choicesOfQuestion: ChoicesOfQuestionDTO[];
}

// =================== Exam Results / Student Exam ===================

export interface StudentExamDTO {
  id: number;
  score: number;
  submittedAt: string;
  examId: number;
  examTitle: string;
  studentId: number;
  studentName: string;
}

export interface ExamResultsDTO {
  examId: number;
  examTitle: string;
  totalStudents: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  studentResults: StudentExamDTO[];
}

export interface StudentMyExamResultDTO {
  examId: number;
  examTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
}

export interface AdminStudentExamResultDTO extends StudentMyExamResultDTO {
  id: number;
  examDescription: string;
  timeLimit: number;
}

// =================== Submit Exam ===================

export interface SubmitExamDTO {
  examId: number;
  questionId: number;
  answerId: number;
  score?: number;
}

// لو محتاجه للـ presign في حتة تانية
export interface PresignRequestDTO {
  grade: string;
  term: string;
  unit: string;
  lessonId: number;
  fileName: string;
}
export interface QuestionsOfExamDTO {
  id: number;
  questionHeader: string;
  mark: number;
  type: ExamTypeEnum;
  choicesOfQuestion: ChoicesOfQuestionDTO[];
}

// =================== Exam Results / Student Exam ===================

export interface StudentExamDTO {
  id: number;
  score: number;
  submittedAt: string;
  examId: number;
  examTitle: string;
  studentId: number;
  studentName: string;
}

export interface ExamResultsDTO {
  examId: number;
  examTitle: string;
  totalStudents: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  studentResults: StudentExamDTO[];
}



// =================== Submit Exam ===================

export interface SubmitExamDTO {
  examId: number;
  questionId: number;
  answerId: number;
  score?: number;
}

