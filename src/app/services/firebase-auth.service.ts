import { Injectable } from '@angular/core';
import { signInAnonymously, User } from 'firebase/auth';
import { auth } from '../firebase';

@Injectable({ providedIn: 'root' })
export class FirebaseAuthService {
  /**
   * Returns the active Firebase user or signs in anonymously.
   *
   * @returns The authenticated anonymous Firebase user.
   */
  async getCurrentUser(): Promise<User> {
    if (auth.currentUser) {
      return auth.currentUser;
    }

    return (await signInAnonymously(auth)).user;
  }
}
