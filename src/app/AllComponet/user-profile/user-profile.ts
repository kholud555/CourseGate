import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StudentService } from '../../service/Student/student-service';
import { ToastrService } from 'ngx-toastr';
import { FormsModule } from '@angular/forms';
import { Profile } from '../../InterFace/register';
import { GradeService } from '../../service/grade-service';
import { GradeDTO } from '../../InterFace/grade-dto';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-user-profile',
  imports: [RouterLink, FormsModule, CommonModule],
  templateUrl: './user-profile.html',
  styleUrls: ['./user-profile.css']
})
export class UserProfile implements OnInit {

  studentData: Profile = {
    userName: "",
    email: "",
    grade: "",
    phoneNumber: "",
    parentNumber: ""   // هنسيبه هنا عادي عشان الفورم
  };

  grades: GradeDTO[] = [];

  constructor(
    private studentService: StudentService,
    private gradeService: GradeService,
    private toast: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadGrades();
    this.loadProfile();
  }

  loadGrades(): void {
    this.gradeService.GetAllGrade().subscribe({
      next: (data: GradeDTO[]) => this.grades = data,
      error: (err) => console.error('Error fetching grades:', err)
    });
  }

  loadProfile(): void {
    this.studentService.getStudentProfile().subscribe({
      next: (res) => {
        this.studentData = res;

        // لو السيرفر بيرجع grade كنص
        const match = this.grades.find(g => g.gradeName === res.grade);
        this.studentData.grade = match ? match.gradeName : res.grade || '';
      },
      error: (err) => console.error('Error loading profile', err)
    });
  }

  updateProfile(): void {

    // ✅ اعملي payload بالأسامي اللي السيرفر مستنيها
    const payload = {
      userName: this.studentData.userName,
      phoneNumber: this.studentData.phoneNumber,
      parentPhone: this.studentData.parentNumber,  // ✅ الاسم الصح للسيرفر
      grade: this.studentData.grade
      // email غالبًا ممنوع يتبعت لأنه readonly
    };

    this.studentService.UpdateStudentProfile(payload).subscribe({
      next: () => this.toast.success('Profile updated successfully!'),
      error: (err) => {
        this.toast.error('Error updating profile');
        console.error('Update error:', err?.error);
      }
    });
  }
}
