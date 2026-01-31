import { Component, OnInit } from '@angular/core';
import { HomeVideoService } from '../../service/home-video';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-video-for-teacher',
  standalone: true,
  templateUrl: './video-for-teacher.html',
  styleUrls: ['./video-for-teacher.css'],
  imports: [CommonModule],
})
export class VideoForTeacher implements OnInit {

  videoUrl: string | null = null;

  constructor(private homeVideoService: HomeVideoService) {}

  ngOnInit() {
    this.homeVideoService.getHomeVideoUrl().subscribe({
      next: (url: string) => {
        this.videoUrl = url;
       // console.log("Video URL:", url);
      },
      error: (err) => console.error("Failed to load video:", err)
    });
  }
}
