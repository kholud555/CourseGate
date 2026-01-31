// create-exam.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import {
  CreateExamDTO,
  ExamLevelEnum,
  HeaderQuestionDTO,
  CreateQuestionChoicesDTO,
  ExamTypeEnum,
  ExamDTO
} from '../../../../InterFace/exam-dto';
import { ExamService } from '../../../../services/exam/exam-service';
import { ToastrService } from 'ngx-toastr';
import { GradeDTO } from '../../../../InterFace/grade-dto';
import { TermDTO } from '../../../../InterFace/term-dto';
import { UnitDTO } from '../../../../InterFace/unit-dto';
import { LessonDTO } from '../../../../InterFace/lesson-dto';
import { TermService } from '../../../../service/term-service';
import { GradeService } from '../../../../service/grade-service';
import { LessonService } from '../../../../service/lesson-service';
import { UnitService } from '../../../../service/unit-service';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { QuestionService } from '../../../../service/question-service/question-service';
import { Observable, forkJoin } from 'rxjs';
import { StudentExamService } from '../../../../service/student-exam';
import { SubjectDTO } from '../../../../InterFace/subject';
import { SubjectService } from '../../../../service/subject';

@Component({
  selector: 'app-create-exam',
  imports: [ReactiveFormsModule, CommonModule, FormsModule],
  templateUrl: './create-exam.html',
  styleUrls: ['./create-exam.css']
})
export class CreateExam implements OnInit {
  examForm!: FormGroup;

  // ✅ Question form PascalCase to match backend DTO
  questionForm!: FormGroup;

  // kept for single addChoice usage
  choiceForm!: FormGroup;

  levels = ExamLevelEnum;

  grades: GradeDTO[] = [];
  terms: TermDTO[] = [];
  units: UnitDTO[] = [];
  lessons: LessonDTO[] = [];
  exams: ExamDTO[] = [];

  addedQuestion: any = null; // use any for safe access (Id/id, Type/type)
  questions: HeaderQuestionDTO[] = [];

  subjects: SubjectDTO[] = [];
  selectedSubjectId: number = 0;

  selectedGradeId: number = 0;
  selectedTermId: number | null = null;
  selectedUnitId: number | null = null;
  selectedLessonId: number | null = null;

  createdExamId: number | null = null;
  showCreate: boolean = false;
  showExams: boolean = false;

  selectedTFAnswer: boolean | null = null;

  // MCQ choices array
  mcqChoices: { choiceText: string; isCorrect: boolean }[] = [
    { choiceText: '', isCorrect: false },
    { choiceText: '', isCorrect: false },
    { choiceText: '', isCorrect: false },
    { choiceText: '', isCorrect: false }
  ];

  constructor(
    private studentService: StudentExamService,
    private router: Router,
    private fb: FormBuilder,
    private examService: ExamService,
    private toastr: ToastrService,
    private gradeService: GradeService,
    private termService: TermService,
    private unitService: UnitService,
    private lessonService: LessonService,
    private questionService: QuestionService,
    private subjectService: SubjectService
  ) {}

