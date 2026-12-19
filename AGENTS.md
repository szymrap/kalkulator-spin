# SpinCup

Projekt służy do liczenia punktów i prowadzenia szybkiego rankingu w zawodach spinningowych na telefonie, tablecie lub komputerze. Kalkulator otwiera się od razu, bez logowania, podawania nazwiska i zakładania zawodów. Kolejne etapy rozszerzą go o eksport, obsługę zawodów i cykli oraz publikację LIVE. Sędzia może liczyć i zapisywać wyniki bez internetu, gdy aplikacja jest już otwarta.

## Stan repozytorium

- Od wersji 0.6.2 aplikacja nosi nazwę SpinCup. Nazwa bazy IndexedDB, klucze localStorage, identyfikator PWA, adres strony i identyfikator formatu JSON zachowują zgodność z poprzednimi wersjami.

- Otwórz [`index.html`](index.html) bezpośrednio w przeglądarce. Do sprawdzenia działania przez HTTP możesz uruchomić `python3 -m http.server 8000` w katalogu projektu i wejść na `http://localhost:8000`. Aplikacja używa zwykłych skryptów i ścieżek względnych. Działa jako pliki statyczne na GitHub Pages bez kompilacji i pobierania zależności z CDN.
- Interfejs jest po polsku i ma układ dostosowany do wąskiego ekranu. Obsługuje 16 gatunków, skróty do sześciu z nich, klawiaturę ekranową i fizyczną oraz podgląd punktacji. Pstrąg potokowy ma etykietę „Pstrąg” w interfejsie i wśród skrótów. Pstrąg tęczowy i pstrąg źródlany pozostają osobnymi gatunkami na liście „Więcej gatunków”. Klucz gatunku w zapisach i regułach pozostaje „Pstrąg potokowy”. Lista jednego zawodnika pokazuje kolejność zgłoszeń, punkty za ryby, sumę i najdłuższą rybę. Edycja działa również po osiągnięciu limitu. Pod podsumowaniem wyniku i nad listą ryb są obok siebie przyciski „Dodaj do rankingu” i „Następny zawodnik”. Usunięcie ryby i wyczyszczenie niepustej listy przez „Następny zawodnik” wymagają potwierdzenia.
- Domyślny limit wynosi 15 ryb. Ustawienia pozwalają zapisać osobno wymiar bazowy, minimum punktowane, punkty bazowe i punkty za cm wybranego gatunku oraz wspólny limit. Przywracanie domyślnych wartości obejmuje wszystkie gatunki i limit.
- IndexedDB przechowuje bieżące ryby, ustawienia, aktywny ranking i zakończone rankingi w bazie `kalkulator-spinningowy`. Przy tworzeniu pierwszego zapisu wersja 0.4 importuje bieżące ryby i ustawienia z `localStorage` (sesja 0.3 oraz formaty ustawień v1–v3). Kolejne otwarcia czytają z IndexedDB. Przy niedostępnej bazie kalkulator działa w trybie awaryjnym z `localStorage`, a ranking zgłasza niedostępność.
- Zatwierdzone dodanie, edycja i usunięcie ryby zapisują bieżącą listę z rzeczywistymi długościami i kolejnością. Wpisywanie długości, wybór gatunku i niezapisana edycja są tymczasowe. Dodanie zawodnika z kalkulatora do rankingu i wyczyszczenie listy odbywają się w jednej transakcji. Po błędzie transakcji aplikacja zachowuje ostatni zapisany stan i dane potrzebne do ponowienia próby. Numer rewizji zapobiega nadpisaniu późniejszego zapisu przez kartę otwartą przed zmianą.
- Zakładka **Ranking** w nagłówku zawiera bieżącą tabelę i listę zakończonych rankingów, od najnowszego. Pierwszy zapis zawodnika tworzy ranking z UUID i domyślną nazwą „Nowy ranking · DD.MM.RRRR”, np. „Nowy ranking · 19.12.2026”. Jeśli nazwa jest już zajęta w lokalnym archiwum, wybierana jest pierwsza dostępna nazwa z dopiskiem (2), (3) itd. Godzina pozostaje w zapisanych datach zawodów i jest widoczna w szczegółach archiwum. Nazwę można zmienić w trakcie rankingu. W ostatniej kolumnie bieżącego rankingu, na prawo od „Najdłuższa ryba”, akcja **Edytuj** pozwala poprawić dane i połowy zawodnika, a **×** otwiera potwierdzenie usunięcia.
- Kolumna „Najdłuższa ryba” pokazuje wynik każdego uczestnika. Nad tabelą „BIG FISH” podaje długość największej ryby całego rankingu oraz nazwisko zawodnika lub nazwę teamu. Przy identycznej największej długości pokazuje wszystkich remisujących uczestników. Ta sama prezentacja obowiązuje w archiwum.
- Zmiana reguł przelicza bieżącą listę. Ryba, która spadła poniżej nowego minimum, pozostaje na liście i zajmuje miejsce w limicie, otrzymuje 0 pkt i wypada z porównania długości. Obniżenie limitu zachowuje dodane ryby i blokuje kolejne, dopóki liczba zgłoszeń nie spadnie poniżej limitu.
- Przy zmianie reguł punktacji i aktywnym rankingu z wynikami sędzia potwierdza „Zapisz i przelicz”. Anulowanie zachowuje ustawienia i wyniki. Zmiana samego limitu nie wymaga tego potwierdzenia.
- Sędzia kończy ranking przyciskiem „Zakończ ranking” i potwierdza operację. Jeśli są jeszcze ryby w kalkulatorze, dialog uprzedza, że lista zostanie wyczyszczona. Archiwum przechowuje końcową tabelę, szczegóły połowów i kopię reguł. Lista zakończonych rankingów pokazuje liczbę uczestników i sumę wszystkich zapisanych ryb. Ponowne otwarcie strony zachowuje aktywny ranking. Po zakończeniu pierwszy kolejny wynik tworzy nowy ranking z innym UUID.
- Aplikacja działa jako PWA po HTTPS lub na `localhost`. Service Worker zapisuje pliki całej wersji, wraz z bibliotekami eksportu, w Cache Storage. Po zakończeniu przygotowania trybu offline kalkulator można zamknąć i ponownie uruchomić bez sieci. Bezpośrednie otwarcie lokalnego `index.html` również działa jako kalkulator.
- Stopka wyświetla `ver. 0.6.6`. Przy wydaniu zmień wersję w stopce, znaczniku `application-version`, adresach CSS, JavaScript i manifestu w `index.html` oraz stałą `version` w Service Workerze. Aktualizuj listę zasobów w Service Workerze przy dodawaniu plików potrzebnych offline.

