import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { StudentService } from '../../service/Student/student-service';
import { GradeService } from '../../service/grade-service';
import { LessonService } from '../../service/lesson-service';
import { AccessControlService } from '../../service/access-controll-service';
import { SubjectService } from '../../service/subject';

import { Profile } from '../../InterFace/register';
import { SubjectDTO } from '../../InterFace/subject';
import { GradeDTO } from '../../InterFace/grade-dto';

import { NavBar } from "../nav-bar/nav-bar";
import {
  AcademicStructureDTO,
  TermStructureDTO,
  UnitStructureDTO
} from '../../InterFace/access-control-dto';
import { LessonDTO } from '../../InterFace/lesson-dto';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [CommonModule, NavBar, FormsModule],
  templateUrl: './courses.html',
  styleUrls: ['./courses.css']
})
export class Courses implements OnInit {

  studentId!: number;

  studentData: Profile = {
    userName: "",
    email: "",
    grade: "",
    phoneNumber: "",
    parentNumber: ""
  };

  subjects: SubjectDTO[] = [];
  selectedSubjectId: number = 0;

  subjectGrades: GradeDTO[] = [];
  allowedGrades: GradeDTO[] = [];

  structureTerms: TermStructureDTO[] = [];
  expandedTerms: Set<string> = new Set();
  expandedUnits: Set<string> = new Set();

  permissions: {
    grantedGrade: number[],
    grantedTerms: number[],
    grantedUnits: number[],
    grantedLessons: number[]
  } | null = null;

