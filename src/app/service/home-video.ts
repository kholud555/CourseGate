import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class HomeVideoService {

  private presignApi = 'http://localhost:5292/api/Media/UploadVideoForHome';
  private viewApi    = 'http://localhost:5292/api/Media/ViewVideoForHome';

  constructor(private http: HttpClient) {}

  // presigned PUT url
  getPresignedUrl(): Observable<string> {
    return this.http.post(this.presignApi, {}, { responseType: 'text' });
  }

  // upload to R2
  uploadFileToR2(presignedUrl: string, file: File) {
    return fetch(presignedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'video/mp4' }, // ✅ لازم يطابق الباك
      body: file
    });
  }

  // view signed GET url + cache bust
  getHomeVideoUrl(): Observable<string> {
    const bust = `?v=${Date.now()}`; // ✅ يمنع الكاش
    return this.http.get(this.viewApi + bust, { responseType: 'text' });
  }

  // helper لو عايزة تستعملي async/await بدل toPromise
  async getPresignedUrlAsync(): Promise<string> {
    return firstValueFrom(this.getPresignedUrl());
  }
}
