import { User } from './user';

export interface Service {
  execute(): void;
}

export class BaseService {
  public log(): void {}
}

export class UserService extends BaseService implements Service {
  public execute(): void {
    const u = new User();
    this.log();
  }
}

export function createService(): UserService {
  return new UserService();
}
