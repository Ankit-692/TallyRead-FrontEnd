import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { AuthService } from '../../../../services/auth-service';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ForgetPasswordRequest } from '../../../../models/user.Interface';
import { NotificationService } from '../../../../services/notification-service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forget-pasword',
  imports: [ReactiveFormsModule, CommonModule, RouterLink],
  templateUrl: './forget-password.html',
  styleUrl: './forget-password.scss',
})
export class ForgetPassword implements OnInit {
  forgetPassword!: FormGroup;
  sent = false;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private notify: NotificationService
  ) {}

  ngOnInit(): void {
    this.forgetPassword = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  requestReset(): void {
    if (this.forgetPassword.invalid || this.isSubmitting) {
      this.forgetPassword.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const forgetPassword: ForgetPasswordRequest = this.forgetPassword.value;

    this.authService.requestResetLink(forgetPassword).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.sent = true;
        this.forgetPassword.get('email')?.setErrors({ error: 'Email Already Sent' });
        this.cdr.detectChanges();
      },
      error: () => {
        this.isSubmitting = false;
        this.notify.show('Something Went Wrong!', 'error');
        this.cdr.detectChanges();
      },
    });
  }
}
