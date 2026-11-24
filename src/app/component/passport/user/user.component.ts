import {
  Component,
  OnInit,
  Input,
  Output,
  ViewChild,
  ElementRef,
  EventEmitter,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { of, switchMap, take } from 'rxjs';

import { UserService } from '../../../service/user.service';
import { PhoneComponent } from '../../utility/phone/phone.component';
import { User, UserExtended, BLANK_USER } from '../../../types/user.types';

import { environment } from 'src/app/environments/environment';

const FALLBACK_AVATAR = '/public/icons/user.svg';

const REQUIRED = ['Username', 'FirstName', 'LastName'] as const;

@Component({
  selector: 'app-component-user',
  imports: [FormsModule, PhoneComponent],
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss'],
})
export class UserComponent implements OnInit {
  currentUser: UserExtended = structuredClone(BLANK_USER);

  avatarFile: File | null = null;
  avatarURL = FALLBACK_AVATAR;
  status = '';

  @Input() isNew = false;
  @Output() notify = new EventEmitter<void>();
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  UserBio = '';
  Username = '';
  FirstName = '';
  LastName = '';
  AddressOne = '';
  AddressTwo = '';
  City = '';
  Region = '';
  Post = '';
  Country = '';
  EMail = '';
  Cellphone = '';
  DateOfBirth = '';
  Password = '';
  ReEnter = '';

  userBioPlaceholder = 'User Bio';
  usernamePlaceholder = 'Username';
  firstNamePlaceholder = 'First Name';
  lastNamePlaceholder = 'Last Name';
  addressOnePlaceholder = 'Address One';
  addressTwoPlaceholder = 'Address Two';
  cityPlaceholder = 'City';
  regionPlaceholder = 'Region (State/Province)';
  postPlaceholder = 'Post';
  countryPlaceholder = 'Country';
  emailPlaceholder = 'EMail';
  dateOfBirthPlaceholder = 'Date of Birth';
  passwordPlaceholder = 'New Password';
  reenterPlaceholder = 'Re-Enter Password';

  private readonly validators: Record<string, (value: string) => string | null> = {
    UserBio: (v) =>
      v && !/^[a-zA-Z0-9 .,!?'"()&%:;_\-\n\r]+$/.test(v) ? 'Must follow standard pattern.' : null,
    Username: (v) =>
      !v
        ? 'Username is required'
        : v.length < 3
          ? 'At least 3 characters'
          : !/^[a-zA-Z0-9]+$/.test(v)
            ? 'Must follow standard Username pattern a-zA-Z0-9.'
            : null,
    FirstName: (v) =>
      !v
        ? 'First Name is required'
        : !/^[a-zA-Z-]+$/.test(v)
          ? 'Must follow standard pattern a-z A-Z.'
          : null,
    LastName: (v) =>
      !v
        ? 'Last Name is required'
        : !/^[a-zA-Z-]+$/.test(v)
          ? 'Must follow standard pattern a-z A-Z.'
          : null,
    AddressOne: (v) => (v && !/^[a-zA-Z0-9-. ]+$/.test(v) ? 'Must follow standard pattern.' : null),
    AddressTwo: (v) => (v && !/^[a-zA-Z0-9-. ]+$/.test(v) ? 'Must follow standard pattern.' : null),
    City: (v) => (v && !/^[a-zA-Z- ]+$/.test(v) ? 'Must follow standard pattern.' : null),
    Region: (v) => (v && !/^[a-zA-Z- ]+$/.test(v) ? 'Must follow standard pattern.' : null),
    Post: (v) => (v && !/^[a-zA-Z0-9 ]+$/.test(v) ? 'Must follow standard pattern.' : null),
    Country: (v) => (v && !/^[a-zA-Z -]+$/.test(v) ? 'Must follow standard pattern.' : null),
    EMail: (v) =>
      v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Must follow standard pattern.' : null,
    Password: (v) =>
      v && !/^((?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,30})$/.test(v)
        ? '8-30, upper, lower, digit.'
        : null,
    ReEnter: (v) => (v && v !== this.Password ? 'Passwords do not match' : null),
  };

  private readonly placeholderMap: Record<string, string> = {
    UserBio: 'userBioPlaceholder',
    Username: 'usernamePlaceholder',
    FirstName: 'firstNamePlaceholder',
    LastName: 'lastNamePlaceholder',
    AddressOne: 'addressOnePlaceholder',
    AddressTwo: 'addressTwoPlaceholder',
    City: 'cityPlaceholder',
    Region: 'regionPlaceholder',
    Post: 'postPlaceholder',
    Country: 'countryPlaceholder',
    EMail: 'emailPlaceholder',
    Password: 'passwordPlaceholder',
    ReEnter: 'reenterPlaceholder',
  };

  constructor(private userService: UserService) {}

  get isGuest(): boolean {
    return !this.currentUser.ID || this.currentUser.Username === 'GuestUser';
  }

  ngOnInit(): void {
    if (this.isNew) {
      this.fill(BLANK_USER);
      return;
    }
    this.userService.currentUser$.pipe(take(1)).subscribe((user) => this.fill(user ?? BLANK_USER));
  }

  private fill(user: UserExtended): void {
    this.currentUser = structuredClone(user);
    this.UserBio = user.UserBio ?? '';
    this.Username = user.Username ?? '';
    this.FirstName = user.FirstName ?? '';
    this.LastName = user.LastName ?? '';
    this.AddressOne = user.AddressOne ?? '';
    this.AddressTwo = user.AddressTwo ?? '';
    this.City = user.City ?? '';
    this.Region = user.Region ?? '';
    this.Post = user.Post ?? '';
    this.Country = user.Country ?? '';
    this.EMail = user.EMail ?? '';
    this.Cellphone = user.Cellphone ?? '';
    this.DateOfBirth = user.DateOfBirth ? String(user.DateOfBirth).slice(0, 10) : '';
    this.Password = '';
    this.ReEnter = '';
    this.avatarURL = user.Avatar
      ? `${environment.endpoints.authorize.public}/${user.Avatar}`
      : FALLBACK_AVATAR;
  }

  onBlur(event: FocusEvent): void {
    const field = (event.target as HTMLElement).id;

    if (field === 'DateOfBirth') {
      this.handleDateOfBirthBlur();
      return;
    }

    const validator = this.validators[field];
    const placeholder = this.placeholderMap[field];
    if (!validator || !placeholder) return;

    const error = validator((this as any)[field]);
    if (error) {
      (this as any)[field] = '';
      (this as any)[placeholder] = error;
    }
  }

  private handleDateOfBirthBlur(): void {
    const value = this.DateOfBirth;
    if (!value) {
      this.dateOfBirthPlaceholder = 'Date of Birth (empty)';
    } else if (!/^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) {
      this.DateOfBirth = '';
      this.dateOfBirthPlaceholder = 'Invalid date format';
    }
  }

  onUpdate(): void {
    if (this.isGuest && !this.isNew) { this.status = 'Guest account cannot be edited'; return; }
    if (this.isNew && !this.Password) { this.passwordPlaceholder = 'Password is required'; return; }
    
    const missing = REQUIRED.filter((f) => !this[f]);
    if (missing.length) {
      this.status = `Required: ${missing.join(', ')}`;
      return;
    }

    if (this.Password !== this.ReEnter) {
      this.ReEnter = '';
      this.reenterPlaceholder = 'Passwords do not match';
      return;
    }

    const changes: Partial<User> = {
      UserBio: this.UserBio,
      Username: this.Username,
      FirstName: this.FirstName,
      LastName: this.LastName,
      AddressOne: this.AddressOne,
      AddressTwo: this.AddressTwo,
      City: this.City,
      Region: this.Region,
      Post: this.Post,
      Country: this.Country,
      EMail: this.EMail,
      Cellphone: this.Cellphone,
      DateOfBirth: this.DateOfBirth,
    };
    if (this.Password) changes.Password = this.Password;

    const avatar$ = this.avatarFile
      ? this.userService.uploadAvatar(this.avatarFile)
      : of({ filename: this.currentUser.Avatar });

    this.status = 'Saving...';
    avatar$.pipe(
      switchMap(({ filename }) => this.isNew
        ? this.userService.createUser({ ...changes, Avatar: filename })
        : this.userService.updateUser(this.currentUser.ID, { ...changes, Avatar: filename })),
    ).subscribe({
        next: (user) => {
          this.userService.setCurrentUser(user);
          this.avatarFile = null;
          this.fill(user);
          this.status = 'Saved';
        },
        error: (err) => (this.status = err?.error?.message ?? 'Update failed'),
      });
  }

  onDelete(): void {
    this.notify.emit();
  }

  onFileSelectTriggered(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    if (!file.type.match(/image\/(jpeg|png|webp)/)) {
      this.status = 'Invalid file type';
      return;
    }
    this.avatarFile = file;
    const reader = new FileReader();
    reader.onload = () => (this.avatarURL = reader.result as string);
    reader.readAsDataURL(file);
  }
}
