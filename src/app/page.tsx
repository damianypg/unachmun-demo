"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { leer } from "@/demo/db";
import { actorDe, elegirCuenta, inicioPara } from "@/demo/sesion";
import { useYo, Cargando } from "@/demo/hooks";
import { Marco } from "@/components/f2/Marco";
import { Insignia } from "@/components/f2/Insignia";
import { NOMBRE_AREA, NOMBRE_ROL } from "@/lib/f2/personas";

type Rol = "mesa" | "delegado" | "organizador";
const tarjeta = "rounded-[6px] border border-[#D5DEE7] bg-[#FBFCFD]";
const fila = "flex min-h-[52px] w-full items-center gap-3 border-0 border-t border-[#E3EAF1] bg-transparent px-4 py-2 text-left text-[15px] text-[#042341] hover:bg-[#F5F8FB]";

const ROLES: { id: Rol; titulo: string; texto: string }[] = [
  { id: "mesa", titulo: "Presidencia", texto: "Asistencia, oradores, votaciones, mensajes, amonestaciones y la pantalla de la sala." },
  { id: "delegado", titulo: "Delegado", texto: "Pedir la palabra, votar, y escribir mensajes o enmiendas desde el celular." },
  { id: "organizador", titulo: "Comité organizador", texto: "Los 9 comités, avisos de amonestaciones, personas y premiaciones." },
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

  // Enlace directo para cada presidencia: /?presidencia=5 entra al comité V sin pasar por la lista
  useEffect(() => {
    if (!listo) return;
    const comite = leer().comites.find((c) => String(c.numero) === new URLSearchParams(window.location.search).get("presidencia"));
    const m = comite && leer().mesa.find((x) => x.comiteId === comite.id && x.cargo === "PRESIDENCIA");
    if (!m) return;
    elegirCuenta(m.usuarioId);
    router.replace(`/plataforma/comite/${comite.id}`);
  }, [listo, router]);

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
          <h1 className="m-0 text-[28px] font-extrabold">Panel de presidencias, versión de prueba</h1>
          <p className="mb-0 mt-1.5 text-[#4C6178]">
            Elige un rol y entra sin contraseña. Lo que cambies se queda en este navegador y no le llega a nadie más. Para ver a la mesa y a un delegado a la vez, ábrelos en dos pestañas.
          </p>
        </div>
        <p role="note" className="m-0 rounded-[6px] border border-[#E6B999] bg-[#FBE3D6] px-4 py-3 text-[15px] font-semibold text-[#7A3410]">
          Todos los nombres son inventados. No escribas datos reales de nadie.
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
            <p className="m-0 px-4 pb-3 text-[14px] text-[#4C6178]">Cada comité empieza en su lista de asistencia. El II ya está en pleno debate, por si quieres ver todo en movimiento.</p>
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
            <p className="m-0 px-4 pb-3 text-[14px] text-[#4C6178]">Elige tu comité y a quién representas. Se ve mejor en un celular o con la ventana angosta.</p>
            {comites.map((c) => (
              <Link key={c.id} href={`/sala?c=${c.codigo}`} className={`${fila} no-underline`} style={{ color: "#042341" }}>
                <Insignia romano={c.romano} color={c.color} tam={36} />
                <span className="flex-1"><span className="block font-bold">{c.nombre}</span><span className="text-[13px] text-[#4C6178]">Código {c.codigo}</span></span>
                <span aria-hidden="true" className="text-[#4C6178]">→</span>
              </Link>
            ))}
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
