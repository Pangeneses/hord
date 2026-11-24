import { Component, OnInit, Output, EventEmitter, ViewChild, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, map, skip } from 'rxjs';

import { UserService } from 'src/app/service/user.service';

import { BlinkDirective } from 'src/app/directive/blink.directive';

import { ContactComponent } from '../contact/contact.component';
import { LoginComponent } from '../login/login.component';
import { LogoutComponent } from '../logout/logout.component';
import { UserComponent } from '../user/user.component';

export enum PassportForm {
  Login = 'LOGIN',
  User = 'USER',
  Wallet = 'WALLET',
  Settings = 'SETTINGS',
  Contact = 'CONTACT',
  Logout = 'LOGOUT',
}

interface PassportTab {
  form: PassportForm;
  icon: string;
  alt: string;
  visible: () => boolean;
}

@Component({
  selector: 'app-component-passport',
  imports: [ContactComponent, LoginComponent, LogoutComponent, UserComponent, BlinkDirective],
  templateUrl: './passport.component.html',
  styleUrl: './passport.component.scss',
})
export class PassportComponent implements OnInit {
  PassportForm = PassportForm;

  passportForm = PassportForm.Contact;

  creating = false;

  @Output() notify = new EventEmitter<void>();

  @ViewChild('formUser') formUser?: UserComponent;

  readonly tabs: PassportTab[] = [
    {
      form: PassportForm.Contact,
      icon: '/public/icons/mail.svg',
      alt: 'Contact',
      visible: () => true,
    },
    {
      form: PassportForm.Login,
      icon: '/public/icons/log-in.svg',
      alt: 'Login',
      visible: () => this.isGuest,
    },
    {
      form: PassportForm.User,
      icon: '/public/icons/user.svg',
      alt: 'Profile',
      visible: () => !this.isGuest,
    },
    {
      form: PassportForm.Logout,
      icon: '/public/icons/log-out.svg',
      alt: 'Logout',
      visible: () => !this.isGuest,
    },
  ];

  constructor(
    private userService: UserService,
    private destroyRef: DestroyRef,
  ) {}

  get isGuest(): boolean {
    const user = this.userService.getCurrentUser();
    return !user?.ID || user.Username === 'GuestUser';
  }

  get visibleTabs(): PassportTab[] {
    if (this.creating) return this.tabs.filter((tab) => tab.form === PassportForm.User);
    return this.tabs.filter((tab) => tab.visible());
  }

  ngOnInit(): void {
    this.passportForm = this.visibleTabs[0]?.form ?? PassportForm.Contact;

    this.userService.currentUser$
      .pipe(
        map((user) => user?.ID ?? ''),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.creating = false;
        this.passportForm = this.isGuest ? PassportForm.Login : PassportForm.User;
      });
  }

  onTab(form: PassportForm): void {
    this.passportForm = form;
  }

  onCancelNew(): void {
    this.creating = false;
    this.passportForm = PassportForm.Login;
  }

  onNewUser(): void {
    this.creating = true;
    this.passportForm = PassportForm.User;
  }

  onSave(): void {
    this.formUser?.onUpdate();
  }

  onExit(): void {
    this.notify.emit();
  }
}
