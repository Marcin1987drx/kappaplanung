# 📚 System Dokumentów - Nowe Funkcje

## Zaimplementowane ulepszenia (bez LLM!)

### 1. 📊 Statystyki i wizualizacje
- **Ogólne statystyki**: liczba dokumentów, łączny rozmiar, średnie wartości
- **Wykres kategorii**: dystrybucja dokumentów po typach (specyfikacja, rysunek, norma, etc.)
- **Języki dokumentów**: wykryte języki (PL/EN/DE) z prostą heurystyką
- **Timeline**: aktywność dodawania dokumentów w ostatnich 30 dniach
- **Top tagi**: najczęściej używane tagi z licznikami
- **Top numery**: wykryte normy (ISO, DIN, EN), numery SAP i projektów
- **Słowa kluczowe**: najczęstsze terminy techniczne w dokumentach

### 2. 🔍 Auto-ekstrakcja metadanych (bez AI!)
Każdy dokument jest automatycznie analizowany i wyciągane są:
- **Liczba stron** (dla PDF/Word)
- **Liczba słów**
- **Wykryty język** (polski/angielski/niemiecki)
- **Daty** (format DD.MM.YYYY, YYYY-MM-DD, etc.)
- **Numery**: 
  - Normy: ISO 9001, DIN EN 1090, EN 1090-2
  - Numery SAP: 10-cyfrowe kody
  - Oznaczenia projektów: PRJ-1234, P-5678
- **Słowa kluczowe**: automatycznie wykryte najważniejsze terminy

### 3. 🏷️ Auto-tagowanie
System automatycznie sugeruje tagi na podstawie:
- **Kategorii dokumentu**
- **Nazwy pliku**
- **Treści dokumentu**

Wykrywane tagi:
- Technologie: `spawanie`, `lakierowanie`, `montaż`
- Typy: `procedura`, `instrukcja`, `raport`, `checklist`
- Priorytety: `ważne`, `aktualizacja`
- Normy: automatycznie gdy wykryto ISO/DIN/EN

### 4. ⚡ Szybki podgląd (Quick Preview)
Kliknij ikonę ⚡ przy dokumencie aby zobaczyć:
- Podstawowe informacje (kategoria, rozmiar, liczba stron/słów)
- Wykryty język
- Wszystkie tagi
- **Kluczowe informacje**: wyodrębnione normy, numery SAP, daty
- **Słowa kluczowe**: najważniejsze terminy z dokumentu
- Fragment treści (pierwsze 500 znaków)

### 5. 🔗 Powiązane dokumenty
Kliknij ikonę 🔗 aby zobaczyć dokumenty podobne do aktualnego.

**Algorytm dopasowania** (punktacja):
- +10 pkt: ten sam projekt
- +8 pkt: ta sama część projektu
- +5 pkt: ta sama kategoria (specyfikacja/rysunek/etc.)
- +2 pkt: każdy wspólny tag
- +3 pkt: podobna data (±7 dni)
- +1 pkt: ten sam język
- +3 pkt: każdy wspólny numer/norma

Wyświetla **powody powiązania** dla każdego dokumentu.

### 6. 🔎 Lepsze wyszukiwanie
- **Full-text search**: wyszukiwanie w treści dokumentów (nie tylko w nazwie)
- **Highlight fragmentów**: pokazuje znalezione fragmenty z kontekstem
- **Wyszukiwanie case-insensitive**
- **Filtry**: kategoria, tagi
- **Wskaźniki**: dokument oznaczony 🔍 gdy znaleziono w treści, # gdy zawiera normy

### 7. 📈 Rozszerzone metadane w UI
Każdy dokument wyświetla:
- 📄 Liczbę stron
- 🌐 Wykryty język
- ✍️ Liczbę słów (w tysiącach)
- Fragment treści gdy wyszukiwanie znalazło dopasowanie

## Jak używać

### Statystyki
1. Przejdź do **Dokumenty** w projekcie
2. Kliknij przycisk **📊 Statystyki**
3. Przełączaj między:
   - **Przegląd**: wykresy, timeline, ogólne statystyki
   - **Słowa kluczowe**: najczęstsze terminy
   - **Numery i normy**: wykryte ISO, DIN, SAP

### Szybki podgląd
1. Znajdź dokument na liście
2. Kliknij ikonę **⚡ (Zap)** po prawej stronie
3. Zobacz wszystkie metadane i kluczowe informacje
4. Możesz przejść do pełnego podglądu przyciskiem "Otwórz dokument"

### Powiązane dokumenty
1. Kliknij ikonę **🔗 (Link2)** przy dokumencie
2. Otwiera się panel z dokumentami podobnymi
3. Każdy ma **score dopasowania** i listę powodów
4. Kliknij na powiązany dokument aby go podejrzeć

### Wyszukiwanie
1. Wpisz frazę w pole wyszukiwania
2. System przeszuka:
   - Nazwy dokumentów
   - Opisy
   - **Treść dokumentów** (PDF, Word, Excel)
3. Dokumenty ze znalezionym tekstem oznaczone 🔍
4. Pod dokumentem widoczny fragment z wyróżnionym tekstem

## Endpointy API

### GET `/api/dokumenty/stats`
Statystyki dokumentów
- Query params: `projektId`, `czescId`
- Zwraca: kompletne statystyki z wykresami

### GET `/api/dokumenty/[id]/related`
Powiązane dokumenty
- Zwraca: dokumenty podobne ze score dopasowania

### POST `/api/dokumenty`
Upload dokumentu - **automatycznie**:
- Parsuje treść (PDF/Word/Excel)
- Wyciąga metadane (strony, słowa, język)
- Wykrywa daty i numery
- Generuje słowa kluczowe
- Sugeruje tagi

## Techniczne detale

### Parsowanie dokumentów
- **PDF**: `unpdf` (bez workerów, szybkie)
- **Word**: `mammoth` (tylko .docx)
- **Excel**: `xlsx` (wszystkie arkusze)
- **Tekst**: natywnie

### Wykrywanie języka
Prosta heurystyka:
- Polski: wykrywa ą, ć, ę, ł, ń, ó, ś, ź, ż
- Niemiecki: der, die, das, und, mit, von
- Angielski: the, and, of, to, in, is

### Ekstrakcja numerów
Regex patterns dla:
- Norm: `ISO 9001`, `DIN EN 1090`, `EN 1090-2`
- SAP: 10-cyfrowe numery, np. `1234567890`
- Projekty: `PRJ-1234`, `P-5678`

### Słowa kluczowe
- Tylko słowa > 4 znaki
- Pomija stopwords (oraz, jest, this, that, werden, etc.)
- Top 15 najczęstszych

## Przyszłe ulepszenia (opcjonalne)

- 🔄 Wersjonowanie dokumentów
- 👥 Historia wyświetleń
- 📎 Bulk operations (masowe tagowanie)
- 🎨 Lepsze miniaturki dla PDF (pierwsza strona)
- 📱 Responsywny widok mobilny
- 🗂️ Grupowanie dokumentów w foldery
- 🔔 Powiadomienia o nowych/zmienionych dokumentach
