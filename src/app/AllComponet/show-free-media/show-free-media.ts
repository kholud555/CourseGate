import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { StudentService } from '../../service/Student/student-service';
import { GradeService } from '../../service/grade-service';
import { NavBar } from "../nav-bar/nav-bar";
import { FreeContentDTO, StudentAccessedMediaDTO } from '../../InterFace/media-dto';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { NgxExtendedPdfViewerModule } from 'ngx-extended-pdf-viewer';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-show-free-media',
  templateUrl: './show-free-media.html',
  styleUrls: ['./show-free-media.css'],
  standalone: true,
  imports: [CommonModule, NavBar, NgxExtendedPdfViewerModule]
})
export class ShowFreeMedia implements OnInit {

  @HostListener('document:contextmenu', ['$event'])
  disableRightClick(event: MouseEvent) { event.preventDefault(); }

  @HostListener('document:keydown', ['$event'])
  disableKeys(e: KeyboardEvent) {
    if (e.key === 'F12') e.preventDefault();
    if (e.ctrlKey && e.shiftKey && ['i', 'j'].includes(e.key.toLowerCase())) e.preventDefault();
    if (e.ctrlKey && ['u', 's'].includes(e.key.toLowerCase())) e.preventDefault();
  }

  freeContents: FreeContentDTO[] = [];
  loading = false;

  selectedGradeId: number | null = null;
  selectedSubjectId: number | null = null;

  selectedGradeName: string | null = null;
  selectedSubjectName: string | null = null;

  selectedLesson: FreeContentDTO | null = null;
  private selectedLessonKey = 'selectedLessonId';
 
  activePdfUrl?: string;

  constructor(
    private student: StudentService,
    private toastr: ToastrService,
    private router: Router,
    private gradeService: GradeService,
    private http: HttpClient ,
    private location: Location,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
  const gId = sessionStorage.getItem('selectedGradeId');
  const sId = sessionStorage.getItem('selectedSubjectId');

  this.selectedGradeId = gId ? Number(gId) : null;
  this.selectedSubjectId = sId ? Number(sId) : null;

  let gradeNameFromService: string | null = null;
  try {
    gradeNameFromService = this.gradeService.getGrade()?.gradeName ?? null;
  } catch {
    gradeNameFromService = null;
  }

  this.selectedGradeName = gradeNameFromService || sessionStorage.getItem('selectedGrade');
  this.selectedSubjectName = sessionStorage.getItem('selectedSubject');

  this.loadFreeContent();
}
getPdfSrc(media: any) {
  return media?.localPdfUrl || media?.previewUrl;
}

loadFreeContent(): void {
  this.loading = true;

  const selectedGradeName = (sessionStorage.getItem('selectedGrade') || '').trim().toLowerCase();
  const selectedSubjectName = (sessionStorage.getItem('selectedSubject') || '').trim().toLowerCase();

  this.student.getAllFreeContent().subscribe({
    next: (res: any[]) => {
      if (!res || res.length === 0) {
        this.freeContents = [];
        this.loading = false;
        this.toastr.warning('API returned no free content');
        return;
      }

      // ✅ فلترة بالاسم (gradeName + subjectName)
      this.freeContents = (res as any[]).filter(item => {
        const gName = String(item?.gradeName || '').trim().toLowerCase();
        const sName = String(item?.subjectName || '').trim().toLowerCase();

        const okGrade = !selectedGradeName ? true : gName === selectedGradeName;
        const okSubject = !selectedSubjectName ? true : sName === selectedSubjectName;

        return okGrade && okSubject;
      }) as any;

      // رجّع الدرس المختار لو كان متخزن
      const savedLessonId = sessionStorage.getItem(this.selectedLessonKey);
      if (savedLessonId) {
        const foundLesson = this.freeContents.find(
          x => String((x as any).id ?? (x as any).Id) === savedLessonId
        );
        this.selectedLesson = foundLesson ?? null;
      }

      this.loading = false;

      if (this.freeContents.length === 0) {
        this.toastr.warning('No content available for this grade/subject');
      }
    },
    error: (err) => {
      console.error('❌ Error loading free content:', err);
      this.loading = false;
      this.toastr.error('Failed to load free content');
    }
  });
}

  goBack() { this.location.back(); }

  getSafeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  getMediaType(media: any): string {
    return (media?.mediaType || '').toString().toLowerCase();
  }

  isPdf(media: any): boolean {
    return this.getMediaType(media) === 'pdf' || media.mediaType === 'Pdf';
  }

  isVideo(media: any): boolean {
    const t = this.getMediaType(media);
    return t === 'video' || media.mediaType === 'Video';
  }

  isImage(media: any): boolean {
    const t = this.getMediaType(media);
    return t === 'image' || media.mediaType === 'Image';
  }

  openPdf(url: string) { this.activePdfUrl = url; }
  closePdf() { this.activePdfUrl = undefined; }
  isActivePdf(url: string) { return this.activePdfUrl === url; }



  // ✅ helper: قراءة gradeId/subjectId من أي شكل جاي من الـAPI
  private getGradeId(item: any): number | null {
    const v = item?.gradeId ?? item?.GradeId ?? item?.gradeID ?? item?.GradeID ?? item?.grade?.id ?? item?.Grade?.Id;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  private getSubjectId(item: any): number | null {
    const v = item?.subjectId ?? item?.SubjectId ?? item?.subjectID ?? item?.SubjectID ?? item?.subject?.id ?? item?.Subject?.Id;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }


  selectLesson(lesson: FreeContentDTO) {
    this.selectedLesson = lesson;

    const id = (lesson as any).id ?? (lesson as any).Id;
    sessionStorage.setItem(this.selectedLessonKey, String(id));

    this.closePdf();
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
  backToLessons() {
    this.selectedLesson = null;
    sessionStorage.removeItem(this.selectedLessonKey);
    this.closePdf();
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
    this.toastr.info(`You can only open ${this.maxOpen} PDF at a time.`);
    return;
  }

  this.openedPdfs.add(key);
  this.loadPdfAsBlob(media);
}

  
}
