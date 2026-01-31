import { Component, OnInit } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';

import { AccessControlService } from '../../../service/access-controll-service';
import { GradeService } from '../../../service/grade-service';
import { TermService } from '../../../service/term-service';
import { UnitService } from '../../../service/unit-service';
import { LessonService } from '../../../service/lesson-service';
import { StudentService } from '../../../service/Student/student-service';
import { SubjectService } from '../../../service/subject';

import { AccessControlDTO } from '../../../InterFace/access-control-dto';
import { LessonDTO } from '../../../InterFace/lesson-dto';
import { GradeDTO } from '../../../InterFace/grade-dto';
import { TermDTO } from '../../../InterFace/term-dto';
import { UnitDTO } from '../../../InterFace/unit-dto';
import { StudentDto } from '../../../InterFace/student-dto';
import { SubjectDTO } from '../../../InterFace/subject';

interface ExtendedGradeDTO extends GradeDTO { isOpen?: boolean; }
interface ExtendedTermDTO extends TermDTO { isOpen?: boolean; }
interface ExtendedUnitDTO extends UnitDTO { isOpen?: boolean; }

@Component({
  selector: 'app-access-control',
  standalone: true,
  imports: [CommonModule, FormsModule, NgbDropdownModule],
  templateUrl: './access-control.html',
  styleUrls: ['./access-control.css']
})
export class AccessControl implements OnInit {
  SelectedStudent: StudentDto | null = null;

  permissions: any = null;

  grades: ExtendedGradeDTO[] = [];
  terms: ExtendedTermDTO[] = [];
  units: ExtendedUnitDTO[] = [];
  lessons: LessonDTO[] = [];

  subjects: SubjectDTO[] = [];
  selectedSubjectId: number = 0;

  selectedGradeId: number = 0;
  selectedTermId: number = 0;
  selectedUnitId: number = 0;
  selectedLessontId: number = 0;

  loading = false;

  constructor(
    private route: ActivatedRoute,
    private gradeService: GradeService,
    private termService: TermService,
    private unitService: UnitService,
    private lessonService: LessonService,
    private accessService: AccessControlService,
    private toastr: ToastrService,
    private studentService: StudentService,
    private subjectService: SubjectService,
    private location: Location,
  ) {}

  ngOnInit(): void {
    this.loadSubjects();

    this.SelectedStudent = this.getFromSession<StudentDto>('selectedStudent');
    this.permissions = this.getFromSession<any>('permissions');

    // ✅ هنا احنا مش هنحمّل Grades/Terns/Units/Lessons من session
    // لأنك عايزاهم يظهرو بس بعد اختيار subject

    if (!this.SelectedStudent) {
      this.SelectedStudent = this.studentService.getStudent();
      if (this.SelectedStudent) {
        this.saveToSession('selectedStudent', this.SelectedStudent); // ✅ تصحيح key
      }
    }

    if (this.SelectedStudent && !this.permissions) {
      this.loadStudentPermissions(); // ✅ رجعنا تحميل الاذونات
    }
  }

  // ---------------- SessionStorage helpers ----------------
  saveToSession(key: string, data: any): void {
    sessionStorage.setItem(key, JSON.stringify(data));
  }

  getFromSession<T>(key: string): T | null {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  }

  removeFromSession(key: string): void {
    sessionStorage.removeItem(key);
  }

  // ---------------- Load subjects ----------------
  loadSubjects(): void {
    this.subjects = [];
    this.subjectService.getAllSubjects().subscribe({
      next: data => this.subjects = data,
      error: err => console.error('Error loading subjects:', err)
    });
  }

  // ---------------- SUBJECT ----------------
  onSubjectChange(subjectId: number): void {
    this.selectedSubjectId = subjectId;

    // reset all selections + data
    this.selectedGradeId = 0;
    this.selectedTermId = 0;
    this.selectedUnitId = 0;
    this.selectedLessontId = 0;

    this.grades = [];
    this.terms = [];
    this.units = [];
    this.lessons = [];

    // update session
    this.saveToSession('grades', []);
    this.saveToSession('terms', []);
    this.saveToSession('units', []);
    this.saveToSession('lessons', []);

    // ✅ لو اختارت All Subjects → خلاص منعرضش حاجة
    if (!subjectId || subjectId === 0) return;

    // ✅ هنا بس نجيب السنين
    this.gradeService.getGradeBySubjectId(subjectId).subscribe({
      next: res => {
        this.grades = res.map(g => ({ ...g, isOpen: false }));
        this.saveToSession('grades', this.grades);
      },
      error: err => console.error(err)
    });
  }

  // ---------------- GRADE ----------------
  onGradeChange(gradeId: number): void {
    this.selectedGradeId = gradeId;

    this.selectedTermId = 0;
    this.selectedUnitId = 0;
    this.selectedLessontId = 0;

    this.terms = [];
    this.units = [];
    this.lessons = [];

    this.saveToSession('terms', []);
    this.saveToSession('units', []);
    this.saveToSession('lessons', []);

    if (!gradeId) return;

    this.termService.getTermsByGrade(gradeId).subscribe({
      next: res => {
        this.terms = res.map(t => ({ ...t, isOpen: false }));
        this.saveToSession('terms', this.terms);
      },
      error: err => console.error(err)
    });
  }