  ngOnInit(): void {
    this.loadSubjects();
    this.getExamsByLesson();

    this.examForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      description: ['', Validators.maxLength(1000)],
      level: [3],
      referenceId: [{ value: this.selectedLessonId, disabled: true }],
      timeLimit: [30],
      isPublished: [false],
    });

    // ✅ PascalCase controls
    this.questionForm = this.fb.group({
      QuestionHeader: ['', Validators.required],
      Mark: [1, [Validators.required, Validators.min(1)]],
      Type: [ExamTypeEnum.ChoiceType, Validators.required],
      ExamId: [null, Validators.required],
    });

    this.choiceForm = this.fb.group({
      choiceText: ['', Validators.required],
      isCorrect: [false],
      questionId: [null, Validators.required],
    });
  }

  // -------------------- helpers --------------------
  private getQuestionId(obj: any): number {
    return Number(obj?.Id ?? obj?.id ?? 0);
  }

  private getQuestionType(obj: any): number {
    return Number(obj?.Type ?? obj?.type ?? 0);
  }

  setTFAnswer(value: boolean) {
    this.selectedTFAnswer = value;
  }

  setCorrect(index: number) {
    this.mcqChoices.forEach((c, i) => (c.isCorrect = i === index));
  }

  // -------------------- load dropdowns --------------------
  loadSubjects(): void {
    this.subjectService.getAllSubjects().subscribe({
      next: (data) => (this.subjects = data),
      error: () => this.toastr.error('Failed to load subjects')
    });
  }

  onSubjectChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedSubjectId = Number(select.value);

    this.grades = [];
    this.terms = [];
    this.units = [];
    this.lessons = [];

    this.selectedGradeId = 0;
    this.selectedTermId = null;
    this.selectedUnitId = null;
    this.selectedLessonId = null;

    if (this.selectedSubjectId) {
      this.gradeService.getGradeBySubjectId(this.selectedSubjectId).subscribe({
        next: (res) => {
          this.grades = res;
          if (this.grades.length === 0) this.toastr.info('No grades found for this subject');
        },
        error: () => this.toastr.info('Failed to load grades')
      });
    }
  }

  onGradeChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedGradeId = Number(select.value);

    this.terms = [];
    this.units = [];
    this.lessons = [];

    this.selectedTermId = null;
    this.selectedUnitId = null;
    this.selectedLessonId = null;

    if (this.selectedGradeId) {
      this.termService.getTermsByGrade(this.selectedGradeId).subscribe({
        next: (res) => (this.terms = res),
        error: () => this.toastr.error('Failed to load terms')
      });
    }
  }

  onTermChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedTermId = Number(select.value);

    this.units = [];
    this.lessons = [];
    this.selectedUnitId = null;
    this.selectedLessonId = null;

    this.unitService.getUnitsByTerm(this.selectedTermId!).subscribe({
      next: (res) => (this.units = res),
      error: () => this.toastr.error('Failed to load units')
    });
  }

  onUnitChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedUnitId = Number(select.value);

    this.lessons = [];
    this.selectedLessonId = null;

    this.lessonService.getLessonsByUnit(this.selectedUnitId!).subscribe({
      next: (res) => (this.lessons = res),
      error: () => this.toastr.error('Failed to load lessons')
    });
  }

  onLessonChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedLessonId = Number(select.value);

    this.examForm.patchValue({ referenceId: this.selectedLessonId });

    // refresh exams list (optional)
    this.getExamsByLesson();
  }

  // -------------------- exams --------------------
  createExam() {
    if (this.examForm.invalid) {
      this.toastr.info('Please fill all required fields correctly');
      return;
    }

    const dto: CreateExamDTO = {
      ...this.examForm.getRawValue()
    };

    this.examService.createExam(dto).subscribe({
      next: (res) => {
        this.toastr.success('Exam created successfully!');
        this.createdExamId = res.id;

        // ✅ IMPORTANT: patch PascalCase ExamId
        this.questionForm.patchValue({ ExamId: this.createdExamId });

        this.examForm.reset({ level: 0, timeLimit: 30, isPublished: false });
      },
      error: (err) => this.toastr.error(err.error?.detail || 'Failed to create exam')
    });
  }

  deleteExam(id: number) {
    this.examService.deleteExam(id).subscribe({
      next: () => {
        this.toastr.success('Exam deleted successfully');
        this.exams = this.exams.filter(e => e.id !== id);
      },
      error: () => this.toastr.error('Failed to delete exam')
    });
  }

  getExamsByLesson() {
    if (!this.selectedLessonId) {
      this.exams = [];
      return;
    }

    this.examService.getExamsByLesson(this.selectedLessonId).subscribe({
      next: (res) => {
        this.exams = res;
        this.showExams = true;
        this.showCreate = false;
      },
      error: () => {
        this.exams = [];
        // optional msg
      }
    });
  }

  toggleCreate() {
    this.showCreate = true;
    this.showExams = false;
  }

  toggleExams() {
    this.showCreate = false;
    this.showExams = true;
    this.getExamsByLesson();
  }

  viewExamDetails(examId: number) {
    sessionStorage.setItem('examId', examId.toString());
    this.router.navigate(['/AdmenBody/examDetails']);
  }

  // -------------------- questions --------------------
  addQuestionHeader() {
    if (this.questionForm.invalid || !this.createdExamId) {
      this.toastr.error('Please create an exam first!');
      return;
    }

    // ✅ send PascalCase dto
    const questionData = {
      ...this.questionForm.value,
      Mark: Number(this.questionForm.value.Mark),
      Type: Number(this.questionForm.value.Type),
      ExamId: Number(this.questionForm.value.ExamId),
    };

    this.questionService.addQuestionHeader(questionData).subscribe({
      next: (res) => {
        this.addedQuestion = res;
        this.toastr.success('Question header added');

        const qId = this.getQuestionId(res);
        const qType = this.getQuestionType(res);

        // TRUE/FALSE -> create 2 choices automatically
        if (qType === ExamTypeEnum.TrueFalseType) {
          if (this.selectedTFAnswer === null) {
            this.toastr.error('Please select the correct answer (True or False)');
            return;
          }

          const trueChoice: CreateQuestionChoicesDTO = {
            ChoiceText: 'True',
            IsCorrect: this.selectedTFAnswer === true,
            QuestionId: qId
          };

          const falseChoice: CreateQuestionChoicesDTO = {
            ChoiceText: 'False',
            IsCorrect: this.selectedTFAnswer === false,
            QuestionId: qId
          };

          forkJoin([
            this.questionService.addQuestionChoice(trueChoice),
            this.questionService.addQuestionChoice(falseChoice)
          ]).subscribe({
            next: () => {
              this.toastr.success('True/False choices saved');
              this.selectedTFAnswer = null;
              this.addedQuestion = null; // hide MCQ block anyway
            },
            error: (err) => {
              console.error(err);
              this.toastr.error('Failed to save True/False choices');
            }
          });
        } else {
          // MCQ -> reset choices inputs
          this.mcqChoices = [
            { choiceText: '', isCorrect: false },
            { choiceText: '', isCorrect: false },
            { choiceText: '', isCorrect: false },
            { choiceText: '', isCorrect: false }
          ];
        }

        // keep choice form compatibility
        this.choiceForm.patchValue({ questionId: qId });

        // ✅ IMPORTANT: reset with PascalCase + keep ExamId
        this.questionForm.reset({
          QuestionHeader: '',
          Mark: 1,
          Type: ExamTypeEnum.ChoiceType,
          ExamId: this.createdExamId
        });
      },
      error: (err) => this.toastr.error(err.error?.detail || 'Failed to add question')
    });
  }

  // optional single addChoice
  addChoice() {
    if (this.choiceForm.invalid || !this.addedQuestion) return;

    this.questionService.addQuestionChoice(this.choiceForm.value).subscribe({
      next: () => {
        this.toastr.success('Choice added');
        this.choiceForm.reset({ questionId: this.getQuestionId(this.addedQuestion) });
      },
      error: (err) => this.toastr.error(err.error?.detail || 'Failed to add choice')
    });
  }

  submitAllChoices() {
    if (!this.addedQuestion) {
      this.toastr.error('Please add a question first!');
      return;
    }

    if (this.mcqChoices.some(c => !c.choiceText || !c.choiceText.trim())) {
      this.toastr.error('All 4 choices must be filled!');
      return;
    }

    if (!this.mcqChoices.some(c => c.isCorrect)) {
      this.toastr.error('Please select a correct answer!');
      return;
    }

    const qId = this.getQuestionId(this.addedQuestion);

    const requests: Observable<any>[] = this.mcqChoices.map(c => {
      const dto: CreateQuestionChoicesDTO = {
        ChoiceText: c.choiceText,
        IsCorrect: c.isCorrect,
        QuestionId: qId
      };
      return this.questionService.addQuestionChoice(dto);
    });

    forkJoin(requests).subscribe({
      next: () => {
        this.toastr.success('All 4 choices saved successfully!');
        this.mcqChoices = [
          { choiceText: '', isCorrect: false },
          { choiceText: '', isCorrect: false },
          { choiceText: '', isCorrect: false },
          { choiceText: '', isCorrect: false }
        ];
        this.addedQuestion = null;
      },
      error: (err) => {
        console.error(err);
        this.toastr.error('Error saving choices');
      }
    });
  }
}
