// Versión de la política de privacidad que muestra la página /privacidad.
// Tiene que ser la misma que PoliticaPrivacidad.VERSION en el backend: si cambia el texto de la política, se
// sube la versión en los dos y todas las cuentas la vuelven a aceptar.
export const POLITICA = {
  version: '1.0',
  vigenteDesde: '30 de noviembre de 2026',
} as const;
