window.__sp = {
  // sichtbare, nicht verdeckte Knöpfe mit Mittelpunkt
  knoepfe(){ const out = [];
    for (const b of document.querySelectorAll("button, [role=button], [data-sd-tun], a[href], input, select, summary")){
      const r = b.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2), oben = document.elementFromPoint(x, y);
      if (!oben || !(b === oben || b.contains(oben) || oben.contains?.(b))) continue;
      const t = (b.getAttribute("aria-label") || b.textContent || b.value || "").replace(/\s+/g, " ").trim().slice(0, 50);
      out.push(`[${x},${y}] ${b.tagName.toLowerCase()}${b.id ? "#" + b.id : ""}${b.dataset.sdTun ? " tun=" + b.dataset.sdTun : ""}${b.disabled ? " (aus)" : ""} «${t}»`); }
    return out.join("\n"); },
  // sichtbarer Text der obersten Ebene (grob)
  zeiger(){ return [...document.querySelectorAll(".sd-leben .sd-zeiger polygon")].map(p => { const r = p.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; }); },
  status(){ const q = s => document.querySelector(s)?.innerText?.replace(/\s+/g, " ").trim() || "";
    const sd = !document.getElementById("siedlung")?.hidden;
    const z = S.siedlung || {}; return sd ? `DORF Ep${z.epoche} | Holz ${Math.round(z.holz)} Wasser ${Math.round(z.wasser)} Nahrung ${Math.round(z.nahrung)} Leute ${z.leute} | Kupfer ${z.kupfer ?? "-"} Zinn ${z.zinn ?? "-"} Bronze ${z.bronze ?? "-"} Barren ${z.barren ?? "-"} | Aufgabe: ${q("#siedlung .sd-aufgabe")} | Meldung: ${document.querySelector("#siedlung .sd-meldung:not([hidden])")?.innerText?.replace(/\s+/g," ") || "-"} | Panel: ${q("#siedlung .sd-panel").slice(0, 200)} | Zeiger: ${JSON.stringify(this.zeiger())} | Jahreszeit: ${q("#siedlung .sd-jahreszeit")}`
      : `FIRMA | HUD: ${q("#hud")} | Aufgabe: ${q("#quest").slice(0, 300)} | Fenster: ${modalOffen ? q("#dialog, .dialog, #d-text").slice(0, 300) : "-"} | Toasts: ${q("#toasts").slice(0, 200)}`; },
  // Knopf nach Text suchen und direkt klicken (wie ein Tippen, kein Verrutschen)
  tippe(muster){ const re = new RegExp(muster); const b = [...document.querySelectorAll("button, [data-sd-tun]")].find(x => x.offsetParent && re.test(x.textContent.replace(/\s+/g, " "))); if (!b) return "nicht gefunden: " + muster; if (b.disabled) return "gesperrt: " + b.textContent.replace(/\s+/g, " ").trim(); b.click(); return "getippt: " + b.textContent.replace(/\s+/g, " ").trim().slice(0, 60); },
  // Mittelpunkte von Feldern (data-i) auf dem Bildschirm
  feld(i){ const el = document.querySelector(`.sd-feldkarte .sd-feld[data-i="${i}"] polygon`); if (!el) return null; const r = el.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; },
  // Wälder am Rand des Erreichten, die noch nicht gefällt werden (wie ein Kind, das auf Wald tippt)
  waelder(n){ const A = __erzweltSiedlung, z = S.siedlung, err = A.erreicht();
    return [...Array(A.N).keys()].filter(i => "wd".includes(z.typ[i]) && !z.geb[i] && !z.liste.includes(i) && A.nachbarn(i).some(j => err.has(j)) && this.feld(i) && this.feld(i)[1] < 655 && this.feld(i)[1] > 60)
      .sort((a, b) => A.abstand(a, A.START) - A.abstand(b, A.START)).slice(0, n || 3).map(i => this.feld(i)); },
  bauplatz(){ const A = __erzweltSiedlung, z = S.siedlung, err = A.erreicht();
    const f = [...Array(A.N).keys()].filter(i => err.has(i) && !z.geb[i] && "lg".includes(z.typ[i]) && i !== z.nachbar && this.feld(i) && this.feld(i)[1] < 655 && this.feld(i)[1] > 60).sort((a, b) => (this.amWasser ? (A.nachbarn(b).some(j => z.typ[j] === "b") - A.nachbarn(a).some(j => z.typ[j] === "b")) : 0) || A.abstand(a, A.START) - A.abstand(b, A.START))[0];
    return f === undefined ? null : this.feld(f); },
  // Winter-Hinweis und ähnliche Fenster schliessen (wie ein Kind: ankreuzen, weiter)
  fenster(){ const cb = [...document.querySelectorAll("input[type=checkbox]")].find(c => c.offsetParent && !c.checked && /Verstanden/.test(c.closest("label")?.textContent || c.parentElement?.textContent || ""));
    if (cb){ cb.click(); const w = [...document.querySelectorAll("button")].find(b => b.offsetParent && /^\s*Weiter\s*$/.test(b.textContent) && !b.disabled); w?.click(); return "Winterfenster zu"; } return ""; },
  text(sel){ const el = document.querySelector(sel || "body"); return (el?.innerText || "").replace(/\n{2,}/g, "\n").slice(0, 2500); },
};
return "ok";
