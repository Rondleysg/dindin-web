export interface IUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

/** O primeiro acesso: o que a tela pede para criar a única conta. */
export interface ISetupInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

/** A resposta de `/auth/login`, `/auth/setup` e `/auth/refresh`. O refresh token fica no cookie. */
export interface IAuthResponse {
  readonly user: IUser;
  readonly accessToken: string;
  readonly expiresInSeconds: number;
}
