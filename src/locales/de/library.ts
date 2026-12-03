/**
 * Licensed to the Apache Software Foundation (ASF) under one or more
 * contributor license agreements.  See the NOTICE file distributed with
 * this work for additional information regarding copyright ownership.
 * The ASF licenses this file to You under the Apache License, Version 2.0
 * (the "License"); you may not use this file except in compliance with
 * the License.  You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import type { LibraryMessages } from '../library';

export const deLibrary: LibraryMessages = {
  cascader: {
    placeholder: 'Option auswählen',
    clear: 'Auswahl löschen',
    searchHint: 'Die Suche umfasst nur geladene Optionen.',
    results: 'Suchergebnisse',
    branch: 'Hat Unteroptionen',
    empty: 'Keine Optionen',
    loading: 'Optionen werden geladen',
    error: 'Optionen konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    level: ({ level, label }) => `${label}, Ebene ${level}`,
  },
  code: {
    copy: 'Code kopieren',
    copied: 'Kopiert',
    copyError: 'Kopieren fehlgeschlagen. Versuchen Sie es erneut.',
  },
  breadcrumb: { label: 'Brotkrümelnavigation' },
  button: { loading: 'Wird geladen' },
  spinner: { label: 'Wird geladen' },
  steps: {
    label: 'Schritte',
    wait: 'Nicht begonnen',
    process: 'In Bearbeitung',
    finish: 'Abgeschlossen',
    error: 'Fehler',
  },
  numberField: { increment: 'Erhöhen', decrement: 'Verringern' },
  dialog: { close: 'Schließen' },
  drawer: { close: 'Schließen' },
  toast: { close: 'Schließen', notifications: 'Benachrichtigungen' },
  combobox: {
    empty: 'Keine Ergebnisse',
    clear: 'Löschen',
    toggle: 'Optionen anzeigen',
    remove: 'Entfernen',
    loading: 'Optionen werden geladen',
    error: 'Optionen konnten nicht geladen werden.',
    retry: 'Erneut versuchen',
    loadMore: 'Mehr laden',
  },
  select: { clear: 'Löschen' },
  fileUpload: {
    selectFile: 'Datei auswählen',
    selectFiles: 'Dateien auswählen',
    selectedFiles: 'Ausgewählte Dateien',
    progress: 'Fortschritt des Datei-Uploads',
    remove: ({ name }) => `${name} entfernen`,
    invalidType: ({ name, accept }) =>
      `${name}: Wählen Sie eine Datei, die zu ${accept} passt.`,
    tooLarge: ({ name, maxSize }) =>
      `${name}: Die Datei darf höchstens ${maxSize} Byte groß sein.`,
    tooSmall: ({ name, minSize }) =>
      `${name}: Die Datei muss mindestens ${minSize} Byte groß sein.`,
    tooMany: ({ maxFiles }) => `Wählen Sie höchstens ${maxFiles} Dateien aus.`,
  },
  form: { optional: 'Optional', moreInfo: 'Weitere Informationen' },
  dataTable: {
    rowDetails: 'Zeilendetails',
    expandRow: 'Zeile aufklappen',
    collapseRow: 'Zeile zuklappen',
    empty: 'Keine Daten',
    filter: ({ label }) => `${label} filtern`,
    filterActive: ({ label, count }) => `${label} filtern, ${count} ausgewählt`,
    resetFilter: 'Zurücksetzen',
  },
  pagination: {
    label: 'Seitennavigation',
    results: 'Ergebnisse:',
    range: ({ from, to, total }) => `${from}-${to} von ${total}`,
    pageSize: ({ size }) => `${size} / Seite`,
    pageSizeLabel: 'Zeilen pro Seite',
    previous: 'Vorherige Seite',
    next: 'Nächste Seite',
    page: ({ page }) => `Seite ${page}`,
  },
  datePicker: {
    placeholder: 'Datum auswählen',
    rangePlaceholder: 'Zeitraum auswählen',
    time: 'Uhrzeit',
    startTime: 'Startzeit',
    endTime: 'Endzeit',
    presetsLabel: 'Schnellauswahl',
  },
  relativeDateRangePicker: {
    absolute: 'Absoluter Zeitraum',
    from: 'Von',
    to: 'Bis',
    apply: 'Anwenden',
    search: 'Schnellauswahl durchsuchen',
    presets: 'Schnellauswahl',
    none: 'Keine passende Schnellauswahl',
    browserTime: 'Browserzeit',
    calendar: 'Zeitraum auswählen',
    closeCalendar: 'Kalender schließen',
    openCalendarFor: ({ label }) => `Kalender öffnen, ${label}`,
    closeCalendarFor: ({ label }) => `Kalender schließen, ${label}`,
    understood:
      'Geben Sie eine Zeit als now, now-5m (die Einheiten sind m, h, d und w) oder als Datum wie 2026-10-01 08:30 an.',
    endError: ({ label, reason }) => `${label}: ${reason}`,
    future: 'Der Zeitraum darf nicht in der Zukunft enden.',
    endBeforeStart: 'Der Zeitraum muss nach seinem Beginn enden.',
    tooLong: ({ days }) =>
      `Der Zeitraum darf nicht länger als ${days} Tage sein.`,
    last: ({ count, unit }) => {
      const [one, many] = {
        m: ['Letzte Minute', 'Minuten'],
        h: ['Letzte Stunde', 'Stunden'],
        d: ['Letzter Tag', 'Tage'],
        w: ['Letzte Woche', 'Wochen'],
      }[unit];
      return count === '1' ? one : `Letzte ${count} ${many}`;
    },
  },
};
