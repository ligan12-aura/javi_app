# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS with ES modules, no build step (same pattern as the user's teso_app). Hosted on GitHub Pages from the public repo `ligan12-aura/javi_app`. Data in Supabase (Postgres + Auth, row-level security per user) through supabase-js loaded from a CDN. Without Supabase keys configured, the app runs in local demo mode (localStorage). Installable as a PWA.

## Users

One psychologist ("Ps. Javi") running a private practice across three places: Centro Rehabilita-Sion, Colegio Bethelhouse and private patients. She uses it between sessions on her phone, and at a desk on a computer or tablet to plan the month and reconcile payments.

## Product Purpose

Keep the whole practice in one place: the agenda (sessions with time, place and patient), patient files, session notes separated by place, and the monthly count of sessions and payments per patient. Success: at the end of each month she can see, per patient and per place, how many sessions happened, what is owed and what was paid, without a spreadsheet.

## Positioning

Built around her three places of work. Every session, note and payment belongs to Rehabilita-Sion, Bethelhouse or Particular, so the app answers "how did this month go at each place" directly, which a generic calendar cannot.

## Operating Context

- Rehabilita-Sion publishes a monthly room schedule (Sala Niños, Sala Adultos y Adolescentes); her slots are marked in green. Sessions last one hour and recur weekly on fixed days.
- Bethelhouse is a school; private patients may be seen at home or in her own office.
- Billing varies per patient: some pay per session (price per session), others a fixed monthly fee.
- She switches between phone and computer, so data must sync (Supabase).

## Capabilities and Constraints

- Calendar like Google Calendar: month / week / day / agenda views; create, edit, move and cancel sessions; weekly recurrence; colour by place.
- Patient files: personal data, guardian/contact, place, billing mode and amount, clinical notes, history of sessions and payments.
- Session records (notas de sesión) listed separately for each place.
- Monthly control: sessions done / cancelled / no-show per patient, amount due, payments, balance; filter by place.
- Clinical data is sensitive: no real patient data in the repository; access only after sign-in; each user only sees their own rows.
- Spanish (Chile) UI, CLP currency, dates dd/mm.

## Brand Commitments

- Main colours white and pink (user's explicit requirement).
- Must work on phone, tablet and computer.

## Evidence on Hand

- `Horarios_Centro Sion_2026 -  Horario salas Diciembre 2026.pdf`: her December 2026 schedule at Rehabilita-Sion. Contains real patient names; it is imported locally and never committed.
- No logo, photos or testimonials exist; do not invent them.

## Product Principles

1. Place first: everything is filed under one of the three places.
2. Fast on a phone between sessions: adding a session or a note takes seconds.
3. The month is the unit of accounting.
4. Private by default.
