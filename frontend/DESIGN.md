---
version: alpha
name: Stricken – Zuckerwatte
description: Eine ruhige, vertraute Strick-App in zartem Rosa. Beerenrosa trägt jede Aktion, Gold markiert nur das aktuelle Kapitel. Runde Schrift (Quicksand), Pillenformen, weiche Schatten. Hell und dunkel folgen der iPhone-Einstellung.
colors:
  background: "#fdf3f5"
  surface: "#fffafb"
  surface-soft: "#fbe7ee"
  foreground: "#3f2433"
  muted: "#7a556e"
  hairline: "#f1d9e2"
  primary: "#b0436e"
  on-primary: "#ffffff"
  gold: "#a07a35"
  gold-soft: "#f6ecd9"
  gold-text: "#7d5f26"
  danger: "#c0392b"
  dark-background: "#1c1217"
  dark-surface: "#271a21"
  dark-surface-soft: "#33222b"
  dark-foreground: "#f7e9ef"
  dark-muted: "#c3a3b4"
  dark-hairline: "#3d2a34"
  dark-primary: "#f08cb0"
  dark-on-primary: "#2a0f1c"
  dark-gold: "#d9b878"
  dark-gold-soft: "#3a2e1f"
  dark-gold-text: "#e6c88c"
  dark-danger: "#ff8a7a"
typography:
  display:
    fontFamily: Quicksand
    fontSize: 2.125rem
    fontWeight: 700
    lineHeight: 1.1
  title:
    fontFamily: Quicksand
    fontSize: 1.3125rem
    fontWeight: 700
  body:
    fontFamily: Quicksand
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.45
  caption:
    fontFamily: Quicksand
    fontSize: 0.8125rem
    fontWeight: 700
  counter:
    fontFamily: Quicksand
    fontSize: 1.75rem
    fontWeight: 700
rounded:
  sm: 14px
  md: 18px
  lg: 22px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    height: 44px
  counter-plus:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 64px
  group:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  chip-current:
    backgroundColor: "{colors.gold-soft}"
    textColor: "{colors.gold-text}"
    rounded: "{rounded.full}"
---

## Overview

Vertraut wie eine iOS-App, cozy wie ein Wollkorb. Die App wird beim Stricken benutzt: Hände voll, Blick kurz aufs Handy. Deshalb große Tipp-Flächen (mindestens 44 px), ein großer runder Plus-Knopf und klare Zahlen. Rosa ist die Stimmung, nicht die Dekoration.

## Colors

Zartes Rosa als Fläche, Beerenrosa (`primary`) nur für Aktionen und Fortschritt. Gold kennzeichnet ausschließlich das aktuelle Kapitel. Text und Zweittext halten mindestens 4,5:1 Kontrast, auch im Dark Mode. Der Dark Mode ist ein warmes Pflaumen-Schwarz, kein Grau.

## Typography

Eine Familie: Quicksand (selbst gehostet über @fontsource). Fett für Titel, 500 für Text, Zahlen immer `tabular-nums`.

## Layout

Gruppen wie in den iOS-Einstellungen: Zeilen in einer abgerundeten Fläche, getrennt durch Haarlinien, Abschnittslabels in Großbuchstaben darüber. 16 px Rand, auf dem iPad PDF und Zähler nebeneinander.

## Elevation & Depth

Weiche Schatten mit Versatz und rosa Tönung, nie harte Kanten.

## Shapes

Knöpfe, Zähler und Chips als Pillen, Gruppen mit 22 px Radius.

## Motion & Micro-interaction

Kurz und ruhig (150–250 ms, ease-out). Bewegung zeigt Zustände: Abhaken, Zählen, Wischen. `prefers-reduced-motion` wird respektiert.

## Components

shadcn/ui als Basis, antd-mobile für mobile Muster (Wischen zum Löschen). Meldungen über Sonner oben mittig, Einstellungen im Drawer (Vaul).

## Do's and Don'ts

- Do: Entwürfe zuerst als Bild zeigen.
- Do: Gold nur fürs aktuelle Kapitel.
- Don't: Emojis als Icons, Verlaufstext, Glas-Effekte, Seitenbalken an Karten.
