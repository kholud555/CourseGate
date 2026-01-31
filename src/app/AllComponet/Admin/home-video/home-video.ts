import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { HomeVideoService } from '../../../service/home-video';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-home-video',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-video.html',
  styleUrls: ['./home-video.css']
})
export class HomeVideo {

  uploading = false;

  constructor(private homeVideoService: HomeVideoService) {}

  async upload(event: any) {
    const file: File = event.target.files?.[0];
    if (!file) return;

    // ✅ لو حد رفع مش mp4 (اختياري)
    if (!file.type.includes('video')) {
      alert("اختاري فيديو فقط");
      return;
    }

    try {
      this.uploading = true;

      // 1) Get presigned URL
      const url = await firstValueFrom(this.homeVideoService.getPresignedUrl());
     // console.log("Presigned URL:", url);

      // 2) Upload to R2
      const uploadRes = await this.homeVideoService.uploadFileToR2(url, file);

      if (uploadRes.ok) {
        alert("تم رفع الفيديو بنجاح ✔");
      } else {
        const errTxt = await uploadRes.text();
      //  console.error(errTxt);
        alert("حدث خطأ أثناء الرفع ❌");
      }

    } catch (error) {
      console.error(error);
      alert("Error: " + error);
    } finally {
      this.uploading = false;
      event.target.value = ''; // ✅ reset input
    }
  }
}
