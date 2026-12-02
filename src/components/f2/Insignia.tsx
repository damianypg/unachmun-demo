/** Número romano del comité sobre su color (Cinzel solo aquí). */
export function Insignia({ romano, color, tam = 44 }: { romano: string; color: string; tam?: 44 | 36 | 32 }) {
  const fuente = { 44: 17, 36: 13, 32: 13 }[tam];
  return (
    <div
      aria-hidden="true"
      style={{
        width: tam, height: tam, flex: "none", background: color, color: "#E8D8A8", display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "var(--ff-cinzel), serif", fontWeight: 700, fontSize: fuente, borderRadius: 4,
      }}
    >
      {romano}
    </div>
  );
}
