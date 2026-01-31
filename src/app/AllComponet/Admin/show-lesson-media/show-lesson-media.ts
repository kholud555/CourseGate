import { Component, OnInit, OnDestroy } from '@angular/core';
import { LessonDTO } from '../../../InterFace/lesson-dto';
import { AdemdMediaDTO } from '../../../InterFace/media-dto';
import { CommonModule } from '@angular/common';
import { UploadService } from '../../../service/upload-service';
import { Location } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-show-lesson-media',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './show-lesson-media.html',
  styleUrls: ['./show-lesson-media.css']
})
export class ShowLessonMedia implements OnInit, OnDestroy {

  SelectLesson: LessonDTO | null = null;
  lessonName: string | null = null;
  lessonMedia: AdemdMediaDTO[] = [];
  deleting: boolean = false;

  constructor(
    private uploadService: UploadService,
    private location: Location,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    document.addEventListener("keydown", this.disableKeys);

    const storedLesson = sessionStorage.getItem('selectedLesson');
    if (storedLesson) {
      this.SelectLesson = JSON.parse(storedLesson);
      this.lessonName = this.SelectLesson?.title ?? null;
    }

    this.loadLessonMedia();
  }

  ngOnDestroy(): void {
    document.removeEventListener("keydown", this.disableKeys);
  }

  goBack() {
    this.location.back();
  }

  disableKeys = (e: KeyboardEvent) => {
    if (["f12", "s", "u"].includes(e.key.toLowerCase())) e.preventDefault();
    if (e.ctrlKey && e.shiftKey && ["i", "j"].includes(e.key.toLowerCase())) e.preventDefault();
  }

  disableRightClick(event: MouseEvent) {
    event.preventDefault();
  }

  // ====== Helpers للعرض ======

  getMediaType(media: AdemdMediaDTO): string {
    return (media.mediaType || '').toLowerCase();
  }

  isVideo(media: AdemdMediaDTO): boolean {
    return this.getMediaType(media).includes('video');
  }

  isImage(media: AdemdMediaDTO): boolean {
    return this.getMediaType(media) === 'image';
  }

  isAudio(media: AdemdMediaDTO): boolean {
    return this.getMediaType(media) === 'audio';
  }

  isPdf(media: AdemdMediaDTO): boolean {
    return this.getMediaType(media) === 'pdf';
  }

  isOtherFile(media: AdemdMediaDTO): boolean {
    const t = this.getMediaType(media);
    return !['video', 'image', 'audio', 'pdf'].includes(t);
  }

  safeUrl(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  // ====== API ======

  async loadLessonMedia() {
    if (!this.SelectLesson) return;

    try {
      const res = await this.uploadService.getLessonMedia(this.SelectLesson.id);
      this.lessonMedia = res as unknown as AdemdMediaDTO[];
    } catch (err) {
      console.error('Failed to load lesson media', err);
      this.lessonMedia = [];
    }
  }

  async deleteMediaWithUIUpdate(mediaId: number) {
    if (!confirm("هل أنت متأكد من حذف الملف؟")) return;

    try {
      this.deleting = true;
      await this.uploadService.deleteMedia(mediaId);
      this.lessonMedia = this.lessonMedia.filter(m => m.id !== mediaId);
      alert("تم حذف الملف بنجاح ✔");
    } catch (err) {
      console.error("Delete error:", err);
      alert("حصل خطأ أثناء الحذف ❌");
    } finally {
      this.deleting = false;
    }
  }
}
