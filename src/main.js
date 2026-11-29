import './styles/main.css';
import { SALON_CONFIG } from './config/salon.config.js';

const WIREFRAME_DATA = {
  business: {
    name: '[Nombre del salón]',
    shortDescription: '[Subtítulo breve del salón]',
    address: '[Dirección del salón]',
    googleMapsUrl: '#ubicacion-wireframe',
    phoneDisplay: '[Teléfono]',
    whatsappNumber: '000000000',
    instagramUrl: '#instagram-wireframe'
  },
  hours: [
    { days: '[Lunes a Viernes]', time: '[Horario mañana · tarde]' },
    { days: '[Sábados]', time: '[Horario mañana]' }
  ],
  booking: {
    provider: 'calcom',
    calEmbedUrl: '',
    fallbackLabel: '[Reservar cita]'
  },
  services: [
    {
      name: '[Servicio 01]',
      duration: '[Duración]',
      price: '[Precio]',
      description: '[Descripción opcional del servicio]',
      bookingUrl: ''
    },
    {
      name: '[Servicio 02]',
      duration: '[Duración]',
      price: '[Precio]',
      description: '',
      bookingUrl: ''
    },
    {
      name: '[Servicio 03]',
      duration: '[Duración]',
      price: '[Precio]',
      description: '',
      bookingUrl: ''
    }
  ]
};

const isWireframe =
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('preview') === 'wireframe';

const activeConfig = isWireframe ? WIREFRAME_DATA : SALON_CONFIG;
let selectedService = null;

