# Tygodniowe minimum i progress bary Daily — plan

**Status:** w realizacji; T1 jest bramką wdrożenia  
**Data:** 2026-12-28  
**Wymagania:** [progress-bary-daily.md](../refinements/progress-bary-daily.md) (doprecyzowany)

## Cel i zakres

Użytkownik ustawia w szczegółach Daily tygodniowe minimum (1–7) i widzi w zakładce Daily
pasek „wykonane z minimum”. Liczą się wykonania z aplikacji i z Habitiki.

Zmiany obejmują frontend `task-manager-notion-frontend/fe-angular-22` oraz backend
`task-manager-notion`. Poza zakresem: pasek zbiorczy, widok Dzisiaj, Dashboard, historia
poprzednich tygodni, powiadomienia, edycja Daily w Habitice i nowy motyw ciemny.

Pełne reguły R1–R20 i kryteria US1–US3 są w dokumencie wymagań. Najważniejsze dla wykonawcy:

- tydzień poniedziałek–niedziela według strefy i godziny początku dnia z Habitiki,
- najwyżej jedno wykonanie dziennie,
- kolory: poniżej 50% czerwony, od 50% pomarańczowy, od 100% zielony z ikoną,
- minimum zapisane dla pary właściciel + konto Habitica,
- nieznana liczba wykonań to „brak danych”, nigdy 0.

## Weryfikacja historii w API Habitiki

**Wniosek: wykonalne.** Sprawdzono kod gałęzi `develop` Habitiki 2026-12-28.
Nie wykonano zapytania na rzeczywistym koncie; robi to T1.

