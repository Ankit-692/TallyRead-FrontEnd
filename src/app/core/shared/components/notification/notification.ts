import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../services/notification-service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-notification',
  imports: [CommonModule],
  templateUrl: './notification.html',
  styleUrl: './notification.scss',
})
export class Notification {
  private notificationService = inject(NotificationService);
  notification$ = this.notificationService.message$;

  dismiss(): void {
    this.notificationService.dismiss();
  }
}
