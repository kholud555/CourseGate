import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { LessonDTO } from '../../InterFace/lesson-dto';
import { LessonService } from '../../service/lesson-service';
import { Router } from '@angular/router';
import { StudentService } from '../../service/Student/student-service';
import { StudentAccessedMediaDTO } from '../../InterFace/media-dto';
import { StudentExamService } from '../../service/student-exam';
import { ExamService } from '../../services/exam/exam-service';
import { CommonModule } from '@angular/common';
import { NavBar } from "../nav-bar/nav-bar";
import { QuestionsOfExamDTO, StudentMyExamResultDTO, SubmitExamDTO } from '../../InterFace/exam-dto';

import { Location } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

// ✅ PDF Viewer
import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';

// ✅ HttpClient للـ blob
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-course-lesson-media',
  standalone: true,
  templateUrl: './course-lesson-media.html',
  styleUrls: ['./course-lesson-media.css'],
  imports: [CommonModule, NavBar, NgxExtendedPdfViewerModule] // ✅ أضفنا الموديول
})

export class CourseLessonMedia implements OnInit, OnDestroy {
  
totalMarks: number = 0;     // مجموع marks

  SelectLesson: LessonDTO | null = null;
  SelectedLessonId: number = 0;
  studentId: number | null = 0;
  mediaList: StudentAccessedMediaDTO[] = [];

  exams: any[] = [];

  ExamStarted: boolean = false;
  selectedExamId: number | null = null;
  selectedExamTitle: string = '';

  examQuestions: QuestionsOfExamDTO[] = [];
  examAnswers: { [questionId: number]: number } = {};

  showResult: boolean = false;
  totalScore: number = 0;
  maxScore: number = 0;
  submitting: boolean = false;

  examStatus: { [key: number]: { completed: boolean, score: number | null, percentage: number | null } } = {};



  // ✅ overlay واحدة فقط (لو حبيت تفضل موجودة للفول سكرين)
  activePdfUrl: string | null = null;

  constructor(
    private lessonService: LessonService,
    private studentService: StudentService,
    private router: Router,
    private examService: ExamService,
    private studentExamService: StudentExamService,
    private location: Location,
    private toast: ToastrService,
    private sanitizer: DomSanitizer,
    private http: HttpClient // ✅ جديد
  ) {}

  ngOnInit(): void {
    const currentLesson = this.lessonService.getLesson();
    if (currentLesson) {
      this.SelectLesson = currentLesson;
      this.SelectedLessonId = currentLesson.id;
      sessionStorage.setItem('selectedLesson', JSON.stringify(this.SelectLesson));
      sessionStorage.setItem('selectedLessonId', this.SelectedLessonId.toString());
    }

    const savedStudentId = sessionStorage.getItem('studentId');
    this.studentId = savedStudentId ? Number(savedStudentId) : this.studentService.getuserId();

    this.getExamsByLesson();
    this.loadMediaForLesson(this.SelectedLessonId);
  }

  ngOnDestroy() {
  this.mediaList?.forEach((m: any) => {
    if (m.localPdfUrl) URL.revokeObjectURL(m.localPdfUrl);
  });
}


  // ✅ sanitize لأي previewUrl
  safeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  // ✅ helper عشان strict template مايديش errors
  getMediaType(media: StudentAccessedMediaDTO): string {
    return (media.mediaType || '').toLowerCase();
  }

  isOtherFile(media: StudentAccessedMediaDTO): boolean {
    const t = this.getMediaType(media);
    return !['video', 'image', 'audio', 'pdf'].includes(t);
  }

  isPdf(media: StudentAccessedMediaDTO): boolean {
    return this.getMediaType(media) === 'pdf';
  }

  isVideo(media: StudentAccessedMediaDTO): boolean {
    return this.getMediaType(media) === 'video';
  }

  isImage(media: StudentAccessedMediaDTO): boolean {
    return this.getMediaType(media) === 'image';
  }

  isAudio(media: StudentAccessedMediaDTO): boolean {
    return this.getMediaType(media) === 'audio';
  }

  loadPdfAsBlob(media: any) {
  if (!media?.previewUrl) return;
  if (media.localPdfUrl) return; // ✅ already loaded

  this.http.get(media.previewUrl, { responseType: 'blob' })
    .subscribe({
      next: (blob) => {
        if (blob.type !== 'application/pdf') return;
        media.localPdfUrl = URL.createObjectURL(blob);
      },
      error: console.error
    });
}
getPdfSrc(media: any) {
  return media?.localPdfUrl || media?.previewUrl;
}



