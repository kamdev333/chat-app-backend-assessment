import { ConflictError, NotFoundError } from '../../common/errors';
import { isUniqueViolation } from '../../common/pgErrors';
import type { UserRepository } from './user.repository';
import type { User } from './user.types';

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async createUser(input: { name: string; email: string }): Promise<User> {
    try {
      return await this.userRepository.create(input.name, input.email);
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictError('Email is already registered');
      throw err;
    }
  }

  /** Throws NotFoundError unless every id belongs to an existing user. */
  async assertUsersExist(userIds: string[]): Promise<void> {
    const unique = [...new Set(userIds)];
    const found = await this.userRepository.countByIds(unique);
    if (found !== unique.length) throw new NotFoundError('One or more users do not exist');
  }
}