## Struktura i weryfikacja

| Plik | Odpowiedzialność |
| --- | --- |
| [`index.html`](index.html) | Struktura interfejsu i dialogów |
| [`css/style.css`](css/style.css) | Wygląd i responsywny układ |
| [`js/scoring.js`](js/scoring.js) | Domyślne reguły, konwersja pomiaru, kwalifikacja i naliczanie punktów |
| [`js/settings.js`](js/settings.js) | Dialog ustawień, odczyt i zapis oraz zgodność z poprzednimi formatami konfiguracji |
| [`js/session.js`](js/session.js) | Import sesji 0.3 i zapis awaryjny kalkulatora |
| [`js/workspace.js`](js/workspace.js) | Migracja i transakcje IndexedDB |
| [`js/ranking.js`](js/ranking.js) | Klasyfikacja, rozpoczęcie i archiwizacja rankingu |
| [`js/ranking-view.js`](js/ranking-view.js) | Tabela, edycja wyników, dialogi i podgląd archiwum |
| [`js/archive.js`](js/archive.js) i [`js/archive-view.js`](js/archive-view.js) | Wersjonowany JSON, walidacja, podgląd importu i scalanie archiwum |
| [`js/ranking-export.js`](js/ranking-export.js) | Generowanie protokołu PNG, PDF i Excel |
| [`vendor/`](vendor/) | Lokalne dystrybucje PDFMake 0.2.23 z fontami Roboto i ExcelJS 4.4.0 wraz z licencjami |
| [`js/app.js`](js/app.js) | Klawiatura, bieżące połowy, edycja i wyświetlanie wyniku |
| [`manifest.webmanifest`](manifest.webmanifest) i [`icons/`](icons/) | Konfiguracja instalacji PWA i ikony |
| [`sw.js`](sw.js) oraz [`js/pwa.js`](js/pwa.js) | Cache offline, instalacja, informacje o błędach i aktualizacjach |
| [`tests/`](tests/) | Testy punktacji, ustawień, sesji, klasyfikacji, przenoszenia archiwum i PWA w `node:test` |