  // ✅ فتح PDF fullscreen (اختياري لو هتستخدم overlay)
  openPdf(url: string, ev?: MouseEvent) {
    ev?.stopPropagation();
    this.activePdfUrl = url;
    document.body.style.overflow = 'hidden';
  }

  closePdf() {
    this.activePdfUrl = null;
    document.body.style.overflow = 'auto';
  }

  @HostListener('document:keydown.escape')
  onEsc() {
    if (this.activePdfUrl) this.closePdf();
  }

  loadMediaForLesson(lessonId: number) {
    this.studentService.getMediaByLessonForStudent(lessonId).subscribe({
      next: (res) => {
        this.mediaList = res || [];

        // ✅ أول ما الميديا تيجي → حمّل كل PDFs كـ blob
        this.mediaList.forEach((m: any) => {
          if (this.isPdf(m)) this.loadPdfAsBlob(m);
        });

        if (this.mediaList.length === 0) {
          this.toast.info("لا توجد ملفات متاحة لهذا الدرس.");
        }
      },
      error: (err) => {
        console.error("Error loading media", err);
        this.mediaList = [];
      }
    });
  }

  getExamsByLesson() {
    this.examService.getExamsByLesson(this.SelectedLessonId).subscribe({
      next: (res) => {
        this.exams = res;
        this.exams.forEach(exam => {
          this.examStatus[exam.id] = { completed: false, score: null, percentage: null };
        });
      },
      error: (err) => console.error("Error loading exams", err)
    });
  }

 checkExamBeforeStart(examId: number, examTitle: string) {
  if (!this.studentId) return;

  // ✅ DB only
  this.studentExamService.getMyResults().subscribe({
    next: (res: StudentMyExamResultDTO[]) => {
      const existing = res.find(r => r.examId === examId);

    if (existing) {
  this.toast.info("You already completed this exam.");

  this.selectedExamId = examId;
  this.selectedExamTitle = examTitle;

  // ✅ هات الأسئلة عشان نحسب مجموع الـ marks الحقيقي
  this.examService.getExamQuestions(examId).subscribe({
    next: (qs: any[]) => {
      this.examQuestions = (qs || []).map(q => ({
        id: q.id ?? q.Id,
        questionHeader: q.questionHeader ?? q.QuestionHeader,
        mark: q.mark ?? q.Mark ?? 0,
        type: q.type ?? q.Type,
        choicesOfQuestion: (q.choicesOfQuestion ?? q.ChoicesOfQuestion ?? []).map((c: any) => ({
          id: c.id ?? c.Id,
          choiceText: c.choiceText ?? c.ChoiceText,
          isCorrect: c.isCorrect ?? c.IsCorrect ?? null,
          questionId: c.questionId ?? c.QuestionId
        }))
      }));

      this.totalMarks = this.examQuestions.reduce((sum, q) => sum + (q.mark ?? 0), 0);
      this.maxScore = this.totalMarks;

      this.totalScore = existing.score;

      this.examStatus[examId] = {
        completed: true,
        score: existing.score,
        percentage: this.maxScore > 0 ? Math.round((existing.score / this.maxScore) * 100) : 0
      };

      this.showResult = true;
      this.ExamStarted = false;
    },
    error: () => {
      // fallback لو فشل جلب الأسئلة
      this.totalScore = existing.score;
      this.maxScore = existing.totalQuestions; // آخر حل
      this.examStatus[examId] = {
        completed: true,
        score: existing.score,
        percentage: existing.percentage ?? 0
      };
      this.showResult = true;
      this.ExamStarted = false;
    }
  });

  return;
}


      // لو مفيش نتيجة في DB -> يبدأ الامتحان
      this.startExam(examId, examTitle);
    },
    error: (err) => {
      console.error("Error fetching student results", err);
      // fallback: لو السيرفر وقع نبدأ الامتحان (أو ممكن تمنعي البدء لو عايزة)
      this.startExam(examId, examTitle);
    }
  });
}
startExam(examId: number, examTitle: string) {
  if (this.examStatus[examId]?.completed) return;

  this.selectedExamId = examId;
  this.selectedExamTitle = examTitle;
  this.examAnswers = {};
  this.totalScore = 0;

  this.examService.getExamQuestions(examId).subscribe({
    next: (res: any[]) => {

      // ✅ normalize response (camelCase مهما كان جايلك PascalCase)
      this.examQuestions = (res || []).map(q => ({
        id: q.id ?? q.Id,
        questionHeader: q.questionHeader ?? q.QuestionHeader,
        mark: q.mark ?? q.Mark ?? 0,
        type: q.type ?? q.Type,
        choicesOfQuestion: (q.choicesOfQuestion ?? q.ChoicesOfQuestion ?? []).map((c: any) => ({
          id: c.id ?? c.Id,
          choiceText: c.choiceText ?? c.ChoiceText,
          isCorrect: c.isCorrect ?? c.IsCorrect ?? null,
          questionId: c.questionId ?? c.QuestionId
        }))
      }));

      // ✅ maxScore دلوقتي مضمون صح
      this.maxScore = this.examQuestions.reduce((sum, q) => sum + (q.mark ?? 0), 0);

      this.ExamStarted = true;
      this.showResult = false;
    },
    error: (err) => console.error("Failed to load exam questions", err)
  });
}


