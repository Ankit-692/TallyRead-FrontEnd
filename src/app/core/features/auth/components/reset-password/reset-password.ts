import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ResetRequest } from '../../../../models/user.Interface';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth-service';
import { NotificationService } from '../../../../services/notification-service';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, CommonModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss',
})
export class ResetPassword implements OnInit {
  resetRequest!: FormGroup;
  token: string | null = null;
  expired = false;
  success = false;
  used = false;
  showPassword = false;
  showConfirmPassword = false;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private notify: NotificationService
  ) {}

  ngOnInit(): void {
    this.resetRequest = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', [Validators.required, Validators.minLength(8)]],
    });
    this.token = this.route.snapshot.queryParamMap.get('token');
    if (this.token == null) {
      this.router.navigate(['/login']);
    }
  }

  get passwordMatch(): boolean {
    const password = this.resetRequest?.get('password')?.value || '';
    const confirm = this.resetRequest?.get('confirm_password')?.value || '';
    if (!confirm) return true;
    return password === confirm;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  resetPassword(): void {
    const password = this.resetRequest.get('password')?.value;
    const confirm = this.resetRequest.get('confirm_password')?.value;
    if (password !== confirm || this.resetRequest.invalid || this.token == null || this.isSubmitting) {
      this.resetRequest.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const resetRequest: ResetRequest = this.resetRequest.value;

    this.authService.resetPassword(this.token, resetRequest)?.subscribe({
      next: () => {
        this.isSubmitting = false;
        this.resetRequest.get('password')?.setErrors({ error: 'Password Already Updated' });
        this.success = true;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.isSubmitting = false;
        this.resetRequest.setErrors({ error: 'error' });
        const errMsg = String(err?.error?.error || '');

        if (errMsg.includes('Expired')) {
          this.expired = true;
        } else if (errMsg.includes('no rows in result')) {
          this.used = true;
        } else {
          this.notify.show('Something went wrong, Please try again!', 'error');
        }
        this.cdr.detectChanges();
      },
    });
  }
}
