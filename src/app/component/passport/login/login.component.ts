import { CommonModule } from '@angular/common';
import { Component, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';

import { UserService } from 'src/app/service/user.service';

import { AuthError, AuthErrorCode } from 'src/app/types/user.types';

@Component({
  selector: 'app-component-login',
  imports: [CommonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  @Output() notify = new EventEmitter<void>();
  @Output() newUser = new EventEmitter<void>();

  @ViewChild('username')
  username!: ElementRef<HTMLInputElement>;

  @ViewChild('password')
  password!: ElementRef<HTMLInputElement>;

  isLoading = false;
  errorMessage = '';

  platform: string = '';

  constructor(private userService: UserService) {}

  onLogin(): void {
    this.errorMessage = '';
    this.isLoading = true;

    const username = this.username?.nativeElement?.value?.trim();
    let password = this.password?.nativeElement?.value?.trim();

    if (username !== 'GuestUser') {
      if (!username || !password) {
        this.errorMessage = 'Please enter both username and password';
        this.isLoading = false;
        return;
      }
    } else {
      password = '';
    }

    this.userService.loginUser(username, password).subscribe({
      next: (res) => {
        this.isLoading = false;
      },
      error: (err: AuthError) => {
        this.isLoading = false;

        if (err.code === 'UNAUTHORIZED') {
          alert('You do not have access to this platform.');
          window.location.href = 'https://houseofreddragon.com';
          return;
        }

        this.errorMessage = this.getErrorMessage(err.code);
      },
    });
  }

  private getErrorMessage(code: AuthErrorCode): string {
    const errorMessages: Record<AuthErrorCode, string> = {
      USER_NOT_FOUND: 'Invalid username or password',
      INVALID_USER_DATA: 'An error occurred during login. Please try again.',
      INVALID_CREDENTIALS: 'Please enter both username and password',
      SERVER_ERROR: 'Server error. Please try again later.',
      NETWORK_ERROR: 'Network error. Please check your connection.',
      UNAUTHORIZED: 'Invalid username or password',
      FORBIDDEN: 'Access denied',
    };
    return errorMessages[code] || 'An unexpected error occurred';
  }
}