  // gradeName من الـ route
  gradeNameFromRoute: string = "";

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private studentService: StudentService,
    private gradeService: GradeService,
    private lessonService: LessonService,
    private accessService: AccessControlService,
    private subjectService: SubjectService,
    private location: Location,
  ) {}

  ngOnInit(): void {
   
    // اقرأ params بدري
    this.readRouteParamsAndFetch();

    // هات المواد
    this.loadSubjects();

    // هات profile + permissions
    this.loadProfileThenPermissions();
  }

  goBack() { this.location.back(); }

  // ---------- Helpers ----------
  getTermKey(term: TermStructureDTO): string {
    return (term as any).termName ?? (term as any).TermName;
  }

  getUnitKey(unit: UnitStructureDTO): string {
    return (unit as any).unitName ?? (unit as any).UnitName;
  }

  getLessonId(lesson: LessonDTO | any): number {
    return lesson.id ?? lesson.Id;
  }

  // ---------- Read Route Params ----------
  readRouteParamsAndFetch(): void {
   // console.log("✅ readRouteParamsAndFetch called");

    this.route.paramMap.subscribe(params => {
    //  console.log("✅ paramMap fired", params.keys);

      const subjectId = Number(params.get('subjectId'));
      const gradeName = params.get('gradeName');

      const qSubjectId = Number(this.route.snapshot.queryParamMap.get('subjectId'));
      const qGradeName = this.route.snapshot.queryParamMap.get('gradeName');

     // console.log("route subjectId:", subjectId, "route gradeName:", gradeName);
     // console.log("query subjectId:", qSubjectId, "query gradeName:", qGradeName);

      // subjectId من route أو query
      this.selectedSubjectId = subjectId || qSubjectId || 0;

      // gradeName من route/query أو fallback للـ profile (لو جه بعدين)
      const routeGrade = gradeName || qGradeName || "";
      this.gradeNameFromRoute = routeGrade
        ? decodeURIComponent(routeGrade)
        : (this.studentData.grade || "");

      // console.log("✅ final selectedSubjectId:", this.selectedSubjectId);
      // console.log("✅ final gradeNameFromRoute:", this.gradeNameFromRoute);

      // لو في subject + grade جاهزين → fetch
      if (this.selectedSubjectId && this.gradeNameFromRoute) {
        this.resetStructureUI();
        this.fetchStructure(this.gradeNameFromRoute);
      }
    });
  }

  resetStructureUI() {
    this.structureTerms = [];
    this.expandedTerms.clear();
    this.expandedUnits.clear();
  }

  // ---------- Subjects ----------
  loadSubjects(): void {
    this.subjectService.getAllSubjects().subscribe({
      next: (res) => {
     //   console.log("✅ subjects:", res);
        this.subjects = res;
      },
      error: (err) => console.error("Error loading subjects:", err)
    });
  }

  // ✅ لما تختاري subject من dropdown
  onSubjectChange(subjectId: number): void {
    this.selectedSubjectId = +subjectId;

    // grade fallback: route أولًا، لو فاضي خد من profile
    const gradeName = this.gradeNameFromRoute || this.studentData.grade;

   // console.log("✅ onSubjectChange subjectId:", this.selectedSubjectId, "grade:", gradeName);

    if (!this.selectedSubjectId || !gradeName) return;

    this.resetStructureUI();
    this.fetchStructure(gradeName);
  }

  // ---------- Profile -> StudentId -> Permissions ----------
  loadProfileThenPermissions(): void {
    this.studentService.getStudentProfile().subscribe({
      next: async (profile) => {
     //   console.log("✅ profile:", profile);

        this.studentData = profile;
        sessionStorage.setItem('studentProfile', JSON.stringify(profile));

        await this.loadStudentId();
        await this.loadPermissions();

        // ✅ لو gradeNameFromRoute كانت فاضية قبل ما profile ييجي
        if (!this.gradeNameFromRoute && this.studentData.grade) {
          this.gradeNameFromRoute = this.studentData.grade;
         // console.log("✅ gradeNameFromRoute fallback from profile:", this.gradeNameFromRoute);
        }

        // ✅ لو subject متحدد بالفعل → fetch تاني بعد صلاحيات/grade
        if (this.selectedSubjectId && this.gradeNameFromRoute) {
          this.resetStructureUI();
          this.fetchStructure(this.gradeNameFromRoute);
        }
      },
      error: (err) => console.error("Error loading profile:", err)
    });
  }

  loadStudentId(): Promise<void> {
    return new Promise((resolve) => {
      const storedId = sessionStorage.getItem("studentId");
      if (storedId) {
        this.studentId = +storedId;
        resolve();
        return;
      }

      this.studentService.GetStudentdIdByUserId().subscribe({
        next: (id) => {
          this.studentId = id;
          sessionStorage.setItem("studentId", id.toString());
          resolve();
        },
        error: (err) => {
          console.error(err);
          resolve();
        }
      });
    });
  }

  loadPermissions(): Promise<void> {
    return new Promise((resolve) => {
      const storedPerms = sessionStorage.getItem("permissions");
      if (storedPerms) {
        this.permissions = JSON.parse(storedPerms);
        resolve();
        return;
      }

      if (!this.studentId) { resolve(); return; }

      this.accessService.getStudentPermissions(this.studentId, true).subscribe({
        next: (res: any) => {
        //  console.log("✅ permissions:", res);

          this.permissions = {
            grantedGrade:   res.grantedGrade   ?? res.GrantedGrade   ?? [],
            grantedTerms:   res.grantedTerms   ?? res.GrantedTerms   ?? [],
            grantedUnits:   res.grantedUnits   ?? res.GrantedUnits   ?? [],
            grantedLessons: res.grantedLessons ?? res.GrantedLessons ?? []
          };

          sessionStorage.setItem("permissions", JSON.stringify(this.permissions));
          resolve();
        },
        error: (err) => {
          console.error("Error loading permissions:", err);
          resolve();
        }
      });
    });
  }

  // ---------- fetch structure ----------
  fetchStructure(gradeName: string) {
   // console.log("✅ fetchStructure called", this.selectedSubjectId, gradeName);

    this.accessService.getStructureOfGrade(this.selectedSubjectId, gradeName)
      .subscribe({
        next: (dto: any) => {
         // console.log("✅ structure response:", dto);

          const first = dto.firstTerm ?? dto.FirstTerm ?? [];
          const second = dto.secondTerm ?? dto.SecondTerm ?? [];
          let terms: any[] = [...first, ...second];

          // ✅ فلترة اختيارية حسب صلاحيات الدروس
          const allowedLessons =
            (this.permissions?.grantedLessons ?? []).filter(x => x && x !== 0);

          if (allowedLessons.length > 0) {
            terms = terms.map((term: any) => ({
              ...term,
              units: (term.units ?? term.Units ?? []).map((unit: any) => ({
                ...unit,
                lessons: (unit.lessons ?? unit.Lessons ?? []).filter((lesson: any) =>
                  allowedLessons.includes(this.getLessonId(lesson))
                )
              })).filter((u: any) => (u.lessons ?? u.Lessons ?? []).length > 0)
            }));
          }

          // Normalize camelCase للعرض
          this.structureTerms = terms.map((t: any) => ({
            termName: t.termName ?? t.TermName,
            units: (t.units ?? t.Units ?? []).map((u: any) => ({
              unitName: u.unitName ?? u.UnitName,
              lessons: (u.lessons ?? u.Lessons ?? []).map((l: any) => ({
                id: l.id ?? l.Id,
                title: l.title ?? l.Title,
                description: l.description ?? l.Description,
                order: l.order ?? l.Order,
                unitId: l.unitId ?? l.UnitId
              }))
            }))
          })) as any;

        //  console.log("✅ structureTerms ready:", this.structureTerms);
        },
        error: (err) => {
          console.error("❌ structure error:", err);
          this.structureTerms = [];
        }
      });
  }

  // ---------- UI toggles ----------
  toggleTerm(termKey: string) {
    if (this.expandedTerms.has(termKey)) this.expandedTerms.delete(termKey);
    else this.expandedTerms.add(termKey);
  }

  toggleUnit(unitKey: string) {
    if (this.expandedUnits.has(unitKey)) this.expandedUnits.delete(unitKey);
    else this.expandedUnits.add(unitKey);
  }

  // ---------- open lesson ----------
  goToLesson(lesson: LessonDTO | any) {
    const id = this.getLessonId(lesson);
    sessionStorage.setItem("selectedLessonId", id.toString());
    this.lessonService.setLesson(lesson as any);
    this.router.navigate(['/CourseLessonMedia']);
  }
}
