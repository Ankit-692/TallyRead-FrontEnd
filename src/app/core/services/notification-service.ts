import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type NotificationType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  msg: string;
  type: NotificationType;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private messageSource = new BehaviorSubject<ToastMessage | null>(null);
  private hideTimer: ReturnType<typeof setTimeout> | null = null;
  private nextId = 0;

  message$ = this.messageSource.asObservable();

  show(msg: string, type: NotificationType = 'info'): void {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }

    const id = ++this.nextId;
    this.messageSource.next({ id, msg, type });

    this.hideTimer = setTimeout(() => {
      this.hideTimer = null;
      this.messageSource.next(null);
    }, 3200);
  }

  dismiss(): void {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    this.messageSource.next(null);
  }
}
