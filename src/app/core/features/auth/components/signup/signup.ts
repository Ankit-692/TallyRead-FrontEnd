import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { User } from '../../../../models/user.Interface';
import { AuthService } from '../../../../services/auth-service';
import { Router, RouterLink } from '@angular/router';
import { NotificationService } from '../../../../services/notification-service';

@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, CommonModule, RouterLink],
  templateUrl: './signup.html',
  styleUrl: './signup.scss',
})
export class Signup implements OnInit {
  passwordPattern = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  signupForm!: FormGroup;
  showPassword = false;
  showRetypePassword = false;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private notify: NotificationService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.signupForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(20)]],
      lastName: ['', [Validators.required, Validators.maxLength(20)]],
      email: ['', [Validators.required, Validators.email]],
      password: [
        '',
        [Validators.required, Validators.minLength(8), Validators.pattern(this.passwordPattern)],
      ],
      retypePassword: ['', [Validators.required]],
    });
  }

  get passwordControl() {
    return this.signupForm.get('password')!;
  }

  get retypePasswordControl() {
    return this.signupForm.get('retypePassword')!;
  }

  get passwordValue(): string {
    return this.passwordControl?.value || '';
  }

  get hasMinLength(): boolean {
    return this.passwordValue.length >= 8;
  }

  get hasUppercase(): boolean {
    return /[A-Z]/.test(this.passwordValue);
  }

  get hasNumber(): boolean {
    return /\d/.test(this.passwordValue);
  }

  get hasSpecialChar(): boolean {
    return /[@$!%*?&]/.test(this.passwordValue);
  }

  get hasDisallowedChars(): boolean {
    return this.passwordValue.length > 0 && /[^A-Za-z\d@$!%*?&]/.test(this.passwordValue);
  }

  get passwordsMatch(): boolean {
    const password = this.passwordControl?.value;
    const retype = this.retypePasswordControl?.value;
    return !!password && password === retype;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleRetypePasswordVisibility(): void {
    this.showRetypePassword = !this.showRetypePassword;
  }

  onSubmit(): void {
    if (this.signupForm.invalid || !this.passwordsMatch || this.isSubmitting) {
      this.signupForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const user: User = this.signupForm.value;

    this.authService.register(user).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/login']);
        this.notify.show('Registration Successful, Please Login', 'info');
      },
      error: (err) => {
        this.isSubmitting = false;
        this.notify.show(err?.error?.error || 'Registration failed. Please try again.', 'error');
        this.cdr.detectChanges();
      },
    });
  }
}
