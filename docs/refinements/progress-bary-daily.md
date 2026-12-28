# Tygodniowe minimum i progress bary Daily

**Status:** doprecyzowany  
**Data:** 2026-12-28

## Problem i cel

Lista Daily pokazuje tylko, czy zadanie jest wykonane dzisiaj. Użytkownik nie widzi,
czy w skali tygodnia robi dane Daily tak często, jak chce. Ma móc ustawić dla
wybranego Daily własne tygodniowe minimum i widzieć postęp na pasku.

## Rola

Zalogowany użytkownik z połączonym kontem Habitica. Widzi i zmienia wyłącznie
własne minima.

## User stories

- **US1:** Jako użytkownik chcę ustawić tygodniowe minimum dla wybranego Daily,
  aby określić, ile razy w tygodniu chcę je wykonać.
- **US2:** Jako użytkownik chcę widzieć na liście Daily pasek postępu względem
  minimum, aby wiedzieć, ile mi jeszcze brakuje.
- **US3:** Jako użytkownik chcę, aby liczyły się także wykonania odhaczone
  bezpośrednio w Habitice, aby pasek pokazywał rzeczywisty postęp.

## Zakres i reguły

### Ustawianie minimum

- **R1:** Minimum dotyczy pojedynczego Daily i oznacza liczbę wykonań w tygodniu:
  liczbę całkowitą od 1 do 7.
- **R2:** Minimum ustawia się, zmienia i usuwa w szczegółach Daily otwieranych z listy.
- **R3:** Domyślnie Daily nie ma minimum. Minimum obowiązuje w kolejnych tygodniach
  do czasu zmiany lub usunięcia.
- **R4:** Zmiana minimum działa od razu, także dla bieżącego tygodnia. Nie zmienia
  liczby zaliczonych wykonań.
- **R5:** Jeśli w bieżącym tygodniu Daily wypada według harmonogramu Habitiki rzadziej,
  niż wynosi minimum, aplikacja pokazuje ostrzeżenie w szczegółach, ale pozwala zapisać.
- **R6:** Minimum jest zapisane na koncie użytkownika w aplikacji, osobno dla każdego
  połączonego konta Habitica. Nie zmienia zadania ani harmonogramu w Habitice.

### Liczenie postępu

- **R7:** Tydzień trwa od poniedziałku do niedzieli. Granice dni wynikają ze strefy
  i godziny rozpoczęcia dnia na koncie Habitica, tak jak w Rutynach.
- **R8:** Liczą się wykonania z aplikacji i z Habitiki. Jeden dzień daje najwyżej jedno
  wykonanie danego Daily.
- **R9:** Cofnięcie dzisiejszego wykonania odejmuje je od postępu.
- **R10:** W nowym tygodniu postęp zaczyna się od zera, a minimum pozostaje.
- **R11:** Wykonania sprzed ustawienia minimum, ale z bieżącego tygodnia, też się liczą.

- **R20:** Daily odhaczone za wczoraj, czyli przed rozpoczęciem nowego dnia w Habitice,
  liczy się do wczoraj. Dopóki nowy dzień nie zostanie tego dnia rozpoczęty, wykonanie
  liczy się do dnia kliknięcia.

### Wygląd paska

- **R12:** Pasek jest widoczny w zakładce Daily przy każdym zadaniu z ustawionym
  minimum. Zadania bez minimum nie mają paska.
- **R13:** Obok paska widać wartość, np. „2 z 5”. Po przekroczeniu minimum pasek jest
  pełny, a wartość pokazuje faktyczną liczbę, np. „6 z 5”.
- **R14:** Kolor zależy od stosunku wykonań do minimum:

  | Postęp                    | Kolor         |
  | ------------------------- | ------------- |
  | poniżej 50%               | czerwony      |
  | od 50% do poniżej 100%    | pomarańczowy  |
  | 100% i więcej             | zielony, z ikoną osiągnięcia |

- **R15:** Styl nawiązuje do dostarczonej grafiki: cienki zaokrąglony pasek na
  neutralnym tle, nazwa po lewej, wartość po prawej, wersja jasna i ciemna.
- **R16:** Kolor nie jest jedynym nośnikiem informacji. Wartość i osiągnięcie minimum
  są dostępne także dla czytników ekranu.

### Błędy i niedostępność

- **R17:** Gdy nie da się ustalić liczby wykonań, zadanie z minimum pokazuje informację
  o braku danych, a nie „0”. Lista i odhaczanie działają dalej.
- **R18:** Nieudany zapis minimum pokazuje błąd i zachowuje wpisaną wartość.
  Na liście obowiązuje ostatnie zapisane minimum.