| Ustalenie | Źródło | Wpływ |
| --- | --- | --- |
| `GET /tasks/user?type=dailys` domyślnie zwraca `history` | [tasks.js](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js), [getTasks](https://github.com/HabitRPG/habitica/blob/develop/website/server/libs/tasks/index.js) | Historia przychodzi już w używanym zapytaniu; backend ją dziś pomija |
| Wykonanie dodaje wpis `{ date, value, isDue, completed: true }`, z `date` w milisekundach | [scoreTask.js](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js) | Można policzyć wykonania z dni |
| Cofnięcie usuwa ostatni wpis | jw. | R9 działa bez własnej ewidencji |
| Rozpoczęcie dnia dopisuje `completed: false` dla niewykonanych Daily | [cron.js](https://github.com/HabitRPG/habitica/blob/develop/website/server/libs/cron.js) | Liczyć wyłącznie `completed === true` |
| Historia jest kompresowana dopiero po 60 dniach | [preening.js](https://github.com/HabitRPG/habitica/blob/develop/website/server/libs/preening.js) | Bieżący tydzień jest kompletny |
| Wykonanie za wczoraj dostaje dzisiejszą datę; dopiero potem rusza nowy dzień | scoreTask.js, [yesterdailyModal.vue](https://github.com/HabitRPG/habitica/blob/develop/website/client/src/components/tasks/yesterdailyModal.vue) | Sama data nie wystarcza, stąd R20 |
| Rozpoczęcie dnia dopisuje wpis z czasem do `user.history.exp` | cron.js | Pozwala odróżnić wykonanie za wczoraj |
| Daily grupowe nie dostają wpisu wykonania w tej ścieżce | scoreTask.js | Nie da się policzyć postępu, zob. Z3 |
| Parametr `dueDate` przelicza `isDue` i do 6 kolejnych terminów `nextDue` | [utils.js](https://github.com/HabitRPG/habitica/blob/develop/website/server/libs/tasks/utils.js) | Zapytanie z datą poniedziałku daje harmonogram tygodnia dla R5 |

### Reguła liczenia

1. Weź wpisy z `completed === true` i przypisz każdy do dnia Habitiki `D`.
2. Jeśli tego samego dnia `D`, po czasie wpisu, rozpoczęto nowy dzień, przypisz wpis do `D-1`.
3. Odrzuć wpisy spoza bieżącego tygodnia dopiero po kroku 2.
4. Policz różne dni.

Pobierany zakres musi obejmować także poniedziałek po niedzieli, bo decyduje o jej wpisach.

## Założenia i ustalenia dotyczące projektu

- **Z1:** Backend ma wzorzec odczytu historii, dnia Habitiki i kontroli zmiany konta
  w `services/routines-habitica.ts` (`habiticaDay`, `validProfile`). Należy współdzielić
  logikę dnia, a nie ją kopiować. Wpisy Daily mają `completed`, a nie `scoredUp`.
- **Z2:** Wzorzec danych dla pary właściciel + konto to `models/Routine.ts`.
- **Z3:** Dla nieobsługiwanych Daily grupowych (`unsupportedGroupTask`) nie można ustawić
  minimum; szczegóły podają powód.
- **Z4:** Frontend ma obecnie tylko motyw jasny (`color-scheme: light` w `src/styles.scss`).
  Pasek korzysta z tokenów kolorów, a część US2-AC6 o trybie ciemnym można odebrać dopiero,
  gdy taki motyw powstanie. Ta funkcja go nie dodaje.
- **Z5:** Zakładka Daily i widok Dzisiaj używają tego samego `app-task-list`.
  Pasek musi być włączany jawnie, aby nie pojawił się w widoku Dzisiaj.
- **Z6:** Tryb demo ma własny pamięciowy transport HTTP, więc nowe endpointy wymagają w nim
  obsługi ([wniosek W5](prezentacja-projektu-i-demo.md#wniosek-w5)).
- **Z7:** Daty historii są liczbami ([wniosek W1](rutyny-habitica.md#wniosek-w1)),
  a zadanie grupowe rozpoznaje `group.id`, nie samo `group`
  ([wniosek W2](rutyny-wielokrotny-wybor.md#wniosek-w2)).

## Proponowany kontrakt

| Endpoint | Zachowanie |
| --- | --- |
| `GET /api/habitica/daily-goals` | `{ habiticaUserId, week: { startsAt, endsAt }, goals: [{ taskId, minimum, done }] }`; `done: null` oznacza brak danych |
| `PUT /api/habitica/daily-goals/:taskId` | `{ habiticaUserId, minimum }`; liczba całkowita 1–7 |
| `DELETE /api/habitica/daily-goals/:taskId` | `{ habiticaUserId }`; ponowienie jest bezpieczne |
| `GET /api/habitica/daily-goals/:taskId/schedule` | `{ dueDays }` dla bieżącego tygodnia albo `null`; pobierane dopiero w szczegółach |

Właściciel pochodzi z JWT. Niezgodne konto Habitica daje 409. Surowa historia nie trafia
do frontendu.

## Zadania

### T1 — Potwierdź kontrakt na rzeczywistym koncie

**Zależności:** brak. **Kryteria:** warunek US3 i US1-AC5.

**Rezultat:** zanonimizowane przykłady odpowiedzi w testach backendu i krótka notatka
w `docs/` backendu. Bez kluczy, identyfikatorów i treści zadań.

**Do sprawdzenia:**

- wykonanie, cofnięcie i ponowne wykonanie z aplikacji oraz z Habitiki,
- wykonanie za wczoraj, następnie dzisiejsze: kolejność wpisów Daily i `history.exp`,
- odczyt `/user?userFields=preferences.dayStart,preferences.timezoneOffset,history.exp`,
- czy każde rozpoczęcie dnia, także w gospodzie, zostawia wpis w `history.exp`,
- `dueDate` ustawione na poniedziałek: terminy dzienne, tygodniowe, co N dni i miesięczne.

**Potrzebne od użytkownika:** wykonanie prób na własnym lub testowym koncie. Odhaczanie
zmienia punkty i serie, a wariant „za wczoraj” wymaga dwóch dni.

**Bramka:** jeśli czasu rozpoczęcia dnia nie da się ustalić, wstrzymaj T2 i wróć do decyzji
R20. Jeśli zawiedzie tylko `dueDate`, wstrzymaj wyłącznie ostrzeżenie z R5.

### T2 — Policz wykonania w tygodniu (backend)

**Zależności:** T1. **Kryteria:** US3-AC1–AC5, US2-AC5; R7–R11, R17, R20.

**Rezultat:** funkcja, która z historii Daily, czasów rozpoczęcia dnia i preferencji zwraca
granice tygodnia oraz liczbę wykonań albo `null`.

**Miejsca:** nowy serwis w `services/`; wydzielona logika dnia z `services/routines-habitica.ts`.

**Weryfikacja jednostkowa:** niedziela/poniedziałek, `dayStart` inny niż 0, strefa z ujemnym
i dodatnim przesunięciem, zmiana czasu, wykonanie za wczoraj i dzisiejsze tego samego dnia,
brak rozpoczęcia dnia, wpisy `completed: false`, duplikaty, wpisy `null` i bez `completed`,
pusta oraz uszkodzona historia. Istniejące testy Rutyn przechodzą bez zmian zachowania.

### T3 — Zapisuj minima i udostępnij API (backend)

**Zależności:** T2. **Kryteria:** US1-AC1–AC3, AC5–AC7, US3-AC4; R1–R6, R18.

**Rezultat:** model z unikalnym indeksem `(owner, habiticaUserId, taskId)` i cztery endpointy
z proponowanego kontraktu.

**Miejsca:** `models/`, `routes/habitica.routes.ts` lub osobny router w `api/index.ts`.

**Szczegóły:** zapis sprawdza, czy zadanie jest własnym, obsługiwanym Daily. Zmiana konta
w trakcie żądania nie miesza danych. Awaria Habitiki przy odczycie zwraca zapisane minima
z `done: null`. Minimum usuniętego Daily nie jest zwracane, gdy lista została poprawnie odczytana.

**Weryfikacja:** testy tras i integracyjne z izolowaną MongoDB: walidacja 0, 8, 2.5 i tekstu,
izolacja właścicieli i kont, powrót do poprzedniego konta, równoczesny zapis, 401, 409,
awaria Habitiki oraz niedostępny harmonogram.

### T4 — Pokaż pasek na liście Daily (frontend)

**Zależności:** kontrakt T3. **Kryteria:** US2-AC1–AC6, US3-AC1, US3-AC4; R12–R17, R19.

**Rezultat:** komponent paska i jego podłączenie do zakładki Daily.

**Miejsca:** nowy komponent w `src/app/components/`, `task-list`, `models/habitica.model.ts`,
`services/habitica-tasks.service.ts` lub osobny serwis, `pages/habitica-tasks`.

**Szczegóły:**

- lista nie czeka na postęp; błąd postępu nie zastępuje listy,
- po wykonaniu lub cofnięciu postęp jest ponownie odczytywany, bez doliczania „+1” na ślepo,
- spóźniona odpowiedź po zmianie konta lub zakładki jest ignorowana,
- pasek ma `role="progressbar"`, nazwę zadania i tekst „2 z 5”; wartość ponad minimum
  mieści się w poprawnym zakresie ARIA.

**Weryfikacja:** progi 0–6 z 5 oraz 2 z 4, brak minimum, brak danych, brak paska w widoku
Dzisiaj, przeglądarka na szerokości telefonu i komputera.

### T5 — Ustawiaj minimum w szczegółach (frontend)

**Zależności:** T3, T4. **Kryteria:** US1-AC1–AC7; R1–R6, R18.

**Rezultat:** sekcja „Tygodniowe minimum” w szczegółach Daily: ustawienie, zmiana, usunięcie
i ostrzeżenie o rzadszym harmonogramie.

**Miejsca:** `components/task-details`, `pages/habitica-tasks`.

**Szczegóły:** sekcja nie pojawia się przy To Do. Błąd zapisu zachowuje wpisaną wartość,
a lista poprzednie minimum. Brak danych o harmonogramie nie blokuje zapisu.

**Weryfikacja:** walidacja, podwójne kliknięcie, błąd i ponowienie, usunięcie, klawiatura,
powrót fokusu oraz zmiana 4 na 2 przy dwóch wykonaniach.

### T6 — Obsłuż funkcję w demo (frontend)

**Zależności:** T4, T5. **Kryteria:** US1-AC1 (w ramach sesji demo), US2-AC2, US2-AC5.

**Rezultat:** demo pokazuje Daily z paskiem czerwonym, pomarańczowym i zielonym oraz pozwala
zmieniać minimum bez połączenia z serwerem.

**Miejsca:** `demo-habitica.store.ts`, `demo-habitica-handler.ts`, `demo-http-backend.ts`,
`pages/habitica-tasks/habitica-preview.ts`.

**Weryfikacja:** test przez rzeczywistą usługę i transport demo, nie tylko przez handler.

### T7 — Sprawdź całość i przygotuj wdrożenie

**Zależności:** T1–T6. **Kryteria:** wszystkie.

**Rezultat:** scenariusz E2E, aktualna dokumentacja i zapisane dowody odbioru.

**Weryfikacja:** ustaw minimum → odhacz → cofnij → odśwież → zmień minimum → usuń, a także
wykonanie w Habitice i odświeżenie na prawdziwym koncie. W obu repozytoriach uruchom
`npm run check`, `npm run lint`, `npm run test:coverage` i `npm run build`,
a w backendzie także `npm run test:integration`. Wymagane jest 100% pokrycia zmienianego kodu.

**Wdrożenie:** najpierw backend z indeksem, potem frontend. Migracja danych nie jest potrzebna.
Wycofanie frontendu nie wymaga usuwania zapisanych minimów.

## Kolejność i pokrycie

`T1 → T2 → T3 → T4 → T5 → T6 → T7`

| Kryteria | Zadania | Wspólne sprawdzenie |
| --- | --- | --- |
| US1-AC1–AC4, AC7 | T3, T5 (AC1 i AC4 także T4) | T7: ustawienie, zmiana i usunięcie |
| US1-AC5 | T1, T3, T5 | T7: Daily pon./śr./pt. z minimum 5 |
| US1-AC6 | T3, T4 | T7: przełączenie konta tam i z powrotem |
| US2-AC1–AC4, AC6 | T4 | T7: przeglądarka; tryb ciemny według Z4 |
| US2-AC5 | T2, T4 | T7: odhaczenie i cofnięcie |
| US3-AC1–AC3, AC5 | T1, T2, T3, T4 | T7: wykonania z Habitiki, także za wczoraj |
| US3-AC4 | T2, T3, T4 | T7: symulowana awaria odczytu |

## Stan realizacji

Stan na 2026-12-28. Zmiany są na gałęziach `feat/daily-weekly-goals` w obu
repozytoriach i nie są wdrożone.

| Zadanie | Stan | Dowód |
| --- | --- | --- |
| T1 | czeka na próbę użytkownika | [instrukcja i skrypt odczytu](../implementations/progress-bary-daily/README.md); skrypt sprawdzony tylko na sztucznych danych |
| T2 | wykonane | `services/daily-week.ts`, testy granic tygodnia i wykonania za wczoraj |
| T3 | wykonane | `routes/daily-goals.routes.ts`, testy tras i integracja z izolowaną MongoDB |
| T4 | wykonane | `daily-goal-bar`, `daily-goals.service.ts`, zrzuty E2E |
| T5 | wykonane | `daily-goal-editor`, E2E: zapis, ostrzeżenie, usunięcie |
| T6 | wykonane | test przez transport demo i E2E zbudowanego demo |
| T7 | częściowo | testy automatyczne przeszły; zostają próba T1 na prawdziwym koncie i wdrożenie |

Za zgodą użytkownika T2–T7 rozpoczęto przed wynikiem T1. T1 pozostaje bramką wdrożenia.
Jeśli wynik podważy regułę liczenia, zmiana dotyczy `services/daily-week.ts`.

<a id="wniosek-w1"></a>

### W1 — Nowy serwis HTTP trzeba dodać do dostawców tras demo

**Status:** zrealizowany. Serwis dostarczany globalnie omija pamięciowy transport demo, a test
integracyjny z własną konfiguracją tego nie wykrywa. Serwis dodano w `demo.routes.ts`, a E2E
demo sprawdza obecność pasków.
