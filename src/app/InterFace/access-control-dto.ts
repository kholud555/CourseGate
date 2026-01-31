import { LessonDTO } from "./lesson-dto";

export interface AccessControlDTO {
     grantedType: number; // نفس enum الموجود في C#
  studentId: number;
  grantedSectionId: number;
}

export interface StudentPermissionsDTO {
  studentId: number;
  grantedGrade: number[];
  grantedTerms: number[];
  grantedUnits: number[];
  grantedLessons: number[];
  freeLessons: number[];
  gradeNames?: string[];
  termNames?: string[];
  unitNames?: string[];
  lessonNames?: string[];
}

export interface AccessControlDTO {
  grantedType: number;      // نفس enum الموجود في C#
  studentId: number;
  grantedSectionId: number;
}

export interface StudentPermissionsDTO {
  studentId: number;
  grantedGrade: number[];
  grantedTerms: number[];
  grantedUnits: number[];
  grantedLessons: number[];
  freeLessons: number[];
  gradeNames?: string[];
  termNames?: string[];
  unitNames?: string[];
  lessonNames?: string[];
}

// ✅ camelCase Interfaces
export interface UnitStructureDTO {
  unitName: string;
  lessons: LessonDTO[];
}

export interface TermStructureDTO {
  termName: string;
  units: UnitStructureDTO[];
}

export interface AcademicStructureDTO {
  gradeName: string;
  firstTerm: TermStructureDTO[];
  secondTerm: TermStructureDTO[];
}
