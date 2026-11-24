import { RoleEnum } from './enum.types';

export interface User {
  Avatar: string;
  UserBio: string;
  Username: string;
  FirstName: string;
  LastName: string;
  AddressOne: string;
  AddressTwo: string;
  City: string;
  Region: string;
  Post: string;
  Country: string;
  EMail: string;
  Cellphone: string;
  CellphoneRegion?: string;
  DateOfBirth: string;
  Password?: string;
  ReEnter?: string;
}

export interface UserExtended extends User {
  ID: string;
  Role: RoleEnum;
  CreatedDate?: string;
  UpdatedDate?: string;
  token?: string;
}

export interface UsersResponse {
  Users: User[];
}

export const BLANK_USER: UserExtended = {
  ID: '',
  Username: '',
  FirstName: '',
  LastName: '',
  UserBio: '',
  Avatar: '',
  AddressOne: '',
  AddressTwo: '',
  City: '',
  Region: '',
  Post: '',
  Country: '',
  EMail: '',
  Cellphone: '',
  DateOfBirth: '',
  Password: '',
  Role: RoleEnum.Guest,
  CreatedDate: '',
};

export interface ListedUser {
  ListedUserID: string;
  ListedUsername: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: UserExtended;
  message?: string;
}

export type AuthErrorCode = 
  | 'INVALID_CREDENTIALS'
  | 'USER_NOT_FOUND'
  | 'INVALID_USER_DATA'
  | 'SERVER_ERROR'
  | 'NETWORK_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN';

export interface AuthError extends Error {
  success: false;
  code: AuthErrorCode;
  message: string;
}