function escapeHtml(value) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeHref(rawUrl) {
  const trimmed = cleanText(rawUrl);
  if (!trimmed) return '';
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function parseCalUrl(rawUrl) {
  const safe = sanitizeHref(rawUrl);
  if (!safe || safe.startsWith('#')) return null;
  try {
    const url = new URL(safe);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();

    let calOrigin = '';
    if (host === 'cal.com' || host === 'app.cal.com' || host.endsWith('.cal.com')) {
      calOrigin = 'https://app.cal.com';
    } else if (host === 'cal.eu' || host === 'app.cal.eu' || host.endsWith('.cal.eu')) {
      calOrigin = 'https://app.cal.eu';
    } else {
      return null;
    }

    const calLink = url.pathname.replace(/^\/+|\/+$/g, '');
    if (!calLink) return null;

    return {
      origin: calOrigin,
      calLink,
      cleanUrl: url.toString()
    };
  } catch {
    return null;
  }
}

let lastMountedCalKey = '';
let calMountSeq = 0;

function ensureCalLoader(calOrigin) {
  if (typeof window.Cal === 'function') return;

  (function (C, A, L) {
    const p = function (a, ar) {
      a.q.push(ar);
    };
    const d = C.document;
    C.Cal =
      C.Cal ||
      function () {
        const cal = C.Cal;
        const ar = arguments;
        if (!cal.loaded) {
          cal.ns = {};
          cal.q = cal.q || [];
          const script = d.createElement('script');
          script.src = A;
          script.async = true;
          d.head.appendChild(script);
          cal.loaded = true;
        }
        if (ar[0] === L) {
          const api = function () {
            p(api, arguments);
          };
          const namespace = ar[1];
          api.q = api.q || [];
          if (typeof namespace === 'string') {
            cal.ns[namespace] = cal.ns[namespace] || api;
            p(cal.ns[namespace], ar);
            p(cal, ['initNamespace', namespace]);
          } else {
            p(cal, ar);
          }
          return;
        }
        p(cal, ar);
      };
  })(window, `${calOrigin}/embed/embed.js`, 'init');
}

function mountCalInlineEmbed(container, calInfo) {
  const calKey = `${calInfo.origin}|${calInfo.calLink}`;
  const existingMount = container.querySelector('#cal-embed-mount');
  const existingFallback = container.querySelector('#cal-fallback-link');

  if (existingMount && existingFallback && lastMountedCalKey === calKey) {
    existingFallback.href = calInfo.cleanUrl;
    return;
  }

  lastMountedCalKey = calKey;
  container.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'space-y-3';

  const mountEl = document.createElement('div');
  mountEl.id = 'cal-embed-mount';
  mountEl.className = 'cal-embed-mount';

  const fallbackRow = document.createElement('div');
  fallbackRow.className = 'flex justify-end';

  const fallbackLink = document.createElement('a');
  fallbackLink.id = 'cal-fallback-link';
  fallbackLink.href = calInfo.cleanUrl;
  fallbackLink.target = '_blank';
  fallbackLink.rel = 'noopener noreferrer';
  fallbackLink.className =
    'text-xs font-medium text-[var(--color-muted)] underline underline-offset-4 hover:text-[var(--color-ink)]';
  fallbackLink.textContent = '¿Problemas para ver el calendario? Abrir en nueva pestaña';

  fallbackRow.appendChild(fallbackLink);
  wrapper.appendChild(mountEl);
  wrapper.appendChild(fallbackRow);
  container.appendChild(wrapper);

  ensureCalLoader(calInfo.origin);
  const ns = `salon_${++calMountSeq}`;
  window.Cal('init', ns, { origin: calInfo.origin });
  window.Cal.ns[ns]('inline', {
    elementOrSelector: '#cal-embed-mount',
    calLink: calInfo.calLink,
    config: {
      layout: 'month_view',
      theme: 'light'
    }
  });
  window.Cal.ns[ns]('ui', {
    theme: 'light',
    hideEventTypeDetails: false,
    layout: 'month_view'
  });
}

function buildWhatsappHref(whatsappNumber, serviceName) {
  const digits = cleanText(whatsappNumber).replace(/\D+/g, '');
  if (!digits) return '';
  const text = serviceName
    ? `Hola, me gustaría pedir cita para: ${serviceName}`
    : 'Hola, me gustaría pedir cita.';
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function renderHeader() {
  const header = document.getElementById('salon-header');
  if (!header) return;

  const b = activeConfig.business || {};
  const name = cleanText(b.name);
  const shortDesc = cleanText(b.shortDescription);
  const address = cleanText(b.address);
  const mapsUrl = sanitizeHref(b.googleMapsUrl);
  const phoneDisplay = cleanText(b.phoneDisplay);
  const telDigits = phoneDisplay.replace(/[^\d+]/g, '');
  const waHref = buildWhatsappHref(b.whatsappNumber, '');
  const firstHours = Array.isArray(activeConfig.hours)
    ? activeConfig.hours.find((h) => cleanText(h?.time))
    : null;
  const hoursSnippet = firstHours ? cleanText(firstHours.time).replace(/\s*\(.*?\)\s*/g, '') : '';

  const hasContent = name || shortDesc || address || phoneDisplay || waHref;
  if (!hasContent) {
    header.classList.add('hidden');
    return;
  }

  header.classList.remove('hidden');

  const addressHtml = address
    ? mapsUrl
      ? `<a href="${escapeHtml(mapsUrl)}" ${mapsUrl.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'} class="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink)] hover:underline underline-offset-4">
          <svg class="h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><circle cx="12" cy="11" r="3"/></svg>
          <span>${escapeHtml(address)}</span>
        </a>`
      : `<p class="text-xs font-medium text-[var(--color-muted)]">${escapeHtml(address)}</p>`
    : '';

  const actions = [];
  if (phoneDisplay && telDigits) {
    actions.push(
      `<a href="${isWireframe ? '#telefono-wireframe' : `tel:${escapeHtml(telDigits)}`}" class="btn-pill-secondary badge-pill tabular-nums">Llamar &middot; ${escapeHtml(phoneDisplay)}</a>`
    );
  }
  if (waHref) {
    actions.push(
      `<a href="${isWireframe ? '#whatsapp-wireframe' : escapeHtml(waHref)}" ${isWireframe ? '' : 'target="_blank" rel="noopener noreferrer"'} class="btn-pill-secondary badge-pill">WhatsApp</a>`
    );
  }
  actions.push(
    `<a href="#servicios" class="btn-pill-primary badge-pill">Reservar cita</a>`
  );

  header.innerHTML = `
    <div class="ios-card p-6 space-y-5">
      <div class="flex items-start gap-4">
        <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-[var(--color-ink)] text-[var(--color-surface)] shadow-md" aria-hidden="true">
          <svg class="h-7 w-7" viewBox="0 0 64 64" fill="none">
            <circle cx="23" cy="41" r="6.5" stroke="currentColor" stroke-width="3.8"/>
            <circle cx="41" cy="41" r="6.5" stroke="currentColor" stroke-width="3.8"/>
            <path d="M27.5 36.5L42 16" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>
            <path d="M36.5 36.5L22 16" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>
          </svg>
        </div>
        <div class="min-w-0 flex-1 space-y-1">
          ${shortDesc ? `<p class="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--color-muted)]">${escapeHtml(shortDesc)}</p>` : ''}
          ${name ? `<h1 class="font-editorial text-[34px] leading-[1.02] tracking-tight text-[var(--color-ink)] sm:text-[38px]">${escapeHtml(name)}</h1>` : ''}
          <div class="flex flex-wrap items-center gap-2 pt-1">
            ${
              hoursSnippet
                ? `<span class="meta-chip tabular-nums">
                    <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                    ${escapeHtml(hoursSnippet)}
                  </span>`
                : ''
            }
            ${addressHtml}
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t ios-divider pt-4">
        ${actions.join('')}
      </div>
    </div>
  `;
}

function renderServices() {
  const listEl = document.getElementById('services-list');
  const countEl = document.getElementById('services-count');
  if (!listEl) return;

  const services = Array.isArray(activeConfig.services)
    ? activeConfig.services.filter((s) => cleanText(s?.name))
    : [];

  if (countEl) {
    countEl.textContent = services.length > 0 ? `${services.length} servicios` : '';
  }

  if (services.length === 0) {
    listEl.innerHTML = `
      <div class="ios-card p-5 text-sm text-[var(--color-muted)]">
        Servicios disponibles próximamente.
      </div>
    `;
    return;
  }

  const rowsHtml = services
    .map((srv, idx) => {
      const name = cleanText(srv.name);
      const duration = cleanText(srv.duration);
      const price = cleanText(srv.price);
      const desc = cleanText(srv.description);
      const isSelected = selectedService && selectedService.name === srv.name;

      return `
        <article class="service-row ${isSelected ? 'is-selected' : ''} flex items-center justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5">
          <div class="min-w-0 flex-1 space-y-1.5">
            <h3 class="text-[16px] font-bold tracking-tight text-[var(--color-ink)] leading-snug">${escapeHtml(name)}</h3>
            <div class="flex flex-wrap items-center gap-2">
              ${
                duration
                  ? `<span class="meta-chip tabular-nums">
                      <svg class="h-3 w-3 opacity-75" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M12 7v5l3 2"/></svg>
                      ${escapeHtml(duration)}
                    </span>`
                  : ''
              }
              ${desc ? `<span class="text-xs text-[var(--color-muted)]">${escapeHtml(desc)}</span>` : ''}
            </div>
          </div>

          <div class="flex items-center gap-3.5 shrink-0">
            ${price ? `<span class="text-xl font-extrabold tracking-tight text-[var(--color-ink)] tabular-nums badge-pill sm:text-2xl">${escapeHtml(price)}</span>` : ''}
            <button type="button" data-service-index="${idx}" class="${isSelected ? 'btn-pill-secondary' : 'btn-pill-primary'} badge-pill">
              ${isSelected ? 'Elegido ✓' : 'Reservar'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  listEl.innerHTML = `<div class="ios-card divide-y ios-divider overflow-hidden">${rowsHtml}</div>`;

  listEl.querySelectorAll('[data-service-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-service-index'));
      const targetService = services[idx];
      if (!targetService) return;
      selectedService = targetService;
      renderServices();
      renderBookingSection();
      const bookingSection = document.getElementById('reservar');
      if (bookingSection) bookingSection.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function renderBookingSection() {
  const container = document.getElementById('booking-container');
  const activeLabel = document.getElementById('active-service-label');
  const secondaryActions = document.getElementById('booking-secondary-actions');
  if (!container) return;

  const booking = activeConfig.booking || {};
  const provider = booking.provider === 'external' ? 'external' : 'calcom';
  const rawTargetUrl = cleanText(selectedService?.bookingUrl) || cleanText(booking.calEmbedUrl);
  const safeTargetUrl = sanitizeHref(rawTargetUrl);
  const fallbackLabel = cleanText(booking.fallbackLabel) || 'Abrir calendario de reservas';

  if (activeLabel) {
    if (selectedService?.name) {
      const meta = [cleanText(selectedService.duration), cleanText(selectedService.price)]
        .filter(Boolean)
        .join(' · ');
      activeLabel.textContent = meta
        ? `Seleccionado: ${selectedService.name} (${meta})`
        : `Seleccionado: ${selectedService.name}`;
    } else {
      activeLabel.textContent = 'Selecciona un servicio arriba o elige hueco directamente en el calendario.';
    }
  }

  if (isWireframe) {
    lastMountedCalKey = '';
    container.innerHTML = `
      <div class="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed ios-divider p-6 text-center space-y-2">
        <span class="text-sm font-semibold">[Calendario de reservas embebido]</span>
        <p class="text-xs text-[var(--color-muted)] max-w-sm">
          ${selectedService ? `Cargando enlace para: ${escapeHtml(selectedService.name)}` : 'Aquí se cargará el embed oficial de Cal.com o enlace externo.'}
        </p>
      </div>
    `;
  } else if (!safeTargetUrl || safeTargetUrl.startsWith('#')) {
    lastMountedCalKey = '';
    container.innerHTML = `
      <div class="flex flex-col items-center py-6 px-3 text-center space-y-4">
        <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[rgba(17,17,17,0.06)] text-[var(--color-ink)]" aria-hidden="true">
          <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <rect x="3" y="4" width="18" height="17" rx="3"/>
            <path stroke-linecap="round" d="M8 2v4M16 2v4M3 10h18"/>
          </svg>
        </div>
        <div class="space-y-1.5">
          <p class="text-base font-bold tracking-tight text-[var(--color-ink)]">Reserva online disponible muy pronto</p>
          <p class="text-xs text-[var(--color-muted)] max-w-xs mx-auto leading-relaxed">
            Estamos terminando de conectar la agenda. Muy pronto podrás elegir tu hora al instante sin llamadas.
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-[var(--color-muted)]">
          <span class="meta-chip">1. Elige servicio</span>
          <span aria-hidden="true">&rarr;</span>
          <span class="meta-chip">2. Elige hora</span>
          <span aria-hidden="true">&rarr;</span>
          <span class="meta-chip">3. Confirmación</span>
        </div>
      </div>
    `;
  } else {
    const calInfo = provider === 'calcom' ? parseCalUrl(safeTargetUrl) : null;
    if (calInfo) {
      mountCalInlineEmbed(container, calInfo);
    } else {
      lastMountedCalKey = '';
      container.innerHTML = `
        <div class="py-6 text-center space-y-4">
          <p class="text-sm text-[var(--color-muted)]">
            Pulsa el botón para elegir día y hora en nuestra agenda externa.
          </p>
          <a href="${escapeHtml(safeTargetUrl)}" target="_blank" rel="noopener noreferrer" class="btn-pill-primary badge-pill">
            ${escapeHtml(fallbackLabel)}
          </a>
        </div>
      `;
    }
  }

  if (secondaryActions) {
    const waHref = buildWhatsappHref(activeConfig.business?.whatsappNumber, selectedService?.name);
    if (waHref) {
      secondaryActions.innerHTML = `
        <a href="${isWireframe ? '#whatsapp-wireframe' : escapeHtml(waHref)}" ${isWireframe ? '' : 'target="_blank" rel="noopener noreferrer"'} class="btn-pill-secondary badge-pill">
          Pedir cita o consultar por WhatsApp
        </a>
      `;
    } else {
      secondaryActions.innerHTML = '';
    }
  }
}

function renderFooter() {
  const footer = document.getElementById('salon-footer');
  if (!footer) return;

  const b = activeConfig.business || {};
  const hours = Array.isArray(activeConfig.hours)
    ? activeConfig.hours.filter((h) => cleanText(h?.days) || cleanText(h?.time))
    : [];

  const address = cleanText(b.address);
  const mapsUrl = sanitizeHref(b.googleMapsUrl);
  const phoneDisplay = cleanText(b.phoneDisplay);
  const telDigits = phoneDisplay.replace(/[^\d+]/g, '');
  const instagramUrl = sanitizeHref(b.instagramUrl);
  const name = cleanText(b.name);

  if (hours.length === 0 && !address && !phoneDisplay && !instagramUrl) {
    footer.classList.add('hidden');
    return;
  }

  footer.classList.remove('hidden');

  const rows = [];

  hours.forEach((h) => {
    rows.push(`
      <div class="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
        <span class="text-[var(--color-muted)]">${escapeHtml(cleanText(h.days))}</span>
        <span class="font-semibold text-[var(--color-ink)] tabular-nums text-right">${escapeHtml(cleanText(h.time))}</span>
      </div>
    `);
  });

  if (address) {
    rows.push(`
      <div class="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
        <span class="text-[var(--color-muted)]">Ubicación</span>
        ${
          mapsUrl
            ? `<a href="${escapeHtml(mapsUrl)}" ${mapsUrl.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'} class="font-semibold text-[var(--color-ink)] underline decoration-[rgba(17,17,17,0.25)] underline-offset-4 text-right">${escapeHtml(address)}</a>`
            : `<span class="font-semibold text-[var(--color-ink)] text-right">${escapeHtml(address)}</span>`
        }
      </div>
    `);
  }

  if (phoneDisplay && telDigits) {
    rows.push(`
      <div class="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
        <span class="text-[var(--color-muted)]">Teléfono</span>
        <a href="${isWireframe ? '#telefono-wireframe' : `tel:${escapeHtml(telDigits)}`}" class="font-semibold text-[var(--color-ink)] tabular-nums hover:underline underline-offset-4">${escapeHtml(phoneDisplay)}</a>
      </div>
    `);
  }

  if (instagramUrl) {
    rows.push(`
      <div class="flex items-center justify-between gap-4 px-5 py-3.5 text-sm">
        <span class="text-[var(--color-muted)]">Instagram</span>
        <a href="${escapeHtml(instagramUrl)}" ${instagramUrl.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'} class="font-semibold text-[var(--color-ink)] underline decoration-[rgba(17,17,17,0.25)] underline-offset-4">Ver perfil</a>
      </div>
    `);
  }

  footer.innerHTML = `
    <h2 class="ios-section-label">Información práctica</h2>
    <div class="ios-card divide-y ios-divider overflow-hidden">
      ${rows.join('')}
    </div>
    ${name ? `<p class="pt-3 text-center text-[11px] font-medium text-[var(--color-muted)]">${escapeHtml(name)}</p>` : ''}
  `;
}

function init() {
  if (isWireframe) {
    const banner = document.getElementById('wireframe-banner');
    if (banner) banner.classList.remove('hidden');
  }

  renderHeader();
  renderServices();
  renderBookingSection();
  renderFooter();
}

document.addEventListener('DOMContentLoaded', init);
