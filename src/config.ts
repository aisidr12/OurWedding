// Datos de la boda: edita aquí nombres, fecha y lugares.
const maps = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

type Place = { time: string; place: string; address: string; mapsUrl?: string };

export const wedding = {
  couple: 'Ignacio & Urpi',
  date: '2027-04-30T18:00:00+02:00',
  dateLabel: '30 de abril de 2027',
  intro:
    'Vuestra compañía es nuestro mejor regalo. Si además queréis tener un detalle con nosotros, aquí tenéis algunas ideas.',
  // Dejar a null para mostrar "Próximamente".
  ceremony: {
    time: '18:00 h',
    place: 'Basílica del Pilar',
    address: 'Plaza del Pilar, Zaragoza',
    mapsUrl: maps('Basílica del Pilar, Zaragoza'),
  } as Place | null,
  celebration: {
    time: '21:00 h · Cóctel y banquete',
    place: 'Castillo Bonavía',
    address: 'Zaragoza',
    mapsUrl: maps('Castillo Bonavía, Zaragoza'),
  } as Place | null,
  bus: {
    outbound: {
      time: '20:00 h',
      from: 'Paseo Echegaray y Caballero (detrás del Pilar)',
      to: 'Castillo Bonavía',
      mapsUrl: maps('Paseo Echegaray y Caballero, Zaragoza'),
    },
    return: { time: '05:00 h', from: 'Castillo Bonavía', to: 'Zaragoza' },
  } as null | {
    outbound: { time: string; from: string; to: string; mapsUrl?: string };
    return: { time: string; from: string; to: string };
  },
  // Teléfonos para confirmar asistencia (se muestran como enlaces de llamada).
  rsvpPhones: ['655 127 994', '686 305 771'],
  // Fecha límite que se muestra en el formulario de confirmación.
  rsvpDeadline: '15 de marzo de 2027',
  music: {
    // Durante este intervalo la página de música entra en "modo fiesta" (peticiones en directo).
    partyStart: '2027-04-30T16:00:00+02:00',
    partyEnd: '2027-05-01T07:00:00+02:00',
    // Fecha recomendada para sugerir canciones raras (solo en YouTube, etc.)
    suggestBy: '23 de abril',
    moments: ['Entrada a la ceremonia', 'Salida de la ceremonia', 'Cóctel', 'Entrada al banquete', 'Primer baile', 'Tarta', 'Fiesta', 'Última canción'],
  },
  // Se muestra a los invitados al reservar: dónde enviar o entregar el regalo.
  shippingNote: 'Puedes enviarlo directamente a nuestra casa o traerlo el día de la boda.',
};
