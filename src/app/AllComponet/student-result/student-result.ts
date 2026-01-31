import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';

import { StudentService } from '../../service/Student/student-service';
import { StudentExamService } from '../../service/student-exam';
import { StudentDto } from '../../InterFace/student-dto';
import { StudentMyExamResultDTO } from '../../InterFace/exam-dto';

@Component({
  selector: 'app-student-result',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-result.html',
  styleUrls: ['./student-result.css']
})
export class StudentResult implements OnInit {

  SelectedStudent: StudentDto | null = null;
  studentId: number | null = null;

  // ✅ لازم تتعرف Array من الأول
  studentResults: StudentMyExamResultDTO[] = [];

  loading = false;

  constructor(
    private service: StudentExamService,
    private toast: ToastrService,
    private studentService: StudentService
  ) {}

  ngOnInit(): void {
    this.SelectedStudent = this.studentService.getStudent();

    if (!this.SelectedStudent) {
      this.toast.error('No student selected');
      return;
    }

    this.studentId = this.SelectedStudent.id;

    // ✅ ضمان إضافي
    this.studentResults = [];

    this.fetchResults();
  }

  fetchResults(): void {
    if (!this.studentId) return;

    this.loading = true;

    this.service.getStudentResultForAdmin(this.studentId).subscribe({
      next: (res) => {
        this.studentResults = Array.isArray(res) ? res : [];
        this.loading = false;
      },
      error: (err) => {
        console.error('API Error:', err);

        // ✅ أهم سطرين لمنع `.length` error
        this.studentResults = [];
        this.loading = false;

        this.toast.error(err?.error?.detail ?? 'Failed to load student results');
      }
    });
  }
}
