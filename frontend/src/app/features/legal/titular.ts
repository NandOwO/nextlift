/**
 * Datos del titular del servicio, en un solo sitio.
 *
 * Antes estaban escritos a mano en las tres páginas legales, así que cambiar un
 * correo obligaba a acordarse de tocar contacto, privacidad y términos, y con
 * que se olvidara uno las páginas se contradecían entre ellas.
 *
 * ── Sobre `provisional` ───────────────────────────────────────────────────────
 * La empresa todavía no está constituida. Una política de privacidad nombra al
 * responsable del tratamiento, y poner ahí una razón social y un RUC inventados
 * sería declarar una identidad legal que no existe: el RUC podría además ser el
 * de un contribuyente real. Así que mientras no haya entidad, el proyecto se
 * presenta por lo que es —un proyecto personal— y la página lo dice en una
 * línea, en vez de callarlo o de fingir una empresa.
 *
 * Cuando se constituya: rellenar `razonSocial`, `ruc` y `domicilio` con los
 * datos de la ficha RUC y poner `provisional` en false. No hay que tocar nada
 * más: las tres páginas leen de aquí.
 *
 * ── Sobre los correos ────────────────────────────────────────────────────────
 * DuckDNS solo da nombre de host, no servidor de correo: una dirección
 * `@nexlift.duckdns.org` no recibe nada mientras no haya un MX apuntando a un
 * buzón de verdad. La página de contacto existe para que se pueda escribir, así
 * que estas direcciones hay que apuntarlas a un buzón que funcione antes de
 * publicar, o sustituirlas por uno que ya se lea.
 */
export const TITULAR = {
  /** Mientras sea true, las páginas legales avisan de que los datos del titular
   *  son provisionales porque la entidad aún no está constituida. */
  provisional: true,

  /** Nombre con el que se presenta el servicio. */
  nombre: 'NexLift',

  /** Razón social inscrita. Vacía mientras no exista la entidad. */
  razonSocial: '',

  /** RUC de 11 dígitos. Vacío mientras no exista la entidad. */
  ruc: '',

  /** Domicilio del titular. Provisional hasta que haya domicilio fiscal. */
  domicilio: 'Lima, Perú',

  pais: 'Perú',

  /** Dominio donde se sirve la app. */
  dominio: 'nexlift.duckdns.org',

  correos: {
    soporte: 'hola@nexlift.duckdns.org',
    privacidad: 'privacidad@nexlift.duckdns.org',
    seguridad: 'seguridad@nexlift.duckdns.org',
  },
} as const;

/**
 * Cómo se nombra al titular dentro de un texto legal.
 *
 * Con entidad constituida es la razón social; sin ella, el nombre del proyecto
 * más lo que de verdad es, para no dar a entender que hay una empresa detrás.
 */
export function nombreDelTitular(): string {
  if (TITULAR.razonSocial) return TITULAR.razonSocial;
  return `${TITULAR.nombre}, proyecto personal sin entidad constituida`;
}
