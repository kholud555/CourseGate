// exam-details.ts (FULL) ✅
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule, Validators } from '@angular/forms';

import {
  ExamDetailsDTO,
  QuestionsOfExamDTO,
  ChoicesOfQuestionDTO,
  ExamResultsDTO,
  ExamTypeEnum
} from '../../../../InterFace/exam-dto';

import { ExamService } from '../../../../services/exam/exam-service';
import { QuestionService } from '../../../../service/question-service/question-service';
import { Router } from '@angular/router';
import { Location } from '@angular/common';

@Component({
  selector: 'app-exam-details',
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './exam-details.html',
  styleUrl: './exam-details.css'
})
export class ExamDetails implements OnInit {

  examId: number | null = null;
  examDetails: ExamDetailsDTO | null = null;

  // هنستقبلها كـ any عشان نقدر نقرا camelCase + PascalCase بدون مشاكل
  questions: any[] = [];

  loading: boolean = true;
  examResults: ExamResultsDTO | null = null;

  showAddForm = false;
  addedQuestion: any = null;
  selectedTFAnswer: boolean | null = null;

  mcqChoices = [
    { choiceText: '', isCorrect: false },
    { choiceText: '', isCorrect: false },
    { choiceText: '', isCorrect: false },
    { choiceText: '', isCorrect: false }
  ];

  questionForm!: FormGroup;

  constructor(
    private examService: ExamService,
    private router: Router,
    private location: Location,
    private questionService: QuestionService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.examId = Number(sessionStorage.getItem("examId"));

    if (!this.examId) {
      console.error("❌ No examId found in sessionStorage");
      this.loading = false;
      return;
    }

    // ✅ الفورم PascalCase لأن CreateQuestionDTO في الباك PascalCase
    this.questionForm = this.fb.group({
      QuestionHeader: ['', Validators.required],
      Mark: [1, [Validators.required, Validators.min(1)]],
      Type: [ExamTypeEnum.ChoiceType, Validators.required],
      ExamId: [this.examId, Validators.required]
    });

    this.loadExamDetails();
  }

  loadExamDetails() {
    this.examService.getExamById(this.examId!).subscribe({
      next: (exam: any) => {
        this.examDetails = exam;
        this.loading = false;
      },
      error: () => (this.loading = false)
    });

    this.examService.getExamQuestions(this.examId!).subscribe({
      next: (questions: any[]) => {
        this.questions = questions || [];
      },
      error: () => {
        this.questions = [];
      }
    });
  }

  // =========================
  // ✅ Helpers (camelCase + PascalCase)
  // =========================
  getQuestionId(q: any): number {
    return Number(q?.Id ?? q?.id ?? 0);
  }

  getQuestionHeader(q: any): string {
    return q?.QuestionHeader ?? q?.questionHeader ?? '';
  }

  getQuestionMark(q: any): number {
    return Number(q?.Mark ?? q?.mark ?? 0);
  }

  getChoices(q: any): any[] {
    return q?.ChoicesOfQuestion ?? q?.choicesOfQuestion ?? [];
  }

  getChoiceText(c: any): string {
    return c?.ChoiceText ?? c?.choiceText ?? '';
  }

  getIsCorrect(c: any): boolean {
    return (c?.IsCorrect ?? c?.isCorrect) === true;
  }

  getCorrectAnswer(choices: any[]) {
    const correct = choices?.find(c => this.getIsCorrect(c));
    return correct ? this.getChoiceText(correct) : "No correct answer";
  }

  // =========================
  // Add Question
  // =========================
  setTFAnswer(val: boolean) {
    this.selectedTFAnswer = val;
  }

  addQuestionHeader() {
    if (this.questionForm.invalid) return;

    const dto = {
      ...this.questionForm.value,
      ExamId: this.examId,
      Type: Number(this.questionForm.value.Type)
    };

    this.questionService.addQuestionHeader(dto).subscribe({
      next: (res: any) => {
        this.addedQuestion = res;

        // ✅ TRUE / FALSE
        if (dto.Type === ExamTypeEnum.TrueFalseType) {
          if (this.selectedTFAnswer === null) return;

          // ✅ ChoicesOfQuestionDTO في الباك: ChoiceText / IsCorrect / QuestionId
          const trueDto = {
            ChoiceText: 'True',
            IsCorrect: this.selectedTFAnswer === true,
            QuestionId: Number(res?.Id ?? res?.id)
          };

          const falseDto = {
            ChoiceText: 'False',
            IsCorrect: this.selectedTFAnswer === false,
            QuestionId: Number(res?.Id ?? res?.id)
          };

          this.questionService.addQuestionChoice(trueDto).subscribe(() => {
            this.questionService.addQuestionChoice(falseDto).subscribe(() => {
              this.loadExamDetails();
              this.resetAddForm();
            });
          });

          return;
        }

        // ✅ MCQ: هنسيب الفورم مفتوح لاختيار 4 إجابات
      },
      error: (err) => {
        console.error(err);
      }
    });
  }

  setCorrect(index: number) {
    this.mcqChoices.forEach((c, i) => c.isCorrect = i === index);
  }

  submitAllChoices() {
    if (!this.addedQuestion) return;

    const questionId = Number(this.addedQuestion?.Id ?? this.addedQuestion?.id);

    // validate 4 choices
    if (this.mcqChoices.some(c => !c.choiceText || !c.choiceText.trim())) return;

    // validate one correct
    if (!this.mcqChoices.some(c => c.isCorrect)) return;

    let done = 0;

    for (let c of this.mcqChoices) {
      // ✅ send PascalCase payload to backend
      this.questionService.addQuestionChoice({
        ChoiceText: c.choiceText,
        IsCorrect: c.isCorrect,
        QuestionId: questionId
      }).subscribe({
        next: () => {
          done++;
          if (done === 4) {
            this.loadExamDetails();
            this.resetAddForm();
          }
        },
        error: (err) => console.error(err)
      });
    }
  }

  resetAddForm() {
    this.mcqChoices = [
      { choiceText: '', isCorrect: false },
      { choiceText: '', isCorrect: false },
      { choiceText: '', isCorrect: false },
      { choiceText: '', isCorrect: false }
    ];

    this.addedQuestion = null;
    this.showAddForm = false;
    this.selectedTFAnswer = null;

    // ✅ keep examId for adding next questions
    this.questionForm.reset({
      QuestionHeader: '',
      Mark: 1,
      Type: ExamTypeEnum.ChoiceType,
      ExamId: this.examId
    });
  }

  deleteQuestion(questionId: number) {
    this.questionService.deleteQuestion(questionId).subscribe({
      next: () => {
        this.questions = this.questions.filter(q => this.getQuestionId(q) !== questionId);
      },
      error: (err) => console.error(err)
    });
  }

  goBack() {
    this.location.back();
  }
}
