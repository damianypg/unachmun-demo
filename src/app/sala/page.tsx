"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { leer } from "@/demo/db";
import { Cargando, useYo } from "@/demo/hooks";
import { elegirCuenta, marcarConexion } from "@/demo/sesion";
import { Bandera } from "@/components/f2/Bandera";
import { Insignia } from "@/components/f2/Insignia";
import { Marco } from "@/components/f2/Marco";
import { btnPri, tarjeta } from "@/components/f2/mesa/tipos";

/** A donde lleva el QR. En la plataforma real se entra con la cuenta propia; aquí se elige a quién representar. */
export default function Pagina() {
  return <Suspense fallback={<Cargando />}><Sala /></Suspense>;
}

const fila = "flex min-h-[52px] w-full items-center gap-3 border-0 border-t border-[#E3EAF1] bg-transparent px-4 py-2 text-left text-[15px] text-[#042341] hover:bg-[#F5F8FB]";

function Sala() {
  const router = useRouter();
  const { listo } = useYo();
  const codigo = (useSearchParams().get("c") ?? "").trim().toUpperCase();
  const [escrito, setEscrito] = useState(codigo);
  if (!listo) return <Cargando />;
  const db = leer();
  const comite = db.comites.find((c) => c.codigo === codigo);
  const nombre = (id: string) => db.usuarios.find((u) => u.id === id)?.nombre ?? "";
  const dels = comite ? db.delegaciones.filter((d) => d.comiteId === comite.id && d.delegadoId).sort((a, b) => a.orden - b.orden) : [];
  const libres = db.usuarios.filter((u) => u.adhoc && u.activo && !db.delegaciones.some((d) => d.delegadoId === u.id));

  function entrar(usuarioId: string) {
    elegirCuenta(usuarioId);
    marcarConexion(usuarioId);
    router.push("/plataforma/delegado");
  }

  return (
    <Marco>
      <main className="mx-auto box-border flex w-full max-w-[480px] flex-col gap-5 px-5 pb-12 pt-8">
        {comite ? (
          <>
            <div className="flex items-center gap-3">
              <Insignia romano={comite.romano} color={comite.color} tam={44} />
              <div><h1 className="m-0 text-[22px] font-extrabold leading-tight">{comite.nombre}</h1><div className="text-[14px] text-[#4C6178]">Código {comite.codigo}</div></div>
            </div>
            <section aria-labelledby="h-quien" className={tarjeta}>
              <div className="px-4 py-3.5">
                <h2 id="h-quien" className="m-0 text-[17px] font-extrabold">¿A quién representas en esta prueba?</h2>
                <p className="mb-0 mt-0.5 text-[14px] text-[#4C6178]">En la plataforma real entras con tu cuenta y esto no se pregunta.</p>
              </div>
              {dels.map((d) => (
                <button key={d.id} type="button" onClick={() => entrar(d.delegadoId!)} className={fila}>
                  <Bandera iso={d.codigoIso} nombre={d.nombre} ancho={36} alto={27} />
                  <span className="flex-1"><span className="block font-bold">{d.nombre}</span><span className="text-[13px] text-[#4C6178]">{d.cargo ?? nombre(d.delegadoId!)}</span></span>
                </button>
              ))}
              {libres.length > 0 && <h3 className="m-0 border-t border-[#D5DEE7] bg-[#EEF2F6] px-4 py-2.5 text-[14px] font-bold">Adhocs sin puesto</h3>}
              {libres.map((u) => (
                <button key={u.id} type="button" onClick={() => entrar(u.id)} className={fila}><span className="flex-1 font-bold">{u.nombre}</span></button>
              ))}
            </section>
          </>
        ) : (
          <form className={`${tarjeta} flex flex-col gap-3 p-5`} onSubmit={(ev) => { ev.preventDefault(); router.replace(`/sala?c=${encodeURIComponent(escrito.trim().toUpperCase())}`); }}>
            <h1 className="m-0 text-[22px] font-extrabold">Súmate a la sesión</h1>
            <label htmlFor="codigo" className="text-[14px] font-bold">Código que muestra la mesa</label>
            <input id="codigo" value={escrito} onChange={(ev) => setEscrito(ev.target.value)} autoCapitalize="characters" autoComplete="off" maxLength={8} className="campo text-[22px] font-bold uppercase tracking-[.08em]" />
            {codigo && <p role="alert" className="m-0 text-[14px] text-[#7A3410]">Ese código no existe. Revísalo e inténtalo de nuevo.</p>}
            <button type="submit" disabled={!escrito.trim()} className={`${btnPri} min-h-[48px]`}>Entrar</button>
          </form>
        )}
        <Link href="/" className="self-center font-bold">Elegir otro rol</Link>
      </main>
    </Marco>
  );
}
