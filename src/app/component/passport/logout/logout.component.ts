import { Component } from '@angular/core';

import { UserService } from 'src/app/service/user.service';
import { Reset } from 'src/app/service/appStateReset/app.state.reset.service';

@Component({
  selector: 'app-component-logout',
  imports: [],
  templateUrl: './logout.component.html',
  styleUrl: './logout.component.scss',
})
export class LogoutComponent {
  constructor(
    private reset: Reset,
    private userService: UserService,
  ) {}

  onReturn(): void {}

  onLogout(): void {
    this.userService.clearCurrentUser();
    this.userService.loginUser('GuestUser', '').subscribe();
    this.reset.reset();
    setTimeout(() => (window.location.href = '/'), 150);
  }
}
