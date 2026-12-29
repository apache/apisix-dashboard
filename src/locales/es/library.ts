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

export const esLibrary: LibraryMessages = {
  cascader: {
    placeholder: 'Elija una opción',
    clear: 'Borrar selección',
    searchHint: 'La búsqueda solo incluye las opciones cargadas.',
    results: 'Resultados de la búsqueda',
    branch: 'Tiene opciones secundarias',
    empty: 'No hay opciones',
    loading: 'Cargando opciones',
    error: 'No se pudieron cargar las opciones.',
    retry: 'Reintentar',
    level: ({ level, label }) => `${label}, nivel ${level}`,
  },
  code: {
    copy: 'Copiar código',
    copied: 'Copiado',
    copyError: 'Error al copiar. Inténtelo de nuevo.',
  },
  breadcrumb: { label: 'Ruta de navegación' },
  button: { loading: 'Cargando' },
  spinner: { label: 'Cargando' },
  steps: {
    label: 'Pasos',
    wait: 'Sin empezar',
    process: 'En curso',
    finish: 'Completado',
    error: 'Error',
  },
  numberField: { increment: 'Aumentar', decrement: 'Disminuir' },
  dialog: { close: 'Cerrar' },
  drawer: { close: 'Cerrar' },
  toast: { close: 'Cerrar', notifications: 'Notificaciones' },
  combobox: {
    empty: 'Sin resultados',
    clear: 'Borrar',
    toggle: 'Mostrar opciones',
    remove: 'Quitar',
    loading: 'Cargando opciones',
    error: 'No se pudieron cargar las opciones.',
    retry: 'Reintentar',
    loadMore: 'Cargar más',
  },
  select: { clear: 'Borrar' },
  fileUpload: {
    selectFile: 'Seleccionar archivo',
    selectFiles: 'Seleccionar archivos',
    selectedFiles: 'Archivos seleccionados',
    progress: 'Progreso de la carga de archivos',
    remove: ({ name }) => `Quitar ${name}`,
    invalidType: ({ name, accept }) =>
      `${name}: seleccione un archivo que coincida con ${accept}.`,
    tooLarge: ({ name, maxSize }) =>
      `${name}: el archivo debe tener como máximo ${maxSize} ${maxSize === 1 ? 'byte' : 'bytes'}.`,
    tooSmall: ({ name, minSize }) =>
      `${name}: el archivo debe tener al menos ${minSize} ${minSize === 1 ? 'byte' : 'bytes'}.`,
    tooMany: ({ maxFiles }) => `No seleccione más de ${maxFiles} archivos.`,
  },
  form: { optional: 'Opcional', moreInfo: 'Más información' },
  dataTable: {
    rowDetails: 'Detalles de la fila',
    expandRow: 'Expandir fila',
    collapseRow: 'Contraer fila',
    empty: 'No hay datos',
    filter: ({ label }) => `Filtrar ${label}`,
    filterActive: ({ label, count }) =>
      `Filtrar ${label}, ${count} seleccionados`,
    resetFilter: 'Restablecer',
  },
  pagination: {
    label: 'Paginación',
    results: 'Resultados:',
    range: ({ from, to, total }) => `${from}-${to} de ${total}`,
    pageSize: ({ size }) => `${size} / página`,
    pageSizeLabel: 'Filas por página',
    previous: 'Página anterior',
    next: 'Página siguiente',
    page: ({ page }) => `Página ${page}`,
  },
  datePicker: {
    placeholder: 'Elija una fecha',
    rangePlaceholder: 'Elija un intervalo de fechas',
    time: 'Hora',
    startTime: 'Hora de inicio',
    endTime: 'Hora de fin',
    presetsLabel: 'Intervalos rápidos',
  },
  relativeDateRangePicker: {
    absolute: 'Intervalo de tiempo absoluto',
    from: 'Desde',
    to: 'Hasta',
    apply: 'Aplicar',
    search: 'Buscar intervalos rápidos',
    presets: 'Intervalos rápidos',
    none: 'Ningún intervalo rápido coincide',
    browserTime: 'Hora del navegador',
    calendar: 'Seleccionar intervalo de tiempo',
    closeCalendar: 'Cerrar el calendario',
    openCalendarFor: ({ label }) => `Abrir el calendario, ${label}`,
    closeCalendarFor: ({ label }) => `Cerrar el calendario, ${label}`,
    understood:
      'Escriba una hora como now, now-5m (las unidades son m, h, d y w), o como una fecha, por ejemplo 2026-10-01 08:30.',
    endError: ({ label, reason }) => `${label}: ${reason}`,
    future: 'El intervalo no puede terminar en el futuro.',
    endBeforeStart: 'El intervalo debe terminar después de empezar.',
    tooLong: ({ days }) => `El intervalo no puede superar los ${days} días.`,
    last: ({ count, unit }) => {
      const name = { m: 'minuto', h: 'hora', d: 'día', w: 'semana' }[unit];
      return `Periodo reciente: ${count} ${name}${count === '1' ? '' : 's'}`;
    },
  },
};
