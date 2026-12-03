/**
 * Configuración única de Marco Hair Studio.
 * Rellena los campos pendientes tras confirmar los datos con Marco;
 * cualquier campo vacío ("") se oculta automáticamente en la web.
 */
export const SALON_CONFIG = {
  site: {
    // Dominio público final sin barra final (ej. "https://marcohairstudio.es"). Pendiente de dominio.
    domain: '',
    // Ruta o URL de imagen para compartir en redes (ej. "/og-image.jpg"). Opcional.
    ogImage: '',
    // Idioma/región Open Graph
    locale: 'es_ES'
  },

  business: {
    // Nombre comercial visible en cabecera, título de pestaña y SEO
    name: 'Marco Hair Studio',
    // Subtítulo breve bajo el nombre y meta description
    shortDescription: 'Servicios de peluquería',
    // [PENDIENTE DE CONFIRMAR CON MARCO] Dirección postal exacta del salón
    address: '',
    // [PENDIENTE DE CONFIRMAR CON MARCO] Enlace completo de Google Maps
    googleMapsUrl: '',
    // Teléfono formateado visible
    phoneDisplay: '665 69 45 57',
    // WhatsApp en formato internacional sin "+"
    whatsappNumber: '34665694557',
    // URL completa de Instagram del estudio
    instagramUrl: 'https://instagram.com/marcohairstudio_'
  },

  // Horario base confirmado por Marco ("10-10" = 10:00 a 22:00, con apertura/cierre flexible en Cal.com)
  hours: [
    { days: 'Horario habitual', time: '10:00 – 22:00 (según disponibilidad)' }
  ],

  booking: {
    // Motor de reservas: "calcom" (embed oficial de Cal.com) o "external" (botón a enlace externo)
    provider: 'calcom',
    // URL base de Cal.com de Marco
    calEmbedUrl: 'https://cal.com/marco-bueno-qklqe3',
    // Texto opcional del botón si se usa proveedor "external"
    fallbackLabel: ''
  },

  // Servicios confirmados por Marco. Si se deja bookingUrl vacío usa calEmbedUrl.
  services: [
    {
      name: 'Corte de pelo',
      duration: '30 min',
      price: '7 €',
      description: '',
      bookingUrl: ''
    },
    {
      name: 'Corte + Barba completa + Cejas',
      duration: '45 min',
      price: '9 €',
      description: '',
      bookingUrl: ''
    }
  ]
};