Uruchom `node --test` w katalogu projektu, korzystając z Node.js 18 lub nowszego. Testy obejmują granice wymiarów, zaokrąglanie, formaty ustawień v1–v3, odtwarzanie starszej sesji, remisy, NK i zachowanie danych archiwalnych. W przeglądarce sprawdź migrację 0.3, zapis zawodnika i ponowne otwarcie aplikacji, anulowanie zmiany punktacji, zakończenie rankingu z wynikiem w kalkulatorze oraz niezmienność archiwum po zmianie punktacji. Sprawdź też układ przy szerokości telefonu i komputera.

## Punktacja

W kodzie długość, wymiar bazowy i minimum są całkowitymi liczbami milimetrów. W interfejsie podajemy centymetry z dokładnością do 0,1 cm. Funkcja `qualifies()` sprawdza dodatnią, rzeczywistą długość względem minimum włącznie. Dopiero po zakwalifikowaniu `score()` zaokrągla długość i wymiar bazowy w górę do pełnego centymetra. Do punktów bazowych dodaje stawkę za cm pomnożoną przez nieujemną różnicę zaokrąglonych wartości.

| Gatunki | Wymiar bazowy (cm) | Minimum (cm) | Punkty bazowe | Pkt/cm |
| --- | ---: | ---: | ---: | ---: |
| Sum, głowacica | 70,0 | 70,1 | 1000 | 100 |
| Troć jeziorowa | 50,0 | 50,1 | 750 | 50 |
| Szczupak, sandacz | 45,0 | 45,1 | 500 | 50 |
| Boleń, brzana | 40,0 | 40,1 | 400 | 50 |
| Łosoś, troć | 35,0 | 35,1 | 350 | 40 |
| Lipień, pstrąg potokowy, pstrąg tęczowy, pstrąg źródlany | 30,0 | 30,1 | 300 | 50 |
| Jaź, kleń | 25,0 | 25,1 | 200 | 40 |
| Okoń | 20,0 | 20,0 | 100 | 20 |

Przypadki kontrolne dla domyślnych reguł. Okoń 19,9 cm jest poniżej minimum, 20,0 cm daje 100 pkt, 20,1 cm daje 120 pkt, a 24,0 cm daje 180 pkt. Szczupak 45,0 cm jest poniżej minimum, 45,1 cm daje 550 pkt, 50,0 cm daje 750 pkt, a 50,1 cm daje 800 pkt.

`BIG FISH` i `MIN` porównują rzeczywiste długości zakwalifikowanych ryb. Przy identycznej długości bieżący kalkulator oznacza pierwszą z nich na liście. Jedyna zakwalifikowana ryba otrzymuje oba oznaczenia.

## Etap 0.5 — eksport, przenoszenie i korekty archiwum

### Eksport pojedynczego rankingu

