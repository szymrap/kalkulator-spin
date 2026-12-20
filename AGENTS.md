# DoMiary!

Projekt służy do liczenia punktów i prowadzenia szybkiego rankingu w zawodach wędkarskich, w tym spinningowych i muchowych, na telefonie, tablecie lub komputerze. Kalkulator otwiera się od razu, bez logowania, podawania nazwiska i zakładania zawodów. Projekt wspiera szybkie liczenie, zapis i ogłaszanie wyników zawodów. Interfejs pozostaje prosty i czytelny dla sędziów oraz organizatorów. Kolejne etapy rozszerzą go o obsługę cykli i publikację LIVE. Sędzia może liczyć i zapisywać wyniki bez internetu, gdy aplikacja jest już otwarta.

## Stan repozytorium

- Od wersji 0.7.2.1 aplikacja nosi nazwę „DoMiary!” (wcześniej SpinCup od 0.6.2). Nazwa bazy IndexedDB, klucze localStorage, identyfikator PWA i identyfikator formatu JSON zachowują zgodność z poprzednimi wersjami. Od 0.7.2.2 główny adres aplikacji to [domiary.web.app](https://domiary.web.app/), a kod źródłowy pozostaje na GitHubie.

- Otwórz [`index.html`](index.html) bezpośrednio w przeglądarce, aby sprawdzić kalkulator. Do testów konta i PWA uruchom `python3 -m http.server 8000` w katalogu projektu i wejdź na `http://localhost:8000`. Aplikacja używa zwykłych skryptów i ścieżek względnych. Działa jako pliki statyczne z gotowymi bibliotekami w repozytorium, bez kompilacji i pobierania zależności z CDN przy uruchomieniu.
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
- Wersja aplikacji to `ver. 0.7.2.2`. Przy wydaniu zmień wersję w stopce, znaczniku `application-version`, adresach CSS, JavaScript i manifestu w `index.html` oraz stałą `version` w Service Workerze. Aktualizuj listę zasobów w Service Workerze przy dodawaniu plików potrzebnych offline.
- Od 0.7.2 sekcja „Konto sędziego” w ustawieniach umożliwia logowanie, rejestrację, potwierdzanie adresu e-mail, reset hasła i wylogowanie. Od 0.7.2.2 konto jest dostępne na `https://domiary.web.app` oraz lokalnych adresach loopback, np. `http://localhost:8000`. Na GitHub Pages sekcja konta pozostaje ukryta. Konta obsługuje Firebase Authentication. Rankingi i ustawienia pozostają w lokalnym IndexedDB, a synchronizacja będzie realizowana w 0.7.3.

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
| [`vendor/`](vendor/) | Lokalne dystrybucje PDFMake 0.2.23 z fontami Roboto, ExcelJS 4.4.0 i Firebase Authentication SDK 13.5.1 wraz z licencjami |
| [`js/app.js`](js/app.js) | Klawiatura, bieżące połowy, edycja i wyświetlanie wyniku |
| [`js/account.js`](js/account.js) | Dialog konta, Firebase Authentication, trwała sesja i obsługa błędów |
| [`scripts/firebase-auth-sdk.js`](scripts/firebase-auth-sdk.js), [`package.json`](package.json) | Odtwarzalna budowa lokalnej paczki SDK Firebase |
| [`scripts/account-browser-check.cjs`](scripts/account-browser-check.cjs) i [`scripts/firebase-emulator.json`](scripts/firebase-emulator.json) | Test GUI konta w Chrome z lokalnym emulatorem Authentication |
| [`firebase.json`](firebase.json), [`.firebaserc`](.firebaserc) i [`scripts/prepare-hosting.cjs`](scripts/prepare-hosting.cjs) | Konfiguracja wdrożenia Firebase Hosting i przygotowanie wyłącznie publicznych zasobów do publikacji |
| [`manifest.webmanifest`](manifest.webmanifest) i [`icons/`](icons/) | Konfiguracja instalacji PWA i ikony |
| [`sw.js`](sw.js) oraz [`js/pwa.js`](js/pwa.js) | Cache offline, instalacja, informacje o błędach i aktualizacjach |
| [`tests/`](tests/) | Testy punktacji, ustawień, sesji, klasyfikacji, przenoszenia archiwum i PWA w `node:test` |

Uruchom `node --test` w katalogu projektu, korzystając z Node.js 18 lub nowszego. Testy obejmują granice wymiarów, zaokrąglanie, formaty ustawień v1–v3, odtwarzanie starszej sesji, remisy, NK i zachowanie danych archiwalnych. W przeglądarce sprawdź migrację 0.3, zapis zawodnika i ponowne otwarcie aplikacji, anulowanie zmiany punktacji, zakończenie rankingu z wynikiem w kalkulatorze oraz niezmienność archiwum po zmianie punktacji. Sprawdź też układ przy szerokości telefonu i komputera.

Do przebudowy SDK użyj Node.js 24.12 lub nowszego oraz `npm ci` i `npm run build:firebase`. Gotowy plik `vendor/firebase/auth.min.js` jest w repozytorium i cache PWA. Do samodzielnych testów konta bez tworzenia prawdziwych użytkowników uruchom `npx --yes firebase-tools@13.35.1 emulators:start --only auth --project demo-domiary --config scripts/firebase-emulator.json` (Node.js 24), a w drugim terminalu `npm run test:account-browser` z zainstalowanym Chrome. Można wskazać inny plik wykonywalny Chrome przez `DOMIARY_CHROME`. Ręczne testy emulatora wykonuj na adresie `http://localhost:8000/?auth-emulator=1`. Zwykły adres `http://localhost:8000` korzysta z rzeczywistego projektu Firebase DoMiary! i tworzy rzeczywiste konta.

### Publikacja na Firebase Hosting

Uruchom `node --test`, następnie `npm run prepare:hosting`, aby przygotować katalog `.hosting-public/` z plikami aplikacji. Z autoryzowanym Firebase CLI (`firebase login`) wykonaj `firebase deploy --only hosting --project spincup`. Konfiguracja kieruje wdrożenie do witryny `domiary` w istniejącym projekcie Firebase. Po publikacji sprawdź wersję, kalkulator, sekcję konta i działanie PWA na [domiary.web.app](https://domiary.web.app/). Sam push do GitHuba nie publikuje nowej wersji na Firebase Hosting.

GitHub Pages i nowy adres mają osobne lokalne dane PWA. Przed zmianą adresu zakończ rozpoczęte zawody na starym adresie, wyeksportuj archiwum JSON i zaimportuj je na nowym adresie. Zainstaluj PWA ponownie z nowej witryny. Stary adres pozostaje dostępny do przeniesienia lokalnych danych.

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

| Podetap | Zakres | Status |
| --- | --- | --- |
| **0.7.1** | Projekt Firebase Spark, Firestore, Authentication, rejestracja aplikacji webowej | Skonfigurowane 19.12.2026 |
| **0.7.2** | Rejestracja i obsługa konta w GUI DoMiary!, trwała sesja | Implementacja i test integracyjny Chrome z emulatorem zaliczone 20.12.2026. W 0.7.2.2 przeniesienie na Firebase Hosting i udostępnienie logowania do prób z rzeczywistym kontem |
| **0.7.3** | Izolacja danych kont, migracja archiwów, automatyczna synchronizacja online i offline | Do wykonania |
| **0.7.4** | Automatyczne niezależne kopie zapasowe, odtwarzanie i testy całości | Do wykonania |

Logowanie udostępniono na nowym adresie Firebase Hosting do testów. Na etapie 0.7.2 Firestore jest nadal zamknięty dla klientów, a test konta nie potwierdza jeszcze bezpieczeństwa danych rankingowych w chmurze. Test emulatora obejmuje rejestrację, weryfikację adresu e-mail, reset hasła, błędne hasło, trwałą sesję po restarcie offline, wylogowanie i zachowanie lokalnych połowów oraz archiwum. Test prawdziwej poczty z projektu `spincup` należy wykonać z kontem testowym na nowym adresie przed wdrożeniem synchronizacji.

### Zakres funkcji i konto sędziego

Kalkulator pozostaje dostępny od razu po uruchomieniu. Konto sędziego jest opcjonalne i umożliwia korzystanie z danych zapisanych w chmurze. Na etapie 0.7 oba tryby są bezpłatne.

| Funkcjonalność | Bez logowania | Po zalogowaniu |
| --- | :---: | :---: |
| Kalkulator i ustawienia punktacji | ✅ | ✅ |
| Prowadzenie i edycja rankingu | ✅ | ✅ |
| Przeglądanie i korekta zakończonych zawodów | ✅ | ✅ |
| Praca offline i autozapis lokalny | ✅ | ✅ |
| Eksport PNG, PDF, Excel oraz przenoszenie archiwum JSON | ✅ | ✅ |
| Automatyczny zapis rankingów na serwerze | — | ✅ |
| Synchronizacja i dostęp do rankingów na innych urządzeniach | — | ✅ |
| Odzyskanie danych zsynchronizowanych z kontem po utracie lokalnego zapisu | — | ✅ |

- W ustawieniach udostępnij sekcję konta z logowaniem, informacją o zalogowanym użytkowniku i wylogowaniem. Podstawową metodą logowania w 0.7 jest adres e-mail i hasło, obsługiwane przez Firebase Authentication. Logowanie Google lub Apple można rozważyć w późniejszych etapach.
- Umożliw bezpłatną rejestrację, potwierdzenie adresu e-mail i samodzielne odzyskanie hasła przez link wysłany na e-mail. Formularze i wiadomości powinny być po polsku. Hasła obsługuje Firebase Authentication. DoMiary! nie zapisuje ich w swojej bazie, IndexedDB, archiwach ani logach. Sesja konta powinna być zapamiętana na zaufanym urządzeniu, z możliwością wylogowania. Do tworzenia konta, pierwszego logowania i odzyskania hasła potrzebne jest połączenie z internetem. Zapewnij ciągłość lokalnej pracy przy utracie połączenia.
- Loginem jest adres e-mail użytkownika. Na zaufanym urządzeniu odświeżenie strony, zamknięcie aplikacji, restart telefonu oraz ponowne odzyskanie połączenia nie powinny wymuszać logowania. Ponowne podanie danych jest potrzebne na nowym urządzeniu lub w nowym profilu przeglądarki, po wylogowaniu, utracie lokalnej sesji (np. po wyczyszczeniu danych witryny) albo unieważnieniu sesji przez Firebase, np. po zmianie hasła. Zainstalowana PWA z osobną przestrzenią danych może wymagać pierwszego logowania niezależnie od przeglądarki. Zapisane lokalnie wyniki oczekujące na synchronizację zachowaj do ponownego zalogowania do właściwego konta.
- Domyślnie przechowuj rankingi jako prywatne dane konta sędziego. Publiczny dostęp i ranking LIVE stanowią zakres etapu 0.8.
- Przy pierwszym logowaniu umożliw przypisanie istniejących lokalnych rankingów do konta. Pokaż zakres przenoszonych danych, zachowaj ich UUID i przeprowadź scalanie z istniejącym archiwum konta. Dane lokalne i dane innych kont nie mogą być automatycznie mieszane.
- Zapewnij wyraźne rozróżnienie danych konta przy zmianie użytkownika na wspólnym urządzeniu. Uwzględnij sesję offline i zmiany oczekujące na wysłanie przy wylogowaniu.

### Technologia i koszty

- Stan konfiguracji Firebase po zmianie nazwy 20.12.2026: projekt „DoMiary!” (niezmienny identyfikator `spincup`) na planie Spark, aplikacja webowa „DoMiary! Web”, Firestore Standard z bazą `(default)` w regionie `europe-central2` (Warszawa) i włączony dostawca logowania Email/Password. [Konsola projektu](https://console.firebase.google.com/project/spincup/overview). Opublikowane reguły Firestore blokują wszystkie odczyty i zapisy klientów do czasu wdrożenia modelu danych i reguł dostępu do poszczególnych kont. W projekcie utworzono dodatkową witrynę Firebase Hosting `domiary` z adresem `https://domiary.web.app`, dodanym do autoryzowanych domen Authentication. Linki weryfikacji i resetowania hasła kierują po wykonaniu operacji z powrotem do aplikacji. Kopie zarządzane nie są włączone. Nadawca wiadomości weryfikacyjnych i resetu hasła to „DoMiary!”. Identyfikator projektu, domyślna baza Firestore i adresy usług Firebase pozostają związane z istniejącą konfiguracją.
- Preferowany backend to Firebase w darmowym planie Spark, z Firebase Authentication do obsługi kont i Cloud Firestore do zapisu danych. Aplikacja webowa komunikuje się z Firebase przez HTTPS i SDK. Nie potrzeba własnego serwera aplikacyjnego do podstawowej synchronizacji. Ostateczny wybór potwierdź po sprawdzeniu warunków bezpłatnego planu i możliwości wykonania automatycznych kopii zapasowych.
- Priorytetem jest uruchomienie 0.7 bez stałych kosztów i bez podłączania rozliczeń płatnych. Monitoruj limity i obsłuż ich przekroczenie jak czasową niedostępność synchronizacji. Stan lokalny i możliwość prowadzenia zawodów muszą pozostać dostępne.
- Frontend z obsługą konta jest publikowany w Firebase Hosting, dostępnych bez opłat w limitach planu Spark. Kod źródłowy jest nadal rozwijany na GitHubie. Stara witryna GitHub Pages zachowuje lokalną funkcjonalność i umożliwia przeniesienie archiwum JSON na nowy adres.
- Według dokumentacji sprawdzonej 19.12.2026 darmowy Firestore oferuje 1 GiB danych, 50 tys. odczytów i po 20 tys. zapisów oraz usunięć dziennie. Zarządzane kopie zapasowe i odtwarzanie wymagają włączenia rozliczeń. Supabase Free był rozważany jako alternatywa z PostgreSQL, ale uwzględnij wstrzymywanie nieaktywnego projektu po tygodniu oraz brak zarządzanych kopii zapasowych na darmowym planie. Sprawdzaj aktualne warunki przed uruchomieniem usług.
- Źródła techniczne i cenniki: [Firebase Spark i Blaze](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [logowanie e-mail i hasłem](https://firebase.google.com/docs/auth/web/password-auth), [obsługa kont](https://firebase.google.com/docs/auth/web/manage-users), [limity Firestore](https://firebase.google.com/docs/firestore/pricing), [kopie Firestore](https://firebase.google.com/docs/firestore/backups), [limity Firebase Hosting](https://firebase.google.com/docs/hosting/usage-quotas-pricing), [Supabase](https://supabase.com/pricing).
- Kod i konfiguracja dostępu muszą zapewniać izolację danych każdego sędziego. Reguły dostępu Firestore sprawdzają tożsamość zalogowanego użytkownika i jego uprawnienia do konkretnego zasobu. Ogranicz rozmiar i waliduj strukturę zapisu, przetestuj odmowę dostępu do danych innego konta. Dane administracyjne i klucze prywatne nie mogą trafić do publicznego repozytorium lub przeglądarki.

### Synchronizacja, integralność i odzyskiwanie

- Każdy zatwierdzony wynik trafia najpierw do lokalnego IndexedDB. Automatycznie synchronizuj aktywne i zakończone rankingi zalogowanego sędziego, łącznie z wynikami, zmianami nazw, korektami, szczegółami połowów, regułami zawodów i usunięciami. Niezatwierdzony wpis w kalkulatorze pozostaje lokalny.
- Kolejka zmian oczekujących na synchronizację musi być trwała. Zapisuj ją razem z danymi lokalnymi, aby zamknięcie aplikacji przy braku sieci nie gubiło oczekujących operacji. Po odzyskaniu połączenia synchronizuj automatycznie, również po ponownym otwarciu DoMiary!.
- Wyświetlaj dyskretny stan synchronizacji, rozróżniając zapis potwierdzony przez serwer, zmiany oczekujące oraz błędy. Dopiero potwierdzenie serwera oznacza, że dany wynik można odtworzyć z konta po utracie urządzenia.
- Zachowuj UUID i stosuj rewizje przy zapisie. Ponowienie operacji nie może tworzyć kopii wyniku. Jeśli dwa urządzenia zmienią ten sam ranking, zachowaj dane potrzebne do rozstrzygnięcia konfliktu. Unikaj niejawnego nadpisywania nowszych wyników. Usunięcia muszą być synchronizowane w taki sposób, aby starszy zapis z innego urządzenia nie przywracał automatycznie usuniętego rankingu.
- Zapewnij odtworzenie rankingów konta po reinstalacji, zmianie telefonu lub zalogowaniu na innym urządzeniu. Ustal sposób dostępu do aktywnego rankingu, gdy na nowym urządzeniu istnieje już lokalny ranking.
- Zorganizuj automatyczne kopie zapasowe bazy niezależne od synchronizacji. Plan Spark nie oferuje zarządzanych kopii Firestore, więc przed wdrożeniem produkcyjnym ustal mechanizm okresowego kopiowania danych do prywatnego, niezależnego miejsca i procedurę odtworzenia. Ustal częstotliwość, retencję i koszty. Nie uzależniaj zabezpieczenia danych od ręcznego eksportu JSON przez sędziego.
- Przed przejściem do LIVE zweryfikuj logowanie, izolację kont, synchronizację online i offline, migrację lokalnego archiwum, ponowienia, konflikty i usunięcia między urządzeniami, odtworzenie danych po utracie lokalnego zapisu oraz odtworzenie niezależnej kopii zapasowej.

### Przyszłe finansowanie DoMiary!

- Rozróżnienie trybu lokalnego i trybu z kontem stanowi punkt wyjścia do ewentualnego przyszłego modelu bezpłatnego i płatnego. Logowanie w 0.7 nie wymaga opłaty. Subskrypcje, płatności, cennik i zakres przyszłego planu Premium pozostają do ustalenia w późniejszym etapie.
- Projektuj funkcje konta tak, aby w przyszłości można było przypisywać użytkownikom uprawnienia do dodatkowych usług. Dostęp do płatnych funkcji powinien być kontrolowany również po stronie backendu.
- Firebase umożliwia komercyjne korzystanie z usług zgodnie z [warunkami Firebase](https://firebase.google.com/terms). Przy komercjalizacji sprawdź warunki hostingu i dystrybucji. GitHub Pages ogranicza hosting komercyjnego SaaS, a jego regulamin dopuszcza m.in. darowizny i crowdfunding. Frontend z obsługą konta został przeniesiony na Firebase Hosting w 0.7.2.2. Używaj logowania obsługiwanego przez dostawcę tożsamości i uwzględnij [ograniczenia GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) dotyczące wrażliwych transakcji.
- Przed wydaniem 1.0 ponownie oceń dystrybucję przez App Store i Google Play, koszty infrastruktury i potrzeby użytkowników.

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
| **0.6** | Instalowalna PWA, przycisk instalacji, uruchamianie offline, testy telefonu, tabletu i komputera | Zaimplementowane. Testy Chrome i instalacja na iPhonie potwierdzone. Dalsze próby mobilne do wykonania |
| **0.7** | Bezpłatny tryb lokalny i opcjonalne konto sędziego, backend, automatyczna synchronizacja i kopie zapasowe rankingów, odzyskiwanie danych | 0.7.1 skonfigurowane, 0.7.2 z logowaniem na Firebase Hosting od 0.7.2.2. Testy rzeczywistego konta, następnie 0.7.3 i 0.7.4 |
| **0.8** | Ranking LIVE, publiczny link i QR | Plan |
| **0.9** | Baza zawodników i teamów, listy startowe, zawody niezależne, historia i regulamin zawodów | Plan |
| **0.10** | Zawody wieloturowe, cykle, rankingi roczne i wieloletnie, odpisy tur | Plan |
| **1.0** | Wydanie produkcyjne po testach regresji, integralności danych i próbach terenowych | Plan |
| **Bez przypisanej wersji** | Widok zawodnika z kalkulatorem kontrolnym, podglądem LIVE i dostępem do publicznego archiwum. Ewentualny model płatnych usług | Plan długoterminowy |

## Wskazówki dla agenta

- Rozwijaj wersję webową w HTML, CSS i JavaScript, z Firebase Hosting jako hostingiem frontendu i GitHubem jako repozytorium kodu. Wydzielaj punktację i klasyfikację stopniowo, tak by można je było uruchamiać niezależnie od DOM i zapisu danych. Zachowuj polskie etykiety, angielskie identyfikatory w kodzie i milimetry w modelu.
- Zachowuj zgodność z zapisanymi ustawieniami podczas zmian schematu. Zmiany punktacji i zapisu weryfikuj istniejącymi testami z `node:test` i dodawaj przypadki dla nowych reguł.
- Kolejne etapy powinny zachować możliwość odczytania archiwów zapisanych w IndexedDB. Backend wprowadzamy w 0.7, aby zabezpieczyć dane i synchronizować je między urządzeniami przed publikacją LIVE. Preferowany Firebase Spark wymaga potwierdzenia możliwości realizacji kopii zapasowych bez stałych kosztów.
- Przeglądy architektury są planowane po etapach 0.4, 0.7, 0.8 i 0.10. Potrzebę zmiany frameworka lub wprowadzenia TypeScriptu oceń wtedy według złożoności kodu. Do decyzji o aplikacji natywnej na iOS i Androida wróć po sprawdzeniu wersji webowej w terenie.