  // ---------------- TERM ----------------
  onTermChange(termId: number): void {
    this.selectedTermId = termId;

    this.selectedUnitId = 0;
    this.selectedLessontId = 0;

    this.units = [];
    this.lessons = [];

    this.saveToSession('units', []);
    this.saveToSession('lessons', []);

    if (!termId) return;

    this.unitService.getUnitsByTerm(termId).subscribe({
      next: res => {
        this.units = res.map(u => ({ ...u, isOpen: false }));
        this.saveToSession('units', this.units);
      },
      error: err => console.error(err)
    });
  }

  // ---------------- UNIT ----------------
  onUnitChange(unitId: number): void {
    this.selectedUnitId = unitId;
    this.selectedLessontId = 0;

    this.lessons = [];
    this.saveToSession('lessons', []);

    if (!unitId) return;

    this.lessonService.getLessonsByUnit(unitId).subscribe({
      next: res => {
        this.lessons = res;
        this.saveToSession('lessons', this.lessons);
      },
      error: err => console.error(err)
    });
  }

  // ---------------- LESSON ----------------
  onLessonChange(lessonId: number): void {
    this.selectedLessontId = lessonId;
  }

  goBack() {
    this.location.back();
  }

  // ---------------- Permissions ----------------
  loadStudentPermissions(): void {
    if (!this.SelectedStudent?.id) return;

    this.loading = true;
    this.accessService.getStudentPermissions(this.SelectedStudent.id, true).subscribe({
      next: (res: any) => {
        this.permissions = res;
        this.saveToSession('permissions', res);
        this.loading = false;
      },
      error: err => {
        console.error('Error loading permissions:', err);
        this.toastr.error(err.error?.detail || 'Error loading permissions');
        this.loading = false;
      }
    });
  }

  // ---------------- Filters ----------------
  getTermsForGrade(gradeId: number): ExtendedTermDTO[] {
    return this.terms.filter(t => (t.gradeId ?? (t as any).gradeID) === gradeId);
  }

  getUnitsForTerm(termId: number): ExtendedUnitDTO[] {
    return this.units.filter(u => (u.termId ?? (u as any).termID) === termId);
  }

  getLessonsForUnit(unitId: number): LessonDTO[] {
    return this.lessons.filter(l => (l.unitId ?? (l as any).unitID) === unitId);
  }

  // ---------------- Safe Id Getters ----------------
  getTermId(term: any): number {
    return term.termId ?? term.id ?? term.termID ?? 0;
  }

  getUnitId(unit: any): number {
    return unit.unitId ?? unit.id ?? unit.unitID ?? 0;
  }

  getLessonId(lesson: any): number {
    return lesson.lessonId ?? lesson.id ?? lesson.lessonID ?? 0;
  }

  // ---------------- Grant / Revoke ----------------
  grantSingle(type: 'Grade' | 'Term' | 'Unit' | 'Lesson', sectionId: number) {
    if (!this.SelectedStudent?.id) {
      this.toastr.info('Please select a student first!');
      return;
    }

    const dto: AccessControlDTO = {
      grantedType: this.getGrantedTypeValue(type),
      studentId: this.SelectedStudent.id,
      grantedSectionId: sectionId
    };

    this.loading = true;
    this.accessService.grantAccess(dto).subscribe({
      next: () => {
        this.loading = false;
        this.toastr.success(`Access granted for ${type}`);
        this.loadStudentPermissions();
      },
      error: err => {
        this.loading = false;
        console.error(err);
        this.toastr.error(err.error?.detail || 'Failed to grant access', 'Error');
      }
    });
  }

  revokeSingle(type: 'Grade' | 'Term' | 'Unit' | 'Lesson', sectionId: number) {
    if (!this.SelectedStudent?.id) {
      this.toastr.info('Please select a student first!');
      return;
    }

    const dto: AccessControlDTO = {
      grantedType: this.getGrantedTypeValue(type),
      studentId: this.SelectedStudent.id,
      grantedSectionId: sectionId
    };

    this.loading = true;
    this.removeFromSession('permissions');

    this.accessService.revokeAccess(dto).subscribe({
      next: () => {
        this.loading = false;
        this.toastr.info(`Access revoked for ${type}`);
        this.loadStudentPermissions();
      },
      error: err => {
        this.loading = false;
        console.error('Revoke Error:', err);
        const msg =
          err?.error?.detail ||
          err?.error?.title ||
          err?.message ||
          'Failed to revoke access';

        this.toastr.error(msg, 'Error');
      }
    });
  }

  getGrantedTypeValue(type: 'Grade' | 'Term' | 'Unit' | 'Lesson'): number {
    switch(type) {
      case 'Grade': return 0;
      case 'Term': return 1;
      case 'Unit': return 2;
      case 'Lesson': return 3;
      default: return 6;
    }
  }

  // Display granted items
  getGrantedGrades(): ExtendedGradeDTO[] {
    return this.permissions?.grantedGrade?.length
      ? this.grades.filter(g => this.permissions.grantedGrade.includes(g.id))
      : [];
  }

  getGrantedTerms(): ExtendedTermDTO[] {
    return this.permissions?.grantedTerms?.length
      ? this.terms.filter(t => this.permissions.grantedTerms.includes(this.getTermId(t)))
      : [];
  }

  getGrantedUnits(): ExtendedUnitDTO[] {
    return this.permissions?.grantedUnits?.length
      ? this.units.filter(u => this.permissions.grantedUnits.includes(this.getUnitId(u)))
      : [];
  }

  getGrantedLessons(): LessonDTO[] {
    return this.permissions?.grantedLessons?.length
      ? this.lessons.filter(l => this.permissions.grantedLessons.includes(this.getLessonId(l)))
      : [];
  }
}
