import type { Request, Response } from 'express';
import type { UserService } from './user.service';
import { createUserBodySchema } from './user.validation';

export class UserController {
  constructor(private readonly userService: UserService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const body = createUserBodySchema.parse(req.body);
    const user = await this.userService.createUser(body);
    res.status(201).json({ data: user });
  };
}
