"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { leer } from "@/demo/db";
import { actorDe, elegirCuenta, inicioPara } from "@/demo/sesion";
import { useYo, Cargando } from "@/demo/hooks";
import { Marco } from "@/components/f2/Marco";
import { Insignia } from "@/components/f2/Insignia";
import { Bandera } from "@/components/f2/Bandera";
import { NOMBRE_AREA, NOMBRE_ROL } from "@/lib/f2/personas";

type Rol = "mesa" | "delegado" | "organizador";
const tarjeta = "rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]";
const fila = "flex min-h-[52px] w-full items-center gap-3 border-0 border-t border-[#E3EAF1] bg-transparent px-4 py-2 text-left text-[15px] text-[#042341] hover:bg-[#F5F8FB]";

const ROLES: { id: Rol; titulo: string; texto: string }[] = [
  { id: "mesa", titulo: "Mesa directiva", texto: "Dirige la sesión: asistencia, lista de oradores, cronómetro, mociones y votaciones." },
  { id: "delegado", titulo: "Delegado", texto: "El celular de una delegación: levantar el cartel, votar, documentos y notas." },
  { id: "organizador", titulo: "Comité organizador", texto: "Panel de los 9 comités, alertas, personas, asignación de países y premiaciones." },
];

/** Pantalla de entrada de la demo: en vez de correo y contraseña, se elige un rol y una cuenta de prueba. */
export default function Entrada() {
  const router = useRouter();
  const { listo } = useYo();
  const [rol, setRol] = useState<Rol>("mesa");

  function entrar(usuarioId: string) {
    elegirCuenta(usuarioId);
    const yo = actorDe(usuarioId);
    if (yo) router.push(inicioPara(yo));
  }

  if (!listo) return <Cargando />;
  const db = leer();
  const comites = [...db.comites].sort((a, b) => a.numero - b.numero);
  const usuario = (id: string) => db.usuarios.find((u) => u.id === id)!;

  return (
    <Marco>
      <main className="mx-auto flex w-full max-w-[720px] flex-col gap-6 px-5 pb-12 pt-8 box-border">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/img/logo-web.png`} alt="" width={56} height={56} style={{ width: 56, height: 56, objectFit: "contain", background: "#042341", borderRadius: 6, padding: 4, boxSizing: "border-box" }} />
          <div className="font-anton text-[26px] tracking-[.02em]">UNACHMUN IV</div>
        </div>
        <div>
          <h1 className="m-0 text-[28px] font-extrabold">Demo de la plataforma de comités</h1>
          <p className="mb-0 mt-1.5 text-[#4C6178]">
            Elige un rol para entrar sin contraseña. Todo funciona en tu navegador con datos ficticios: lo que cambies se guarda solo aquí y puedes volver al inicio con «Reiniciar datos».
          </p>
        </div>
        <p role="note" className="m-0 rounded-[6px] border border-[#E6B999] bg-[#FBE3D6] px-4 py-3 text-[15px] font-semibold text-[#7A3410]">
          Demo con datos ficticios, no guarda información real. Ningún nombre corresponde a una persona real y no se envían correos.
        </p>

        <div role="radiogroup" aria-label="Rol" className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))" }}>
          {ROLES.map((r) => {
            const on = r.id === rol;
            return (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setRol(r.id)}
                className="flex min-h-[44px] flex-col gap-1 rounded-[6px] px-4 py-3.5 text-left"
                style={on ? { background: "#042341", color: "#FEFEFE", border: "1px solid #042341" } : { background: "#FBFCFD", color: "#042341", border: "1px solid #B8C7D6" }}
              >
                <span className="text-[17px] font-extrabold">{r.titulo}</span>
                <span className="text-[13px]" style={{ opacity: on ? 0.9 : 1, color: on ? "#FEFEFE" : "#4C6178" }}>{r.texto}</span>
              </button>
            );
          })}
        </div>

        {rol === "mesa" && (
          <section aria-labelledby="h-mesa" className={tarjeta}>
            <h2 id="h-mesa" className="m-0 px-4 pb-2 pt-3.5 text-[17px] font-extrabold">Entra como presidencia de un comité</h2>
            <p className="m-0 px-4 pb-3 text-[14px] text-[#4C6178]">El comité II tiene la situación más completa: caucus moderado en curso, lista de oradores, pedidos de palabra, documentos y notas.</p>
            {comites.map((c) => {
              const m = db.mesa.find((x) => x.comiteId === c.id && x.cargo === "PRESIDENCIA");
              if (!m) return null;
              return (
                <button key={c.id} type="button" onClick={() => entrar(m.usuarioId)} className={fila}>
                  <Insignia romano={c.romano} color={c.color} tam={36} />
                  <span className="flex-1"><span className="block font-bold">{c.nombre}</span><span className="text-[13px] text-[#4C6178]">{usuario(m.usuarioId).nombre}, presidencia</span></span>
                  <span aria-hidden="true" className="text-[#4C6178]">→</span>
                </button>
              );
            })}
          </section>
        )}

        {rol === "delegado" && (
          <section aria-labelledby="h-del" className={tarjeta}>
            <h2 id="h-del" className="m-0 px-4 pb-2 pt-3.5 text-[17px] font-extrabold">Entra como delegado</h2>
            <p className="m-0 px-4 pb-3 text-[14px] text-[#4C6178]">
              Consejo de Seguridad (universidad). Truco: abre la mesa del comité II en otra pestaña y mira cómo llega todo al instante.
              Se ve mejor en un celular o con la ventana angosta.
            </p>
            {["c2", "c1"].map((cid) => {
              const c = db.comites.find((x) => x.id === cid)!;
              const dels = db.delegaciones.filter((d) => d.comiteId === cid && d.delegadoId && usuario(d.delegadoId).activada).sort((a, b) => a.orden - b.orden);
              const contenido = dels.map((d) => (
                <button key={d.id} type="button" onClick={() => entrar(d.delegadoId!)} className={fila}>
                  <Bandera iso={d.codigoIso} nombre={d.nombre} ancho={36} alto={27} />
                  <span className="flex-1"><span className="block font-bold">{d.nombre}</span><span className="text-[13px] text-[#4C6178]">{usuario(d.delegadoId!).nombre}</span></span>
                  <span aria-hidden="true" className="text-[#4C6178]">→</span>
                </button>
              ));
              return cid === "c2" ? (
                <div key={cid}>{contenido}</div>
              ) : (
                <details key={cid} className="border-t border-[#D5DEE7]">
                  <summary className="flex min-h-[48px] cursor-pointer items-center px-4 font-semibold">{c.romano}. {c.nombre}</summary>
                  {contenido}
                </details>
              );
            })}
          </section>
        )}

        {rol === "organizador" && (
          <section aria-labelledby="h-org" className={tarjeta}>
            <h2 id="h-org" className="m-0 px-4 pb-2 pt-3.5 text-[17px] font-extrabold">Entra como comité organizador</h2>
            <p className="m-0 px-4 pb-3 text-[14px] text-[#4C6178]">Las salas de los comités se ven en solo lectura. La Dirección Académica también puede editar puntajes; solo el superadmin crea cuentas de organizadores.</p>
            {db.usuarios
              .filter((u) => u.rol === "ORGANIZADOR" || u.rol === "SUPERADMIN")
              .sort((a, b) => Number(a.rol === "SUPERADMIN") - Number(b.rol === "SUPERADMIN"))
              .map((u) => (
                <button key={u.id} type="button" onClick={() => entrar(u.id)} className={fila}>
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#C9A064] text-[13px] font-bold">{u.nombre.split(" ").slice(0, 2).map((p) => p[0]).join("")}</span>
                  <span className="flex-1"><span className="block font-bold">{u.nombre}</span><span className="text-[13px] text-[#4C6178]">{u.area ? NOMBRE_AREA[u.area] : NOMBRE_ROL[u.rol]}</span></span>
                  <span aria-hidden="true" className="text-[#4C6178]">→</span>
                </button>
              ))}
          </section>
        )}
      </main>
    </Marco>
  );
}