- **R19:** Daily usunięte w Habitice znika z listy razem z paskiem.

## Poza zakresem

- wspólny pasek dla wszystkich Daily,
- paski w widoku Dzisiaj i na Dashboardzie,
- minima dla To Do, nawyków i Rutyn,
- historia poprzednich tygodni, serie, powiadomienia i nagrody,
- zmiana harmonogramu Daily w Habitice,
- zmiana istniejących celów w Ustawieniach.

## Kryteria akceptacji

### US1 — ustawianie minimum

- **US1-AC1:** Po zapisaniu minimum 3 w szczegółach Daily pasek pojawia się na liście,
  a wartość pozostaje po odświeżeniu i ponownym zalogowaniu.
- **US1-AC2:** Nie można zapisać 0, 8, ułamka ani tekstu; widoczny jest dozwolony zakres.
- **US1-AC3:** Usunięcie minimum usuwa pasek i nie zmienia zadania w Habitice.
- **US1-AC4:** Przy 2 wykonaniach zmiana minimum z 4 na 2 od razu zmienia pasek
  z „2 z 4” na zielony „2 z 2”.
- **US1-AC5:** Ustawienie 5 dla Daily wypadającego w pon., śr. i pt. pokazuje
  ostrzeżenie, ale zapis się udaje.
- **US1-AC6:** Po zmianie połączonego konta Habitica nie widać minimów poprzedniego
  konta; powrót do niego je przywraca.
- **US1-AC7:** Nieudany zapis pokazuje błąd i nie przedstawia nowej wartości jako zapisanej.

### US2 — pasek postępu

- **US2-AC1:** Daily bez minimum nie ma paska, a jego dotychczasowe działanie się nie zmienia.
- **US2-AC2:** Dla minimum 5: 0, 1 i 2 wykonania dają pasek czerwony, 3 i 4 pomarańczowy,
  5 zielony z ikoną.
- **US2-AC3:** Dla minimum 4 dokładnie 2 wykonania dają pasek pomarańczowy.
- **US2-AC4:** 6 wykonań przy minimum 5 pokazuje pełny zielony pasek i „6 z 5”.
- **US2-AC5:** Odhaczenie Daily w aplikacji zwiększa postęp o 1, a cofnięcie zmniejsza
  o 1, bez ręcznego odświeżania.
- **US2-AC6:** Pasek jest czytelny w trybie jasnym i ciemnym oraz na telefonie,
  a czytnik ekranu podaje zadanie, liczbę wykonań i minimum.

### US3 — wykonania z Habitiki

- **US3-AC1:** Wykonanie odhaczone bezpośrednio w Habitice jest wliczone po odświeżeniu listy.
- **US3-AC2:** Wykonanie z aplikacji, widoczne też w Habitice, liczy się raz.
- **US3-AC3:** Wykonanie z niedzieli nie liczy się w tygodniu zaczynającym się w poniedziałek,
  z uwzględnieniem godziny rozpoczęcia dnia w Habitice.
- **US3-AC4:** Przy błędzie odczytu wykonań widać informację o braku danych, a listę
  nadal można przeglądać i odhaczać.
- **US3-AC5:** Daily odhaczone w Habitice w poniedziałek rano za niedzielę liczy się do
  poprzedniego tygodnia. Kolejne wykonanie tego samego dnia, już po rozpoczęciu nowego
  dnia, liczy się osobno do poniedziałku.

## Pochodzenie ustaleń

**Decyzje użytkownika:** minimum osobno dla każdego Daily, paski w zakładce Daily,
tydzień poniedziałek–niedziela, wykonania z aplikacji i Habitiki, ustawianie
w szczegółach, kolor według postępu z progami 50% i 100%, ostrzeżenie bez blokady
przy rzadszym harmonogramie, wykonanie za wczoraj liczone do wczoraj.

**Przyjęte domyślnie, do ewentualnej korekty:** zakres 1–7 (R1), natychmiastowe działanie
zmiany (R4), osobne minima dla kont Habitica (R6), granice dni z Habitiki (R7),
wliczanie wcześniejszych wykonań z bieżącego tygodnia (R11), wartość ponad minimum (R13)
zachowanie przy błędach (R17–R19) oraz liczenie do dnia kliknięcia, gdy nowy dzień
nie został rozpoczęty (R20).

## Wynik sprawdzenia przy planowaniu

Kod źródłowy Habitiki (2026-12-28) potwierdza, że historia Daily wystarcza do liczenia
wykonań. Próba na rzeczywistym koncie jest pierwszym zadaniem planu. Szczegóły:
[plan zadań](../tasks/progress-bary-daily.md).
