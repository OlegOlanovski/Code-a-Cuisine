import { inject, Injectable, signal } from '@angular/core';
import { onValue, push, ref, serverTimestamp, set } from 'firebase/database';
import { from, Observable, Subscriber, switchMap, throwError, timeout } from 'rxjs';
import { database } from '../firebase';
import {
  GenerateRecipeRequest,
  GenerateRecipeResponse,
  GenerationQueueRecord,
} from '../types/recipe-generation.types';
import { Recipe } from '../types/recipe.types';
import { FirebaseAuthService } from './firebase-auth.service';
import { QuotaService } from './quota.service';

const GENERATION_TIMEOUT_MS = 5 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class RecipeGeneratorService {
  private readonly firebaseAuth = inject(FirebaseAuthService);
  private readonly quotaService = inject(QuotaService);

  readonly results = signal<Recipe[]>([]);

  /**
   * Queues a recipe request and observes it until n8n returns a result.
   *
   * @param request - Ingredients and preferences used to generate recipes.
   * @returns The generated recipes and updated quota as an observable.
   */
  generate(request: GenerateRecipeRequest): Observable<GenerateRecipeResponse> {
    return from(this.createQueueRequest(request)).pipe(
      switchMap((requestId) => this.observeQueueRequest(requestId)),
      timeout({
        first: GENERATION_TIMEOUT_MS,
        with: () => throwError(() => this.createTimeoutError()),
      }),
    );
  }

  /**
   * Observes one Firebase queue record until it is completed or failed.
   *
   * @param requestId - Firebase ID of the queued generation request.
   * @returns An observable that emits the completed generation response.
   */
  private observeQueueRequest(requestId: string): Observable<GenerateRecipeResponse> {
    const requestRef = ref(database, `generationRequests/${requestId}`);

    return new Observable((subscriber) =>
      onValue(
        requestRef,
        (snapshot) => this.handleQueueRecord(snapshot.val(), subscriber),
        (error) => subscriber.error(error),
      ),
    );
  }

  /**
   * Routes a Firebase queue update to its success or error handler.
   *
   * @param record - Current value of the generation queue record.
   * @param subscriber - Observer waiting for the generation result.
   * @returns Nothing.
   */
  private handleQueueRecord(
    record: GenerationQueueRecord | null,
    subscriber: Subscriber<GenerateRecipeResponse>,
  ): void {
    if (record?.status === 'completed' && record.recipes) {
      this.completeRequest(record, subscriber);
    } else if (record?.status === 'failed') {
      this.failRequest(record, subscriber);
    }
  }

  /**
   * Emits a successful queue result and completes the observable.
   *
   * @param record - Completed Firebase generation record.
   * @param subscriber - Observer waiting for the generation result.
   * @returns Nothing.
   */
  private completeRequest(
    record: GenerationQueueRecord,
    subscriber: Subscriber<GenerateRecipeResponse>,
  ): void {
    subscriber.next({
      recipes: record.recipes ?? [],
      quota: record.quota ?? this.quotaService.createDefaultStatus(),
    });
    subscriber.complete();
  }

  /**
   * Reports a failed queue result to the observable.
   *
   * @param record - Failed Firebase generation record.
   * @param subscriber - Observer waiting for the generation result.
   * @returns Nothing.
   */
  private failRequest(
    record: GenerationQueueRecord,
    subscriber: Subscriber<GenerateRecipeResponse>,
  ): void {
    subscriber.error({
      error: {
        message:
          record.errorMessage ?? 'The recipe request could not be processed. Please try again.',
        quota: record.quota,
      },
    });
  }

  /**
   * Creates the error returned when n8n does not finish in time.
   *
   * @returns A user-facing timeout error payload.
   */
  private createTimeoutError(): { error: { message: string } } {
    return {
      error: {
        message:
          'Recipe generation is taking longer than expected. Please make sure the local n8n workflow is running and try again.',
      },
    };
  }

  /**
   * Creates a pending queue item owned by the current anonymous Firebase user.
   *
   * @param request - Ingredients and preferences sent to the n8n workflow.
   * @returns The Firebase ID assigned to the queue item.
   * @throws When Firebase cannot create a queue ID.
   */
  private async createQueueRequest(request: GenerateRecipeRequest): Promise<string> {
    const user = await this.firebaseAuth.getCurrentUser();
    return this.saveQueueRequest(user.uid, request);
  }

  /**
   * Writes a pending generation request to Firebase.
   *
   * @param ownerId - Firebase ID of the anonymous request owner.
   * @param request - Ingredients and preferences sent to n8n.
   * @returns The Firebase ID assigned to the queue item.
   * @throws When Firebase cannot create a queue ID.
   */
  private async saveQueueRequest(ownerId: string, request: GenerateRecipeRequest): Promise<string> {
    const queueRef = push(ref(database, 'generationRequests'));
    if (!queueRef.key) {
      throw new Error('Firebase did not create a recipe request ID.');
    }
    await set(queueRef, {
      ownerId,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      payload: request,
    });
    return queueRef.key;
  }
}
