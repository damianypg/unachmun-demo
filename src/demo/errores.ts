/** Error de negocio con mensaje para la persona (p. ej. «La votación ya está cerrada»). */
export class ErrorUso extends Error {
  readonly status: number;
  readonly extra?: Record<string, unknown>;
  constructor(mensaje: string, status = 400, extra?: Record<string, unknown>) {
    super(mensaje);
    this.status = status;
    this.extra = extra;
  }
}
