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
    // «Ansehen» geht überall; ausserhalb von Wissen als schmale Zeile mit Knopf (früher aufgabe-kompakt.js)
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

    body.fensterauf #tutorial-lernfeedback{top:calc(env(safe-area-inset-top) + 4px);padding:6px 12px;font-size:var(--f0)}

  `;
  document.head.appendChild(stil);

  // Erstes Zeichnen nach dem Laden mit den angemeldeten Teilen
  seitenStand = ""; blattStand = "";
  if (typeof questZeichnen === "function") questZeichnen();
})();