- W górnym pasku szczegółów zakończonego rankingu po prawej są przyciski **PNG**, **PDF**, **EXCEL** i **Zamknij**, w tej kolejności. Przy szerszym oknie tytuł, data i BIG FISH są obok paska po lewej. **PNG** otwiera systemowe menu, gdy przeglądarka obsługuje udostępnianie gotowych plików. W przeciwnym razie pobiera plik, a przy długiej tabeli pokazuje strony do osobnego pobrania. **PDF** i **EXCEL** pobierają pliki `.pdf` i `.xlsx`.
- PNG, PDF i Excel korzystają z zapisanej wersji zakończonego rankingu. Nagłówek zawiera nazwę zawodów, datę, liczbę uczestników, sumę zapisanych ryb oraz BIG FISH z długością i nazwiskiem lub nazwą teamu. Przy remisie BIG FISH pokaż wszystkich uczestników o tej samej największej długości.
- PDF i Excel pokazują protokół klasyfikacji analogiczny do przekazanego przykładu zawodów dwuturowych, z jedną grupą „I tura”. Kolumny obejmują Lp., zawodnika lub team, najdłuższą rybę w cm, punkty za ryby, punkty turowe oraz zajęte miejsce lub NK. Excel zachowuje wartości liczbowe do sortowania i obliczeń. Tabela PDF ma powtarzalny nagłówek na kolejnych stronach. Reguły punktacji pozostają w archiwum i pliku przenoszenia danych, a protokoły przedstawiają wyniki.

### Przenoszenie archiwum między sędziami

- Archiwum jest lokalne dla witryny i profilu przeglądarki. Po prawej od nagłówka **Zakończone zawody** znajdują się przyciski eksportu i importu archiwum. W eksporcie można wybrać jeden, kilka lub wszystkie zakończone rankingi. Wersjonowany plik JSON zawiera ich UUID, dane zawodów, wyniki końcowe, połowy, kopię reguł oraz informacje o korektach.
- Przed importem pokaż podgląd zawodów do dodania i ewentualnych konfliktów. Import dopisuje brakujące rankingi, pozostawiając aktywny ranking, listę połowów i ustawienia kalkulatora w dotychczasowym stanie. Trzy lokalne zawody i jeden nowy ranking z pliku dają cztery pozycje w archiwum.
- Identyfikuj rankingi po UUID. Ponowny import identycznego wpisu pomija go i pokazuje liczbę pominiętych pozycji. Ta sama nazwa z różnymi UUID oznacza osobne zawody. Ten sam UUID i różna treść oznaczają konflikt. Domyślnie zachowaj lokalny wpis. Jeśli sędzia chce przyjąć poprawioną wersję z pliku, pokaż obie wersje i wymagaj potwierdzenia podmiany konkretnego rankingu. Podsumowanie importu podaje liczbę dodanych, pominiętych i konfliktowych wpisów.

### Korekta zakończonego rankingu

- W szczegółach zakończonego rankingu akcja **„Koryguj wyniki”** jest pod **Zamknij**. Dotyczy ona zapisów utworzonych na tym urządzeniu i zaimportowanych z JSON. Sędzia może poprawić dane uczestnika i jego połowy. Korekta odbywa się w edytowalnej kopii i wymaga jawnego zatwierdzenia. Anulowanie zachowuje dotychczasową tabelę.
- Na liście zakończonych rankingów przycisk **×** usuwa wybrany wpis z lokalnego archiwum po potwierdzeniu. Dialog pokazuje nazwę zawodów i informuje, że przywrócenie wymaga wcześniej wyeksportowanego pliku archiwum zawierającego ten ranking.
- Zatwierdzona korekta przelicza punkty, miejsca, punkty turowe, NK, sumę ryb i BIG FISH według reguł zapisanych z zawodami. Zawody pozostają zakończone z tym samym UUID i pierwotną datą zakończenia. Zapisz datę ostatniej korekty, aby sędziowie mogli rozróżnić wersje. Aktywny ranking i ustawienia kalkulatora pozostają w dotychczasowym stanie. Kolejne eksporty pokazują zatwierdzoną wersję.
- Przy wdrożeniu sprawdź import czwartego rankingu do archiwum z trzema pozycjami, ponowny import tego samego pliku, konflikt po korekcie u drugiego sędziego oraz eksport po korekcie przy zmienionych ustawieniach bieżącego kalkulatora. Zweryfikuj udostępnienie PNG na telefonie, pobranie PNG bez obsługi Web Share i pełną tabelę PDF na wielu stronach.