  selectAnswer(questionId: number, choiceId: number) {
    this.examAnswers[questionId] = choiceId;
  }

  async submitExam() {
  if (!this.selectedExamId || !this.studentId) return;

  // لو الامتحان مكتمل حسب DB/Status
  if (this.examStatus[this.selectedExamId]?.completed) {
    this.toast.info("You already submitted this exam.");
    return;
  }

  this.submitting = true;

  // حساب محلي (اختياري) — مش هيبقى المصدر النهائي
  this.totalScore = this.examQuestions.reduce((sum, q) => {
    const chosenId = this.examAnswers[q.id];
    const chosen = (q.choicesOfQuestion ?? []).find(c => c.id === chosenId);

    return sum + (chosen && chosen.isCorrect ? q.mark : 0);
  }, 0);

  try {
    const promises = Object.keys(this.examAnswers).map(qId => {
      const dto: SubmitExamDTO = {
        examId: this.selectedExamId!,
        questionId: Number(qId),
        answerId: this.examAnswers[Number(qId)]
      };
      return this.studentExamService.submitAnswer(dto).toPromise();
    });

    await Promise.all(promises);
  } catch (err) {
    console.error(err);
    this.toast.error("Error submitting exam");
    this.submitting = false;
    return;
  }

  const examId = this.selectedExamId!;

  // ✅ بعد submit: هات النتيجة من DB واعرضها
  this.studentExamService.getMyResults().subscribe({
    next: (res: StudentMyExamResultDTO[]) => {
      const existing = res.find(r => r.examId === examId);

      if (existing) {
        this.examStatus[examId] = {
          completed: true,
          score: existing.score,
          percentage: existing.percentage ?? (
            existing.totalQuestions > 0
              ? Math.round((existing.score / existing.totalQuestions) * 100)
              : 0
          )
        };

        this.totalScore = existing.score;
      // ✅ المقام الحقيقي = مجموع marks اللي حسبناه من الأسئلة
this.maxScore = this.totalMarks || this.examQuestions.reduce((sum, q) => sum + (q.mark ?? 0), 0);

     
      } else {
        // fallback (نادر)
        this.examStatus[examId] = {
          completed: true,
          score: this.totalScore,
          percentage: this.getPercentage()
        };
      }

      this.showResult = true;
      this.ExamStarted = false;
      this.submitting = false;
    },
    error: (err) => {
      console.error(err);

      // fallback: لو getMyResults فشل
      this.examStatus[examId] = {
        completed: true,
        score: this.totalScore,
        percentage: this.getPercentage()
      };

      this.showResult = true;
      this.ExamStarted = false;
      this.submitting = false;
    }
  });
}
trackByMedia(index: number, media: any) {
  return media.id ?? media.previewUrl ?? media.fileName ?? index;
}


  getPercentage(): number {
    if (this.maxScore === 0) return 0;
    return Math.round((this.totalScore / this.maxScore) * 100);
  }

  goBack() {
    this.location.back();
  }

  disableRightClick(event: MouseEvent) {
    event.preventDefault();
  }
 openedPdfs = new Set<string>(); // نخزن key لكل pdf (previewUrl أو fileName)



isPdfOpened(media: StudentAccessedMediaDTO) {
  return this.openedPdfs.has(media.previewUrl);
}
maxOpen = 1;

togglePdf(media: StudentAccessedMediaDTO) {
  const key = media.previewUrl;

  if (this.openedPdfs.has(key)) {
    this.openedPdfs.delete(key);
    return;
  }

  if (this.openedPdfs.size >= this.maxOpen) {
    this.toast.info(`You can only open ${this.maxOpen} PDF at a time.`);
    return;
  }

  this.openedPdfs.add(key);
  this.loadPdfAsBlob(media);
}



}
