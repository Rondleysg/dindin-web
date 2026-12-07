export interface IUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

/** A resposta de `/auth/login` e `/auth/refresh`. O refresh token fica no cookie. */
export interface IAuthResponse {
  readonly user: IUser;
  readonly accessToken: string;
  readonly expiresInSeconds: number;
}