## Etap 0.6 — instalacja PWA i praca offline

- Dodaj manifest aplikacji z nazwą i ikonami oraz Service Workera przechowującego komplet plików potrzebnych do uruchomienia kalkulatora offline. Po pierwszym uruchomieniu online użytkownik może otwierać aplikację z ikony na telefonie, tablecie lub komputerze, zarówno z dostępem do internetu, jak i bez niego.
- Nagłówek pokazuje ikonę aplikacji obok tytułu (76 px na komputerze i 64 px na wąskim ekranie od wersji 0.6.3). Ustawienia otwiera ikona koła zębatego z etykietą dostępną dla czytników ekranu. Na dole okna ustawień przycisk **Zainstaluj aplikację** znajduje się w sekcji „Aplikacja”, oddzielonej linią od formularza punktacji. Jeśli przeglądarka udostępnia systemowe okno instalacji, kliknięcie uruchamia je bezpośrednio (np. Chrome na Androidzie oraz Chrome i Edge na komputerze). Na iPhonie i iPadzie pokaż krótką instrukcję instalacji przez menu udostępniania, a w Safari na Macu instrukcję dodania do Docka.
- Na telefonach ukryj zalecenie dotyczące przeglądarek. Na komputerze przy przycisku instalacji wyświetl informację **„Zalecamy korzystanie z aplikacji i jej instalację w przeglądarce Chrome, Edge lub Safari.”**
- Ukryj całą sekcję instalacji po potwierdzonej instalacji, w aplikacji uruchomionej w trybie samodzielnym oraz w przeglądarkach, dla których instalacja jest niedostępna. Dostosuj zachowanie do rzeczywistych możliwości przeglądarki.
- W trybie offline zapewnij liczenie punktów, prowadzenie rankingów, odczyt i korekty archiwum, import i eksport JSON oraz eksport PNG, PDF i Excel. Aktualizacja plików aplikacji zachowuje dane użytkownika w IndexedDB.
- Cache jednej wersji jest przygotowywany w całości przed aktywacją. Service Worker korzysta z kompletu plików tej wersji, a przygotowana aktualizacja czeka na zamknięcie wszystkich poprzednich okien aplikacji. Po udanym sprawdzeniu trybu offline ukryj komunikat o przygotowaniu. Zachowaj ostrzeżenia o błędach i informację o oczekującej aktualizacji. Przy uruchomieniu nowej wersji Service Worker usuwa starsze cache wyłącznie w zakresie kalkulatora.
- Safari na iPhonie, iPadzie i Macu może uruchomić zainstalowaną aplikację z osobną przestrzenią danych. Instrukcja instalacji przypomina o zakończeniu bieżącego rankingu i przeniesieniu archiwum przez JSON oraz o pierwszym uruchomieniu z ikony przy dostępie do internetu.
- Wykonano testy Chrome po przejściu z 0.5.2, ponownym uruchomieniu bez sieci, zapisie rankingu, eksporcie JSON, PNG, PDF i Excel offline oraz przejściu na testową nowszą wersję z zachowaniem IndexedDB. Testy na fizycznych urządzeniach Android i iOS pozostają do wykonania.
- Sprawdź instalację, ponowne otwarcie offline i aktualizacje na Androidzie, iOS i komputerze, z uwzględnieniem przeglądarek obsługujących poszczególne sposoby instalacji.

