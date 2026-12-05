"use strict";
/* ============================================================
   AUFGABENKARTE AUF- UND ZUKLAPPEN

   Auf anderen Seiten als der Karte (Handy: überall) steht die Aufgabe nur
   als schmale Zeile. «Mehr ▾» / «Weniger ▴» klappt auf. Meldet sich als
   questKompakt in module/quest.js an.
   (bis 3.12.2026 Teil von sek-b-klarheit.js)
   ============================================================ */
(function(){
  /* Nach jedem Zeichnen der Aufgabenkarte (module/quest.js) */
  Object.assign((window.__erzweltQuestTeile ||= {}), {questKompakt});

  /* Aufgabe auf anderen Seiten als der Karte nur als schmale Zeile (Handy: immer) – am Desktop ausser
     die Aufgabe wird genau auf dieser Seite erledigt (Tutorial: Team, Markt;
     Wissensauftrag: Wissen) oder ein Wissen ist zum Ansehen bereit. Antippen führt wie bisher zum Ziel; ohne Ziel
     klappt die Zeile auf. */
  let aufgeklapptAuf = null;
  function questGehoertZuSeite(q){
    // Handy: auf allen Seiten minimiert oben rechts, Antippen klappt auf
    if (window.matchMedia("(max-width:819px)").matches) return false;
    const t = tutorialSchritt();
    if (t) return t.ziel() === "dock:" + aktiveSeite;
    // «Ansehen» geht überall; ausserhalb von Wissen als schmale Zeile mit Knopf (aufgabe-kompakt.js)
    if (q.classList.contains("wissen-bereit")){
      return aktiveSeite === "wissen" || !window.matchMedia("(max-width:819px)").matches;
    }
    return q.classList.contains("wissen-quest") && aktiveSeite === "wissen";
  }
  function aufgabeHier(){
    const t = tutorialSchritt();
    if (t) return t.ziel?.() === "dock:" + aktiveSeite;
    const wissen = window.__erzweltKnowledgeQuestFlow;
    if (wissen?.active?.()){ const z = wissen.ziel?.(); return z?.type === "dock" && z.seite === aktiveSeite; }
    return false;
  }
  function questKompakt(){
    const q = document.getElementById("quest");
    if (!q) return;
    if (aufgeklapptAuf !== aktiveSeite) aufgeklapptAuf = null;
    // Wissens-Quests auch auf der Karte minimiert (Antippen klappt auf)
    const handy = window.matchMedia("(max-width:819px)").matches;
    const wissen = q.classList.contains("wissen-quest") && (handy || !q.classList.contains("wissen-bereit"));
    const kompakt = !q.hidden && aufgeklapptAuf === null &&
      (aktiveSeite !== "karte" ? !questGehoertZuSeite(q) : wissen);
    q.classList.toggle("kompakt", kompakt);
    // Handy in Markt/Team/Ziel/Wissen: nur eine schmale Zeile – ausser die Aufgabe spielt genau hier
    q.classList.toggle("mini", kompakt && handy && aktiveSeite !== "karte" && !aufgabeHier() && !q.classList.contains("wissen-bereit"));
    klappKnopf(q, kompakt);
    if (typeof questHoeheMessen === "function") questHoeheMessen();
  }
  /* Sichtbarer Knopf «Mehr ▾» / «Weniger ▴» oben rechts: zeigt, dass die Karte auf- und zugeht */
  function klappKnopf(q, kompakt){
    let k = q.querySelector(":scope > .klapp-knopf");
    if (!k){
      k = document.createElement("button");
      k.type = "button";
      k.className = "klapp-knopf";
      k.addEventListener("click", ev => {
        ev.preventDefault(); ev.stopPropagation();
        aufgeklapptAuf = q.classList.contains("kompakt") ? aktiveSeite : null;
        questKompakt();
      });
      q.append(k);
    }
    const zu = kompakt, auf = !kompakt && aufgeklapptAuf !== null;
    k.hidden = !(zu || auf) || q.classList.contains("wissen-bereit");
    q.classList.toggle("hat-klapp", !k.hidden);
    const text = textVon(zu ? "quest.mehr" : "quest.weniger");
    k.innerHTML = `<span>${text}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    k.setAttribute("aria-expanded", String(!zu));
    k.setAttribute("aria-label", textVon(zu ? "quest.mehr-lang" : "quest.weniger-lang"));
  }
  document.getElementById("quest")?.addEventListener("click", ev => {
    const q = ev.currentTarget;
    if (!q.classList.contains("kompakt") || ev.target.closest("button")) return;
    if (q.classList.contains("map-link") && !q.classList.contains("wissen-quest")) return;
    ev.preventDefault(); ev.stopPropagation();
    aufgeklapptAuf = aktiveSeite;
    questKompakt();
  }, true);

  const stil = document.createElement("style");
  stil.id = "erzwelt-aufgabe-klappen-style";
  stil.textContent = `
    #quest.tutorial-aktiv #q-punkte{display:none}
    #quest.breit.kompakt{padding:7px 46px 8px 12px!important;cursor:pointer}
    #quest.kompakt > :not(.kopf):not(#q-titel):not(.quest-map-cue, .klapp-knopf){display:none!important}
    #quest.kompakt .kopf{font-size:11px}
    #quest.kompakt #q-titel{font-size:var(--f1);margin:1px 0 0;white-space:normal;line-height:1.2}
    #quest.kompakt .quest-map-cue{top:50%;transform:translateY(-50%)}
    #quest.kompakt:not(.map-link)::after{content:"";position:absolute;right:16px;top:50%;width:9px;height:9px;
      border:solid var(--grau);border-width:0 2.5px 2.5px 0;transform:translateY(-70%) rotate(45deg)}
    #quest .tutorial-phase span{display:none}
    body.fensterauf #tutorial-lernfeedback{top:calc(env(safe-area-inset-top) + 4px);padding:6px 12px;font-size:var(--f0)}
    #quest .klapp-knopf{position:absolute;top:6px;right:8px;display:inline-flex;align-items:center;gap:3px;min-height:30px;
      padding:3px 8px 3px 10px;border:0;border-radius:99px;background:#efe4cb;color:#4d3b1c;font:800 var(--f0)/1 Nunito,sans-serif;cursor:pointer;z-index:2}
    #quest .klapp-knopf[hidden]{display:none}
    #quest .klapp-knopf::before{content:"";position:absolute;inset:-7px -4px}   /* Tippfläche 44 px, Aussehen bleibt */
    #quest .klapp-knopf svg{width:14px;height:14px;transition:transform .15s}
    #quest .klapp-knopf[aria-expanded="true"] svg{transform:rotate(180deg)}
    #quest.hat-klapp .kopf{padding-right:84px}
    #quest.hat-klapp.kompakt::after{content:none!important}
    #quest.hat-klapp .quest-map-cue{display:none!important}
  `;
  document.head.appendChild(stil);

  // Erstes Zeichnen nach dem Laden mit den angemeldeten Teilen
  seitenStand = ""; blattStand = "";
  if (typeof questZeichnen === "function") questZeichnen();
})();
