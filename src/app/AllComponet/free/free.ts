import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { GradeService } from '../../service/grade-service';
import { SubjectService } from '../../service/subject';
import { SubjectDTO } from '../../InterFace/subject';
import { GradeDTO } from '../../InterFace/grade-dto';

@Component({
  selector: 'app-free',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './free.html',
  styleUrl: './free.css'
})
export class Free implements OnInit {

  subjects: SubjectDTO[] = [];
  selectedSubjectId: number = 0;

  grades: GradeDTO[] = [];
  SelectedGradeName: string | null = null;

  constructor(
    private gradeService: GradeService,
    private subjectService: SubjectService,
    private router: Router,
    private toast: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadSubjects();
  }

  loadSubjects(): void {
    this.subjectService.getAllSubjects().subscribe({
      next: data => this.subjects = data,
      error: err => console.error(err)
    });
  }

  onSubjectChange(): void {
    this.grades = [];

    // ✅ هنا selectedSubjectId بقى number فعلاً بسبب [ngValue]
    const selectedSubject = this.subjects.find(s => s.id === this.selectedSubjectId);

    if (selectedSubject) {
      // نخزن الاسم
      sessionStorage.setItem('selectedSubject', selectedSubject.subjectName);
      // ولو حبيت في المستقبل تخزن الـ id:
      sessionStorage.setItem('selectedSubjectId', String(this.selectedSubjectId));
    }

    if (this.selectedSubjectId && this.selectedSubjectId !== 0) {
      this.gradeService.getGradeBySubjectId(this.selectedSubjectId).subscribe({
        next: res => this.grades = res,
        error: err => console.error(err)
      });
    }
  }

  onSelectGrade(grade: GradeDTO) {
    this.gradeService.setGrade(grade);
    this.SelectedGradeName = grade.gradeName;

    sessionStorage.setItem('selectedGrade', grade.gradeName);

    this.router.navigate(['ShowFreeMedia']);
  }
}
