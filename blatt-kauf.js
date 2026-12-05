"use strict";
/* ============================================================
   BLATT: Kauf in Ruhe, Blatt-Grösse, Einheiten

   Solange ein Blatt für einen noch nicht gekauften Standort offen ist,
   steht die Zeit. Kaufknopf klebt unten im Blatt. Meldet sich in
   module/blatt.js (kaufPause, kaufPauseEnde) und module/meldungen.js
   (tempoVor) an.
   (bis 3.12.2026 Teil von sek-b-klarheit.js)
   ============================================================ */
(function(){
  const blattTeile = (window.__erzweltBlattTeile ||= {});

  /* Kauf-Entscheide in Ruhe: Solange ein Blatt für einen noch nicht gekauften
     Standort offen ist, steht die Zeit. Nach dem Kauf oder Schliessen läuft
     sie im vorherigen Tempo weiter. Eigene Standorte laufen weiter, damit
     Bau und Produktion sichtbar bleiben. */
  let kaufPauseVon = null, eigenerAufruf = false;
  const kaufBlatt = (art, id) => art === "mine" ? !S.minen[id]
    : art === "raff" ? !S.raff[id]
    : art === "fab" ? !(S.fabriken || []).some(f => f.land === id) : false;
  /* Vor jedem tempoSetzen (module/meldungen.js) */
  (window.__erzweltMeldungenTeile ||= {}).tempoVor = function(){
    if (!eigenerAufruf) kaufPauseVon = null;   // jemand anderes bestimmt das Tempo
  };
  const tempoIntern = v => { eigenerAufruf = true; try { tempoSetzen(v); } finally { eigenerAufruf = false; } };
  const fortsetzen = () => {
    if (kaufPauseVon === null) return;
    const v = kaufPauseVon; kaufPauseVon = null;
    if (!S.ende && !modalOffen && tempo === 0) tempoIntern(v);
  };
  /* Kaufblatt: Bild flacher, Kaufknopf klebt unten im Blatt und ist ohne
     Scrollen sichtbar. Der Pause-Hinweis steht direkt über dem Knopf. */
  const PAUSE_TEXT = textVon("sekbklarheit.die-zeit-steht-solange");
  function kaufLayout(kauf, pausiert){
    const inhalt = document.getElementById("blattinhalt");
    if (!inhalt) return;
    inhalt.classList.toggle("kaufblatt", !!kauf);
    inhalt.querySelectorAll(":scope > .kaufpause").forEach(n => n.remove());
    if (!kauf) return;
    const svg = inhalt.querySelector(":scope > .szene svg.buehne");
    if (svg){
      svg.setAttribute("preserveAspectRatio", textVon("sekbklarheit.xmidymax-slice"));
      const leer = [...svg.querySelectorAll("text")].find(t => /Noch niemand/.test(t.textContent));
      if (leer) leer.setAttribute("y", "68");
    }
    let leiste = inhalt.querySelector(":scope > .kaufleiste");
    const cta = inhalt.querySelector(':scope > .cta[data-tun="mine-auf"], :scope > .cta[data-tun="raff-bau"]');
    if (cta && !leiste){
      leiste = document.createElement("div");
      leiste.className = "kaufleiste";
      cta.before(leiste); leiste.appendChild(cta);
      // Betrag nie trennen: «CHF» und Zahl bleiben auf derselben Zeile
      for (const n of [...cta.childNodes]) if (n.nodeType === 3) n.textContent = n.textContent.replace(/CHF (?=\d)/g, "CHF\u00a0");
    }
    if (leiste){
      let h = leiste.querySelector(".kaufpause-text");
      if (pausiert && !h){
        h = document.createElement("div"); h.className = "kaufpause-text"; h.textContent = PAUSE_TEXT; leiste.prepend(h);
      } else if (!pausiert && h) h.remove();
    } else if (pausiert){
      const n = document.createElement("div");
      n.className = "kaufpause"; n.textContent = PAUSE_TEXT;
      const titel = inhalt.querySelector(".titelzeile");
      if (titel) titel.after(n); else inhalt.prepend(n);
    }
  }
  /* Nach dem Füllen eines Blatts und beim Schliessen (module/blatt.js) */
  blattTeile.kaufPause = function(art, id){
    const kauf = kaufBlatt(art, id) && !S.ende && !modalOffen && S.schwierigkeit;
    if (kauf && kaufPauseVon === null && tempo > 0){ kaufPauseVon = tempo; tempoIntern(0); }
    else if (!kauf) fortsetzen();
    kaufLayout(kauf, !!kauf && kaufPauseVon !== null);
  };
  blattTeile.kaufPauseEnde = fortsetzen;

  const stil = document.createElement("style");
  stil.id = "erzwelt-blatt-kauf-style";
  stil.textContent = `
    .wert small.einheit{display:block;font-size:var(--f0);opacity:.7;margin-top:2px;font-weight:700;line-height:1.1}
    #blatt{bottom:calc(var(--dockh) + 14px);max-height:calc(76% + 16px)}
    @media (max-width:819px){
      /* Handy: Blatt reicht über die Leiste unten bis an den Rand.
         Oben bleiben Kasse, Team und Tag sichtbar. */
      #blatt{bottom:0;max-height:calc(100% - 64px - env(safe-area-inset-top));padding-bottom:calc(env(safe-area-inset-bottom) + 4px)}
      body.dock-hinweis #blatt{bottom:calc(var(--dockh) + 14px);max-height:calc(100% - var(--dockh) - 78px - env(safe-area-inset-top));padding-bottom:10px}
    }
    #blattinhalt .kaufpause{margin:6px 0 4px;padding:7px 12px;border-radius:12px;background:#eef4fb;color:#24506f;font-size:var(--f0);font-weight:700;line-height:1.3}
    #blattinhalt.kaufblatt .szene svg.buehne{height:clamp(84px,15vh,118px)}
    /* Niedrige Bildschirme (Schul-PC 720p, Laptop quer): Szene auch in gekauften Orten flach, damit Belegschaft und Regler ohne Scrollen sichtbar sind */
    @media (max-height:760px){#blattinhalt:not(.kaufblatt) .szene{height:clamp(84px,15vh,118px)}
      #blattinhalt:not(.kaufblatt) .szene svg.buehne{position:absolute;left:0;top:50%;transform:translateY(-66%)}}   /* volle Breite, Ausschnitt um die Arbeiter */
    #blattinhalt .kaufleiste{position:sticky;bottom:-14px;z-index:5;margin:12px -16px -14px;padding:8px 16px 14px;
      background:var(--papier);box-shadow:0 -12px 14px -10px rgba(0,0,0,.22)}
    #blattinhalt .kaufleiste .cta{margin-top:0}
    #blattinhalt .kaufpause-text{text-align:center;color:#24506f;font-size:var(--f0);font-weight:700;margin:0 0 7px;line-height:1.3}
  `;
  document.head.appendChild(stil);
})();
