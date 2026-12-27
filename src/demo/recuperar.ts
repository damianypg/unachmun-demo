/**
 * Cada publicación cambia los nombres de los archivos de la página y borra los anteriores. Si el navegador guardó la
 * página vieja, pide archivos que ya no existen y se queda en «Cargando…». Este código va dentro del HTML (no en un
 * archivo aparte, que también podría faltar): si falla uno de esos archivos, vuelve a pedir la página nueva una sola vez.
 */
export const RECUPERAR = `(function(){
  function falta(ev){
    var t = ev.target, u = t && (t.src || t.href);
    if (typeof u !== "string" || u.indexOf("/_next/static/") < 0 || (t.tagName !== "SCRIPT" && t.rel !== "stylesheet")) return;
    var q = new URLSearchParams(location.search);
    if (Date.now() - Number(q.get("r") || 0) < 60000) return;
    removeEventListener("error", falta, true);
    q.set("r", Date.now());
    location.replace(location.pathname + "?" + q + location.hash);
  }
  addEventListener("error", falta, true);
})();`;
