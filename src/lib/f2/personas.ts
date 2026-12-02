import type { Rol } from "./permisos";

export const NOMBRE_ROL: Record<Rol, string> = {
  SUPERADMIN: "Superadmin",
  ORGANIZADOR: "Comité organizador",
  PRESIDENCIA: "Presidencia",
  VICEPRESIDENCIA: "Vicepresidencia",
  DELEGADO: "Delegado",
};
export const NOMBRE_AREA = {
  SECRETARIA_GENERAL: "Secretaría General",
  ACADEMICO: "Dirección Académica",
  LOGISTICA: "Dirección Logística",
  COMUNICACION: "Dirección de Comunicación",
} as const;
