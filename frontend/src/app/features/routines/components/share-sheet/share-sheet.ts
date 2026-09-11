import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideImage, LucideLink, LucideX, LucideCopy, LucideCheckCircle, LucideTrash2 } from '@lucide/angular';
import { Routine } from '../../../../shared/models/routine.model';
import { RoutineService } from '../../../../core/services/routine.service';

@Component({
  selector: 'app-share-sheet',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideImage, LucideLink, LucideX, LucideCopy, LucideCheckCircle, LucideTrash2],
  templateUrl: './share-sheet.html',
  styleUrls: ['./share-sheet.css']
})
export class ShareSheetComponent implements OnInit {
  @Input() routine!: Routine;
  @Output() close = new EventEmitter<void>();
  @Output() generateImage = new EventEmitter<void>();

  mode: 'select' | 'link' = 'select';
  description: string = '';
  isGeneratingLink = false;
  copied = false;

  readonly LucideImage = LucideImage;
  readonly LucideLink = LucideLink;
  readonly LucideX = LucideX;
  readonly LucideCopy = LucideCopy;
  readonly LucideCheckCircle = LucideCheckCircle;
  readonly LucideTrash2 = LucideTrash2;

  constructor(private routineService: RoutineService) {}

  ngOnInit() {
    if (this.routine?.shareToken) {
      this.mode = 'link';
      this.description = this.routine.shareDescription || '';
    }
  }

  get shareUrl(): string {
    return `${window.location.origin}/share/${this.routine.shareToken}`;
  }

  startLinkSharing() {
    this.mode = 'link';
  }

  shareAsImage() {
    this.generateImage.emit();
  }

  generateLink() {
    if (!this.routine.id) return;
    this.isGeneratingLink = true;
    
    this.routineService.shareRoutine(this.routine.id, this.description).subscribe({
      next: (res) => {
        this.routine.shareToken = res.shareToken;
        this.routine.shareDescription = this.description;
        this.isGeneratingLink = false;
      },
      error: () => {
        this.isGeneratingLink = false;
      }
    });
  }

  stopSharing() {
    if (!this.routine.id) return;
    this.isGeneratingLink = true;
    
    this.routineService.unshareRoutine(this.routine.id).subscribe({
      next: () => {
        this.routine.shareToken = undefined;
        this.routine.shareDescription = undefined;
        this.mode = 'select';
        this.isGeneratingLink = false;
      },
      error: () => {
        this.isGeneratingLink = false;
      }
    });
  }

  copyLink() {
    navigator.clipboard.writeText(this.shareUrl).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 2000);
    });
  }
}
