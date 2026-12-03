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

export const trLibrary: LibraryMessages = {
  cascader: {
    placeholder: 'Bir seçenek belirleyin',
    clear: 'Seçimi temizle',
    searchHint: 'Arama yalnızca yüklenen seçenekleri kapsar.',
    results: 'Arama sonuçları',
    branch: 'Alt seçenekleri var',
    empty: 'Seçenek yok',
    loading: 'Seçenekler yükleniyor',
    error: 'Seçenekler yüklenemedi.',
    retry: 'Yeniden dene',
    level: ({ level, label }) => `${label}, ${level}. düzey`,
  },
  code: {
    copy: 'Kodu kopyala',
    copied: 'Kopyalandı',
    copyError: 'Kopyalanamadı. Yeniden deneyin.',
  },
  breadcrumb: { label: 'Gezinti yolu' },
  button: { loading: 'Yükleniyor' },
  spinner: { label: 'Yükleniyor' },
  steps: {
    label: 'Adımlar',
    wait: 'Başlamadı',
    process: 'Devam ediyor',
    finish: 'Tamamlandı',
    error: 'Hata',
  },
  numberField: { increment: 'Artır', decrement: 'Azalt' },
  dialog: { close: 'Kapat' },
  drawer: { close: 'Kapat' },
  toast: { close: 'Kapat', notifications: 'Bildirimler' },
  combobox: {
    empty: 'Sonuç yok',
    clear: 'Temizle',
    toggle: 'Seçenekleri göster',
    remove: 'Kaldır',
    loading: 'Seçenekler yükleniyor',
    error: 'Seçenekler yüklenemedi.',
    retry: 'Yeniden dene',
    loadMore: 'Daha fazla yükle',
  },
  select: { clear: 'Temizle' },
  fileUpload: {
    selectFile: 'Dosya seç',
    selectFiles: 'Dosyaları seç',
    selectedFiles: 'Seçilen dosyalar',
    progress: 'Dosya yükleme ilerlemesi',
    remove: ({ name }) => `${name} dosyasını kaldır`,
    invalidType: ({ name, accept }) =>
      `${name}: ${accept} ile eşleşen bir dosya seçin.`,
    tooLarge: ({ name, maxSize }) =>
      `${name}: dosya en fazla ${maxSize} bayt olabilir.`,
    tooSmall: ({ name, minSize }) =>
      `${name}: dosya en az ${minSize} bayt olmalıdır.`,
    tooMany: ({ maxFiles }) => `En fazla ${maxFiles} dosya seçin.`,
  },
  form: { optional: 'İsteğe bağlı', moreInfo: 'Daha fazla bilgi' },
  dataTable: {
    rowDetails: 'Satır ayrıntıları',
    expandRow: 'Satırı genişlet',
    collapseRow: 'Satırı daralt',
    empty: 'Veri yok',
    filter: ({ label }) => `${label} sütununu filtrele`,
    filterActive: ({ label, count }) =>
      `${label} sütununu filtrele, ${count} seçili`,
    resetFilter: 'Sıfırla',
  },
  pagination: {
    label: 'Sayfalama',
    results: 'Sonuç:',
    range: ({ from, to, total }) => `${total} kaydın ${from}-${to} arası`,
    pageSize: ({ size }) => `${size} / sayfa`,
    pageSizeLabel: 'Sayfa başına satır',
    previous: 'Önceki sayfa',
    next: 'Sonraki sayfa',
    page: ({ page }) => `${page}. sayfa`,
  },
  datePicker: {
    placeholder: 'Tarih seçin',
    rangePlaceholder: 'Tarih aralığı seçin',
    time: 'Saat',
    startTime: 'Başlangıç saati',
    endTime: 'Bitiş saati',
    presetsLabel: 'Hızlı aralıklar',
  },
  relativeDateRangePicker: {
    absolute: 'Mutlak zaman aralığı',
    from: 'Başlangıç',
    to: 'Bitiş',
    apply: 'Uygula',
    search: 'Hızlı aralıklarda ara',
    presets: 'Hızlı aralıklar',
    none: 'Eşleşen hızlı aralık yok',
    browserTime: 'Tarayıcı saati',
    calendar: 'Zaman aralığı seçin',
    closeCalendar: 'Takvimi kapat',
    openCalendarFor: ({ label }) => `Takvimi aç, ${label}`,
    closeCalendarFor: ({ label }) => `Takvimi kapat, ${label}`,
    understood:
      'Zamanı now, now-5m (birimler m, h, d ve w) veya 2026-10-01 08:30 gibi bir tarih olarak yazın.',
    endError: ({ label, reason }) => `${label}: ${reason}`,
    future: 'Aralık gelecekte bitemez.',
    endBeforeStart: 'Aralık başlangıcından sonra bitmelidir.',
    tooLong: ({ days }) => `Aralık ${days} günden uzun olamaz.`,
    last: ({ count, unit }) =>
      `Son ${count} ${{ m: 'dakika', h: 'saat', d: 'gün', w: 'hafta' }[unit]}`,
  },
};
