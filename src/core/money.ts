/** Pesos enteros con separador de miles: $ 80.000 */
export function formatPesos(value: number): string {
  return `$${Math.round(value).toLocaleString('es-CO')}`
}
