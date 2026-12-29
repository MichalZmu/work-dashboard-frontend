import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, map, Observable, Subscription, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { DailyGoal, DailyGoalsResponse } from '../models/habitica.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class DailyGoalsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/api/habitica/daily-goals`;
  private readonly state = signal<ReadonlyMap<string, DailyGoal>>(new Map());
  private token: string | null = null;
  private request?: Subscription;
  private epoch = 0;

  readonly goals = this.state.asReadonly();
  readonly accountId = signal<string | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);

  /** Forgets everything read for the previous app or Habitica account. */
  reset() {
    this.epoch++;
    this.request?.unsubscribe();
    this.state.set(new Map());
    this.accountId.set(null);
    this.failed.set(false);
  }

  load() {
    const token = this.auth.getToken();
    if (token !== this.token) this.reset();
    this.token = token;
    this.request?.unsubscribe();
    if (!token) return;
    this.loading.set(true);
    this.failed.set(false);
    this.request = this.http
      .get<DailyGoalsResponse>(this.url, { headers: this.headers() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ habiticaUserId, goals }) => {
          this.accountId.set(habiticaUserId);
          this.state.set(
            new Map(goals.map(({ taskId, minimum, done }) => [taskId, { minimum, done }])),
          );
        },
        error: () => {
          this.failed.set(true);
          // An outdated count would look confirmed, so only the minimum stays visible.
          this.state.update(
            (goals) => new Map([...goals].map(([id, goal]) => [id, { ...goal, done: null }])),
          );
        },
      });
  }

  save(taskId: string, minimum: number): Observable<void> {
    return this.change(
      this.http.put(
        this.taskUrl(taskId),
        { habiticaUserId: this.accountId(), minimum },
        { headers: this.headers() },
      ),
      (goals) => goals.set(taskId, { minimum, done: goals.get(taskId)?.done ?? null }),
    );
  }

  remove(taskId: string): Observable<void> {
    return this.change(
      this.http.delete(this.taskUrl(taskId), {
        headers: this.headers(),
        body: { habiticaUserId: this.accountId() },
      }),
      (goals) => goals.delete(taskId),
    );
  }

  dueDays(taskId: string): Observable<number | null> {
    return this.http
      .get<{ dueDays: number | null }>(`${this.taskUrl(taskId)}/schedule`, {
        headers: this.headers(),
      })
      .pipe(map(({ dueDays }) => dueDays));
  }

  private change(request: Observable<unknown>, apply: (goals: Map<string, DailyGoal>) => unknown) {
    const epoch = this.epoch;
    return request.pipe(
      tap(() => {
        if (epoch !== this.epoch) return;
        this.state.update((current) => {
          const goals = new Map(current);
          apply(goals);
          return goals;
        });
        this.load();
      }),
      map(() => undefined),
    );
  }

  private taskUrl(taskId: string) {
    return `${this.url}/${encodeURIComponent(taskId)}`;
  }

  private headers() {
    return { Authorization: `Bearer ${this.auth.getToken()}` };
  }
}
