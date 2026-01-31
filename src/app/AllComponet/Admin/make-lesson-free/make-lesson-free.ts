import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GradeService } from '../../../service/grade-service';
import { TermService } from '../../../service/term-service';
import { UnitService } from '../../../service/unit-service';
import { LessonService } from '../../../service/lesson-service';
import { SubjectService } from '../../../service/subject';
import { ToastrService } from 'ngx-toastr';
import { GradeDTO } from '../../../InterFace/grade-dto';
import { TermDTO } from '../../../InterFace/term-dto';
import { UnitDTO } from '../../../InterFace/unit-dto';
import { SubjectDTO } from '../../../InterFace/subject';

@Component({
  selector: 'app-make-lesson-free',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './make-lesson-free.html',
  styleUrls: ['./make-lesson-free.css']
})
export class MakeLessonFree {
  subjects: SubjectDTO[] = [];
  grades: GradeDTO[] = [];
  terms: TermDTO[] = [];
  units: UnitDTO[] = [];
  lessons: any[] = []; // any عشان IsFree/isFree

  selectedSubjectId = 0;
  selectedGradeId = 0;
  selectedTermId = 0;
  selectedUnitId = 0;

  selectedLessonId: number | null = null;

  // ✅ الدرس الحقيقي اللي الزرار بيعتمد عليه
  selectedLesson: any | null = null;

  isLoading = false;

  constructor(
    private gradeService: GradeService,
    private termService: TermService,
    private unitService: UnitService,
    private lessonService: LessonService,
    private subjectService: SubjectService,
    private toast: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadSubjects();
  }

  loadSubjects(): void {
    this.subjectService.getAllSubjects().subscribe({
      next: data => (this.subjects = data)
    });
  }

  onSubjectChange(): void {
    this.selectedGradeId = 0;
    this.selectedTermId = 0;
    this.selectedUnitId = 0;
    this.selectedLessonId = null;
    this.selectedLesson = null;

    this.grades = [];
    this.terms = [];
    this.units = [];
    this.lessons = [];

    this.gradeService.getGradeBySubjectId(this.selectedSubjectId).subscribe({
      next: res => (this.grades = res)
    });
  }

  onGradeChange(): void {
    this.selectedTermId = 0;
    this.selectedUnitId = 0;
    this.selectedLessonId = null;
    this.selectedLesson = null;

    this.terms = [];
    this.units = [];
    this.lessons = [];

    this.termService.getTermsByGrade(this.selectedGradeId).subscribe({
      next: res => (this.terms = res)
    });
  }

  onTermChange(): void {
    this.selectedUnitId = 0;
    this.selectedLessonId = null;
    this.selectedLesson = null;

    this.units = [];
    this.lessons = [];

    this.unitService.getUnitsByTerm(this.selectedTermId).subscribe({
      next: res => (this.units = res)
    });
  }

  onUnitChange(): void {
    this.selectedLessonId = null;
    this.selectedLesson = null;
    this.lessons = [];

    if (this.selectedUnitId > 0) {
      this.lessonService.getLessonsByUnit(this.selectedUnitId).subscribe({
        next: (res: any[]) => {
          // ✅ نخزن الدروس (حتى لو isFree مش راجع صح)
          this.lessons = (res || []).map(x => ({
            ...x,
            isFree: x.isFree ?? x.IsFree ?? false
          }));
        },
        error: () => {
          this.lessons = [];
          this.toast.error('فشل تحميل الدروس');
        }
      });
    }
  }

  // ✅ عند اختيار درس: هات حالته الحقيقية من GetLessonById
  onLessonChange(): void {
    if (!this.selectedLessonId) {
      this.selectedLesson = null;
      return;
    }

    this.lessonService.getLessonById(this.selectedLessonId).subscribe({
      next: (res: any) => {
        this.selectedLesson = {
          ...res,
          isFree: res.isFree ?? res.IsFree ?? false
        };

        // ✅ حدّثه داخل القائمة عشان يظهر (Free) صح
        const listLesson = this.lessons.find(l => l.id === this.selectedLesson.id);
        if (listLesson) listLesson.isFree = this.selectedLesson.isFree;
      },
      error: () => {
        this.selectedLesson = null;
        this.toast.error('فشل تحميل بيانات الدرس');
      }
    });
  }

  // ✅ زرار واحد يقلب الحالة + بعد النجاح نعمل GET تاني للتأكيد
  toggleLessonFreeByButton(): void {
    if (!this.selectedLesson) return;

    const lessonId = this.selectedLesson.id;
    const newStatus = !this.selectedLesson.isFree;

    this.isLoading = true;

    this.lessonService.updateIsFree(lessonId, newStatus).subscribe({
      next: () => {
        // ✅ بعد التحديث: هات البيانات من السيرفر عشان تضمني الصح
        this.lessonService.getLessonById(lessonId).subscribe({
          next: (res: any) => {
            this.selectedLesson = {
              ...res,
              isFree: res.isFree ?? res.IsFree ?? false
            };

            const listLesson = this.lessons.find(l => l.id === lessonId);
            if (listLesson) listLesson.isFree = this.selectedLesson.isFree;

            this.toast.success(this.selectedLesson.isFree ? 'تم جعل الدرس مجاني' : 'تم إلغاء المجانية');
            this.isLoading = false;
          },
          error: () => {
            // لو GET فشل بعد التحديث، على الأقل اعكس محليًا
            this.selectedLesson.isFree = newStatus;
            const listLesson = this.lessons.find(l => l.id === lessonId);
            if (listLesson) listLesson.isFree = newStatus;

            this.toast.success(newStatus ? 'تم جعل الدرس مجاني' : 'تم إلغاء المجانية');
            this.isLoading = false;
          }
        });
      },
      error: (err) => {
        const msg =
          err?.error?.detail ||
          err?.error?.title ||
          err?.message ||
          'فشل تحديث حالة الدرس';

        this.toast.error(msg);
        this.isLoading = false;
      }
    });
  }
}