## Etap 0.7 — backend, synchronizacja i zabezpieczenie danych

- Wprowadź backend, trwałą bazę danych i konto sędziego umożliwiające dostęp do własnych rankingów na różnych urządzeniach. Zachowaj możliwość korzystania z lokalnego kalkulatora bez logowania.
- Automatycznie zapisuj na serwerze aktywne i zakończone rankingi zalogowanego sędziego, w tym zatwierdzone wyniki, korekty, szczegóły połowów i reguły zawodów. Synchronizacja obejmuje również zawody wprowadzone przed zalogowaniem, po przypisaniu ich do konta.
- Podczas braku internetu zapisuj zmiany w IndexedDB i synchronizuj je automatycznie po odzyskaniu połączenia, gdy aplikacja działa. Wyświetlaj stan synchronizacji, aby sędzia wiedział, które zmiany są już zabezpieczone na serwerze. Ponowienie operacji powinno zachować UUID i uniknąć dublowania wyników oraz utraty zmian w przypadku konfliktów.
- Zapewnij odtworzenie rankingów konta po ponownej instalacji aplikacji, zmianie telefonu lub zalogowaniu na innym urządzeniu. Backend ma utrzymywać kopie zapasowe z możliwością odtworzenia danych także po awarii lub przypadkowym usunięciu.
- Domyślnie przechowuj rankingi jako prywatne dane konta sędziego. Dostęp publiczny i publikacja LIVE stanowią zakres etapu 0.8.
- Przed przejściem do LIVE zweryfikuj synchronizację online i offline, konflikty między urządzeniami, odtworzenie danych po utracie lokalnego zapisu oraz odtworzenie kopii zapasowej serwera.

## Wymagania dla kolejnych etapów

- **Zawody.** Zakończony szybki ranking ma umożliwiać późniejszy zapis jako zawody. Przynależność do cyklu jest opcjonalna.
- **Uczestnicy i historia.** Zawodnik i team podlegają tym samym regułom klasyfikacji. W docelowej bazie oba typy uczestników mają własny stabilny UUID. Team może mieć zapisany skład. Zarchiwizowane zawody przechowują własny regulamin i wyniki.
- **LIVE.** Sędzia publikuje wyniki także z szybkiego rankingu. Publiczny link umożliwia podgląd bez logowania. Po zatwierdzeniu kolejnego wyniku widzowie widzą aktualną tabelę i postęp liczenia. Lokalna praca sędziego działa mimo utraty połączenia, a publikacja synchronizuje się po jego odzyskaniu.
- **Widok zawodnika.** Zawodnik sam wpisuje swoje ryby w kalkulatorze i porównuje wynik z wynikiem sędziego. Gdy organizator udostępni reguły danych zawodów, kalkulator może użyć ich do sprawdzenia punktów. Widok pokazuje ranking LIVE podczas publikacji oraz wyniki zakończonych zawodów dostępne publicznie. Wyniki sędziego i publiczne archiwum są w tym widoku dostępne do odczytu, a obliczenia zawodnika pozostają jego własną sesją.

### Reguły klasyfikacji

- **Pojedyncza tura.** Najpierw porównaj sumę punktów za ryby malejąco, następnie rzeczywistą długość najdłuższej ryby malejąco. Przy pełnym remisie przyznaj miejsce ex aequo i pomiń odpowiednią liczbę kolejnych miejsc, np. `4, 4, 6`.
- **NK i NS.** Dla `N` faktycznie startujących w danej turze uczestnik bez ryb otrzymuje `N` punktów turowych, wyświetlanych w rankingu jako `NK (N)`. Nieobecny otrzymuje `N + 1` (NS). Zapisuj wartość liczbową także wtedy, gdy interfejs lub eksport pokazuje status. Przy 10 startujących, z których 6 złowiło ryby, pozostali startujący mają `NK (10)`, a nieobecni 11 punktów turowych.
- **Wiele tur i cykle.** Sumuj miejsca z poszczególnych tur. Wygrywa niższa suma miejsc. Przy remisie decyduje większa suma małych punktów (punktów za ryby), następnie dłuższa ryba według rzeczywistego pomiaru, a przy dalszym remisie ex aequo.
- **Odpisy w rankingu rocznym.** Liczba odpisów jest konfigurowalna i może obejmować nieobecność. Najpierw odpada najgorsze miejsce, a przy równym miejscu tura z mniejszą liczbą małych punktów. Kryterium krótszej największej ryby przy dalszym remisie pozostaje do potwierdzenia. Odpisane wyniki pozostają w historii. W klasyfikacji i rozstrzyganiu remisów uwzględniaj wyłącznie pozostałe tury.

