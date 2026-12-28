import { HttpBackend, provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { DailyGoalsService } from '../services/daily-goals.service';
import { HabticiaTasksService } from '../services/habitica-tasks.service';
import { DemoAuthService } from './demo-auth.service';
import { DemoBoardStore } from './demo-board.store';
import { DemoFocusHandler } from './demo-focus-handler';
import { DemoFocusStore } from './demo-focus.store';
import { DemoHabiticaHandler } from './demo-habitica-handler';
import { DemoHabiticaStore } from './demo-habitica.store';
import { DemoHttpBackend } from './demo-http-backend';
import { DemoRoutinesHandler } from './demo-routines-handler';
import { DemoRoutinesStore } from './demo-routines.store';

describe('Demo weekly goals', () => {
  const root = 'http://demo/api/habitica/daily-goals';
  let service: DailyGoalsService;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        { provide: AuthService, useClass: DemoAuthService },
        DemoBoardStore,
        DemoHabiticaStore,
        DemoHabiticaHandler,
        DemoRoutinesStore,
        DemoRoutinesHandler,
        DemoFocusStore,
        DemoFocusHandler,
        { provide: HttpBackend, useClass: DemoHttpBackend },
      ],
    });
    service = TestBed.inject(DailyGoalsService);
  });
  const settled = async (check: () => boolean) => {
    for (let i = 0; i < 100 && !check(); i++)
      await new Promise((resolve) => setTimeout(resolve, 5));
    expect(check()).toBeTrue();
  };

  it('counts completions and edits goals through the real services and demo transport', async () => {
    const [plan, rest] = TestBed.inject(DemoHabiticaStore).tasks.filter((t) => t.type === 'daily');
    service.load();
    await settled(() => service.goals().size === 2);
    expect(service.goals().get(plan.id)).toEqual({ minimum: 3, done: 1 });
    expect(service.goals().get(rest.id)).toEqual({ minimum: 2, done: 2 });
    await firstValueFrom(TestBed.inject(HabticiaTasksService).completeTask(plan.id));
    service.load();
    await settled(() => service.goals().get(plan.id)?.done === 2);
    await firstValueFrom(service.save(plan.id, 2));
    await settled(() => !service.loading());
    expect(service.goals().get(plan.id)).toEqual({ minimum: 2, done: 2 });
    expect(await firstValueFrom(service.dueDays(plan.id))).toBe(7);
    await firstValueFrom(service.remove(plan.id));
    await settled(() => !service.loading());
    expect(service.goals().has(plan.id)).toBeFalse();
  });

  it('rejects unsupported requests', () => {
    const handler = TestBed.inject(DemoHabiticaHandler);
    const tasks = TestBed.inject(DemoHabiticaStore).tasks;
    const send =
      (method: string, path: string, body: unknown = null) =>
      () =>
        handler.handle(
          { method, body, url: root + path } as any,
          `/api/habitica/daily-goals${path}`,
          new URLSearchParams(),
        );
    expect(send('POST', '')).toThrow();
    expect(send('PUT', `/${tasks[0].id}`, { minimum: 1 })).toThrow();
    expect(send('PUT', '/missing', { minimum: 1 })).toThrow();
    const id = `/${tasks[2].id}`;
    for (const minimum of [0, 8, 1.5, '2']) expect(send('PUT', id, { minimum })).toThrow();
    expect(send('PUT', id)).toThrow();
    expect(send('POST', id, { minimum: 2 })).toThrow();
    expect(send('PUT', `${id}/schedule`, { minimum: 2 })).toThrow();
  });
});
