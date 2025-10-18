import { Request, Reply } from './types';
import { Session } from './Session';

export interface App {
  handle(req: Request, session: Session): Promise<Reply>;
}