## Roadmapa

Numery oznaczają etapy planu z rozmowy „Kalkulator punktów wędkarskich”.

| Etap | Zakres | Status |
| --- | --- | --- |
| **0.1** | Kalkulator i ustawienia punktacji | Zaimplementowane |
| **0.2** | Dokumentacja, wydzielenie CSS, punktacji i obsługi ustawień, JSDoc, testy logiki i regresja GUI | Zaimplementowane i zweryfikowane |
| **0.3** | Lokalny autozapis kalkulatora i odtwarzanie sesji | Zaimplementowane |
| **0.4** | Szybki ranking, edycja wyników, ostrzeżenie o przeliczeniu, lokalne archiwum i IndexedDB | Zaimplementowane |
| **0.5** | Udostępnianie i eksport PNG, PDF, Excel, import i eksport archiwum JSON oraz korekta zakończonych rankingów | Zaimplementowane |
| **0.6** | Instalowalna PWA, przycisk instalacji, uruchamianie offline, testy telefonu, tabletu i komputera | Zaimplementowane. Testy Chrome zakończone, próby na fizycznych urządzeniach mobilnych do wykonania |
| **0.7** | Backend, konto sędziego, automatyczna synchronizacja i kopie zapasowe rankingów, odzyskiwanie danych | Plan |
| **0.8** | Ranking LIVE, publiczny link i QR | Plan |
| **0.9** | Baza zawodników i teamów, listy startowe, zawody niezależne, historia i regulamin zawodów | Plan |
| **0.10** | Zawody wieloturowe, cykle, rankingi roczne i wieloletnie, odpisy tur | Plan |
| **1.0** | Wydanie produkcyjne po testach regresji, integralności danych i próbach terenowych | Plan |
| **Bez przypisanej wersji** | Widok zawodnika z kalkulatorem kontrolnym, podglądem LIVE i dostępem do publicznego archiwum | Plan długoterminowy |

## Wskazówki dla agenta

- Rozwijaj wersję webową w HTML, CSS i JavaScript, z GitHub Pages jako hostingiem frontendu. Wydzielaj punktację i klasyfikację stopniowo, tak by można je było uruchamiać niezależnie od DOM i zapisu danych. Zachowuj polskie etykiety, angielskie identyfikatory w kodzie i milimetry w modelu.
- Zachowuj zgodność z zapisanymi ustawieniami podczas zmian schematu. Zmiany punktacji i zapisu weryfikuj istniejącymi testami z `node:test` i dodawaj przypadki dla nowych reguł.
- Kolejne etapy powinny zachować możliwość odczytania archiwów zapisanych w IndexedDB. Backend wprowadzamy w 0.7, aby zabezpieczyć dane i synchronizować je między urządzeniami przed publikacją LIVE. Dostawca backendu pozostaje otwarty.
- Przeglądy architektury są planowane po etapach 0.4, 0.7, 0.8 i 0.10. Potrzebę zmiany frameworka lub wprowadzenia TypeScriptu oceń wtedy według złożoności kodu. Do decyzji o aplikacji natywnej na iOS i Androida wróć po sprawdzeniu wersji webowej w terenie.
