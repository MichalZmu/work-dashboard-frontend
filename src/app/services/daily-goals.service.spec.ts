import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { DailyGoalsService } from './daily-goals.service';

describe('DailyGoalsService', () => {
  let service: DailyGoalsService;
  let http: HttpTestingController;
  let token: string | null;
  const list = (request: { url: string; method: string }) =>
    request.method === 'GET' && request.url.endsWith('/api/habitica/daily-goals');
  const answer = (goals: unknown[], habiticaUserId = 'account') =>
    http.expectOne(list).flush({ habiticaUserId, week: null, goals });

  beforeEach(() => {
    token = 'first';
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => token } },
      ],
    });
    service = TestBed.inject(DailyGoalsService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('loads goals and marks counts as unknown when a later read fails', () => {
    service.load();
    expect(service.loading()).toBeTrue();
    answer([{ taskId: 'a', minimum: 3, done: 2 }]);
    expect(service.loading()).toBeFalse();
    expect(service.accountId()).toBe('account');
    expect(service.goals().get('a')).toEqual({ minimum: 3, done: 2 });

    service.load();
    expect(service.goals().get('a')?.done).toBe(2);
    http.expectOne(list).flush(null, { status: 500, statusText: 'Error' });
    expect(service.failed()).toBeTrue();
    expect(service.goals().get('a')).toEqual({ minimum: 3, done: null });
  });

  it('replaces an unfinished read and forgets goals of the previous account', () => {
    service.load();
    const stale = http.expectOne(list);
    service.load();
    expect(stale.cancelled).toBeTrue();
    expect(service.loading()).toBeTrue();
    answer([{ taskId: 'a', minimum: 3, done: 2 }]);

    token = 'second';
    service.load();
    expect(service.goals().size).toBe(0);
    expect(service.accountId()).toBeNull();
    const second = http.expectOne(list);
    expect(second.request.headers.get('Authorization')).toBe('Bearer second');
    token = null;
    service.load();
    expect(second.cancelled).toBeTrue();
    expect(service.loading()).toBeFalse();
  });

  it('saves and removes a minimum for the loaded account, then reads progress again', () => {
    service.load();
    answer([{ taskId: 'a', minimum: 4, done: 2 }]);
    service.save('a', 2).subscribe();
    let request = http.expectOne((r) => r.method === 'PUT');
    expect(request.request.url).toContain('/daily-goals/a');
    expect(request.request.body).toEqual({ habiticaUserId: 'account', minimum: 2 });
    request.flush({});
    expect(service.goals().get('a')).toEqual({ minimum: 2, done: 2 });
    answer([{ taskId: 'a', minimum: 2, done: 2 }]);

    service.save('b', 1).subscribe();
    http.expectOne((r) => r.method === 'PUT').flush({});
    expect(service.goals().get('b')).toEqual({ minimum: 1, done: null });
    answer([{ taskId: 'a', minimum: 2, done: 2 }]);

    service.remove('a').subscribe();
    request = http.expectOne((r) => r.method === 'DELETE');
    expect(request.request.body).toEqual({ habiticaUserId: 'account' });
    request.flush({});
    expect(service.goals().has('a')).toBeFalse();
    answer([]);
  });

  it('ignores a save confirmed after the account was reset', () => {
    service.save('a', 2).subscribe();
    service.reset();
    http.expectOne((r) => r.method === 'PUT').flush({});
    expect(service.goals().size).toBe(0);
    http.expectNone(list);
  });

  it('reads the number of due days', () => {
    let days: number | null = null;
    service.dueDays('a/b').subscribe((value) => (days = value));
    http.expectOne((r) => r.url.endsWith('/daily-goals/a%2Fb/schedule')).flush({ dueDays: 3 });
    expect(days as number | null).toBe(3);
  });
});
