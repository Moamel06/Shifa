# Shifa Arabisch (شِفَاء)

Een moderne, gegamificeerde webapplicatie om stap voor stap **Modern Standaard Arabisch (MSA / الفُصْحَى)** te leren spreken en verstaan — zonder dialecten, met volledige Tashkeel, fonetische transliteratie, Nederlandse interface en ingebouwde neurale audio.

> **Designed and Programmed by Moamel**

## Functies
- **6 volledig uitgewerkte levels** (basis & voornaamwoorden, kennismaken, werkwoorden, vragen/tijd/getallen 1–20, stad/eten/drinken, en mini-dialogen).
- **162 vooraf gegenereerde MP3-audiobestanden** (`ar-SA-HamedNeural`) in `public/audio/` — werkt op elk apparaat en in elke browser, ook zonder lokaal Arabisch taalpakket (met Web Speech API als fallback).
- **Interactieve studiemodi:** 3D-flashcards, overzichtslijsten, getallen 1–20 raster en chat-stijl mini-dialogen.
- **Eindquizzen (10 vragen · 20 punten)** met gemengde vraagtypen (Arabisch→NL, NL→Arabisch, juiste reactie, Luister & Kies), confetti bij slagen (≥ 14/20) en **Fouten Oefenen**.
- **Gamification:** XP, 5 rangen (*Beginner* t/m *Meester*), dagelijkse reeks, 6 badges en lichte/donkere modus.
- **Beheerderspaneel:** realtime voortgangsoverzicht, volledige quizgeschiedenis, foutenlogboek, laatst-actief tijdstempel en wekelijks ontgrendelsysteem (met demo-optie om alle levels te openen).

## Lokaal draaien
```bash
npm install
npm run dev
```

## Productiebuild & controle
```bash
npm run lint
npm run build
```

## Arabische MP3-audio opnieuw genereren
Wanneer je nieuwe zinnen of levels toevoegt in `src/data/levels/`:
```bash
npm run generate-audio
```

## Beveiliging & Hosting
Zie [SECURITY.md](./SECURITY.md) voor het beveiligingsbeleid en de aandachtspunten rondom statische hosting op GitHub Pages.
