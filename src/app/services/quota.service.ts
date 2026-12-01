import { inject, Injectable, signal } from '@angular/core';
import { get, ref } from 'firebase/database';
import { from, Observable } from 'rxjs';
import { database } from '../firebase';
import { DailyQuota, QuotaStatus } from '../types/recipe-generation.types';
import { FirebaseAuthService } from './firebase-auth.service';

const RECIPES_PER_REQUEST = 3;
const PER_DEMO_LIMIT = 9;
const SYSTEM_LIMIT = 12;

@Injectable({ providedIn: 'root' })
export class QuotaService {
  private readonly firebaseAuth = inject(FirebaseAuthService);

  readonly status = signal<QuotaStatus | null>(null);

  /**
   * Loads the current quota as an observable.
   *
   * @returns The shared demonstration quota status.
   */
  getStatus(): Observable<QuotaStatus> {
    return from(this.loadStatus());
  }

  /**
   * Creates the fallback quota used when a completed queue record has no quota data.
   *
   * @returns A quota status with the full per-user allowance available.
   */
  createDefaultStatus(): QuotaStatus {
    return this.buildStatus(this.getBerlinDate(), {}, '');
  }

  /**
   * Reads the current user's quota counters from Firebase.
   *
   * @returns The calculated quota status for the current day.
   */
  private async loadStatus(): Promise<QuotaStatus> {
    const user = await this.firebaseAuth.getCurrentUser();
    const date = this.getBerlinDate();
    const snapshot = await get(ref(database, `quota/${date}/byIp`));
    const dailyQuota = (snapshot.val() ?? {}) as DailyQuota;

    return this.buildStatus(date, dailyQuota, this.createQuotaId(user.uid));
  }

  /**
   * Calculates a quota status from Firebase counters.
   *
   * @param date - Berlin calendar date represented by the counters.
   * @param dailyQuota - Quota counters keyed by synthetic user identifiers.
   * @param quotaId - Identifier belonging to the current anonymous user.
   * @returns The calculated availability and user-facing quota message.
   */
  private buildStatus(date: string, dailyQuota: DailyQuota, quotaId: string): QuotaStatus {
    const totalUsed = Object.values(dailyQuota).reduce(
      (total, entry) => total + (Number(entry.count) || 0),
      0,
    );
    const ipUsed = Number(dailyQuota[quotaId]?.count) || 0;
    const remainingRecipes = Math.max(
      0,
      Math.min(PER_DEMO_LIMIT - ipUsed, SYSTEM_LIMIT - totalUsed),
    );
    const canGenerate = remainingRecipes >= RECIPES_PER_REQUEST;

    return {
      date,
      perIpLimit: PER_DEMO_LIMIT,
      systemLimit: SYSTEM_LIMIT,
      ipUsed,
      totalUsed,
      remainingRecipes,
      canGenerate,
      message: this.createMessage(remainingRecipes, canGenerate),
    };
  }

  /**
   * Builds the user-facing availability message.
   *
   * @param remainingRecipes - Number of recipes still available today.
   * @param canGenerate - Whether another complete request can be generated.
   * @returns A message describing the current quota state.
   */
  private createMessage(remainingRecipes: number, canGenerate: boolean): string {
    return canGenerate
      ? `${remainingRecipes} recipes are available for the shared demo today.`
      : 'The shared daily demo limit has been reached. Please try again tomorrow.';
  }

  /**
   * Creates the deterministic identifier shared with the n8n quota workflow.
   *
   * @param ownerId - Firebase anonymous-user ID.
   * @returns An IPv6-shaped identifier used as the user's quota key.
   */
  private createQuotaId(ownerId: string): string {
    let hash = 2166136261;
    const groups = ['fd00'];

    for (let groupIndex = 0; groupIndex < 7; groupIndex += 1) {
      let value = 0;

      for (const character of ownerId) {
        hash ^= character.charCodeAt(0) + groupIndex;
        hash = Math.imul(hash, 16777619) >>> 0;
        value = (value + hash) >>> 0;
      }

      groups.push((value & 0xffff).toString(16));
    }

    return groups.join(':');
  }

  /**
   * Resolves the current calendar date in Europe/Berlin.
   *
   * @returns The current date in `YYYY-MM-DD` format.
   */
  private getBerlinDate(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

    return `${values['year']}-${values['month']}-${values['day']}`;
  }
}
