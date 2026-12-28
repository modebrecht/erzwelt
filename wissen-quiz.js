"use strict";
/* ============================================================
   WISSENS-QUIZ

   Jedes Wissensfeld: zuerst die Theorie, darunter eine Frage mit vier
   Antworten (eine richtig). Erst nach der richtigen Antwort lassen sich die
   Verbesserungen dieses Feldes finanzieren.
   - Richtig beim ersten Versuch: Rabatt auf alle Verbesserungen im Feld: Einfach 70 %, Mittel 50 %, Schwer 30 % (Matty, 6.12.2026; vorher 20 %).
   - Falsch: alle vier Antworten wackeln rot, der Rabatt ist weg. Danach kommt eine kurze
     Erklärung zur verpassten Frage und eine ANDERE Frage zum gleichen Feld (Matty, 7.12.2026:
     vorher durfte man weitertippen, bis es stimmte). Die Fragen wechseln sich ab.
   Stand in S.wissenQuiz[feld]: 0 = falsch versucht, 1 = sofort richtig,
   2 = richtig nach Fehlversuch (wird mit dem Spielstand gespeichert).
   Welche Frage gerade gilt: S.wissenQuizFrage[feld] = 2 (sonst Frage 1).
   Fragen und Antworten: texte.de.js (quiz.<feld>.frage, .a1 … .a4, .erklaerung;
   zweite Frage .frage2, .b1 … .b4, .erklaerung2); die Antworten stehen im Theorie-Teil desselben Feldes.
   ============================================================ */
(function(){
  const VERSION = 1;
  const RABATT = () => ({einfach:0.7})[S.schwierigkeit] ?? 0.5;   // Mittel und Schwer 50 % (Schwer = Mittel mit 10 % weniger Erlös, 7.12.2026)
  const prozent = () => Math.round(RABATT() * 100);
  const RICHTIG = {kette:2, geologie:3, leute:1, chemie:4, fabrik:2, markt:3, ruf:1, modell:4};
  const RICHTIG2 = {kette:1, geologie:2, leute:2, chemie:3, fabrik:4, markt:1, ruf:3, modell:2};
  const t = (k, w) => textVon("quiz." + k, w);
  const stand = segId => (S.wissenQuiz || {})[segId];
  const setzen = (segId, wert) => { (S.wissenQuiz ||= {})[segId] = wert; };
  const frageNr = segId => (S.wissenQuizFrage || {})[segId] === 2 ? 2 : 1;
  const richtigJetzt = segId => (frageNr(segId) === 2 ? RICHTIG2 : RICHTIG)[segId];
  // Texte der gerade gültigen Frage: Frage 1 «frage/a1…a4/erklaerung», Frage 2 «frage2/b1…b4/erklaerung2»
  const fx = (segId, teil) => frageNr(segId) === 2
    ? segId + "." + ({frage:"frage2", erklaerung:"erklaerung2"}[teil] || teil.replace("a", "b"))
    : segId + "." + teil;
  const erklaert = {};   // Feld → Erklärung der zuletzt falsch beantworteten Frage (nur bis zum Neuladen)

  perkFrei = segId => !RICHTIG[segId] || stand(segId) >= 1;
  perkKosten = perk => {
    const e = PERK_INDEX[perk.id];
    return e && stand(e.seg.id) === 1 ? Math.round(perk.kosten * (1 - RABATT()) / 100) * 100 : perk.kosten;
  };

  /* Übersicht im Reiter Wissen: Marke pro Feld (Frage offen / ✓ −70 % / ✓ Frage) */
  (window.__erzweltSeitenTeile ||= {}).segMarke = segId => {
    if (!RICHTIG[segId] || tutorialLaeuft()) return "";
    const s = stand(segId);
    return s === 1 ? `<span class="quiz-marke ok">${t("markeRabatt", {p:prozent()})}</span>`
      : s === 2 ? `<span class="quiz-marke ok">${t("markeOk")}</span>`
      : `<span class="quiz-marke">${t("markeOffen")}</span>`;
  };

  function karte(segId){
    const s = stand(segId), geloest = s >= 1;
    const antworten = [1, 2, 3, 4].map(nr => {
      const richtig = geloest && nr === richtigJetzt(segId);
      return `<button type="button" class="quiz-antwort${richtig ? " richtig" : ""}" data-quiz="${segId}" data-frage="${frageNr(segId)}" data-nr="${nr}"
        ${geloest ? "disabled" : ""} aria-pressed="${richtig}">${t(fx(segId, "a" + nr))}</button>`;
    }).join("");
    const rueckmeldung = s === 1 ? t("sofort", {p:prozent()}) : s === 2 ? t("spaeter") : s === 0 ? t(erklaert[segId] ? "andere-frage" : "nochmals") : t("einleitung", {p:prozent()});
    // Nach einer falschen Antwort: was richtig gewesen wäre, dann die andere Frage
    const erklaerung = !geloest && erklaert[segId]
      ? `<div class="quiz-erklaerung" role="status"><b>${t("falsch")}</b> ${t("so-ist-es")} ${erklaert[segId]}</div>` : "";
    return `<section class="karte quiz-karte${geloest ? " geloest" : ""}" aria-labelledby="quiz-frage-${segId}">
      <h3>${t("titel")}</h3>
      ${erklaerung}
      <p class="quiz-frage" id="quiz-frage-${segId}">${t(fx(segId, "frage"))}</p>
      <div class="quiz-antworten">${antworten}</div>
      <p class="quiz-rueckmeldung ${geloest ? "gut" : ""}" role="status">${rueckmeldung}</p>
    </section>`;
  }

  /* Lange Kartenlisten (Rohstoffe, Löhne, Rezepte) zuklappen, damit Frage und Verbesserung
     nicht erst nach drei Bildschirmen kommen. Die Fragen lassen sich aus dem Text beantworten. */
  const offenGeklappt = new Set();
  function langeKartenKlappen(segId, inhalt){
    for (const k of [...inhalt.children]){
      if (!k.matches("div.karte") || k.matches(".quiz-karte, .perkkarte")) continue;
      const h3 = k.querySelector(":scope > h3");
      const gross = k.querySelectorAll(".daten-karte,.daten-zeile").length > 7 || k.querySelectorAll("span[style*='background']").length > 20;
      if (!h3 || !gross) continue;
      const titel = h3.textContent.trim(), schluessel = segId + ":" + titel;
      const d = document.createElement("details");
      d.className = k.className + " klapp-karte";
      d.open = offenGeklappt.has(schluessel);
      d.innerHTML = `<summary><h3>${h3.innerHTML}</h3><span class="klapp-hinweis">${t(d.open ? "klappAus" : "klappZeigen")}</span></summary>`;
      h3.remove();
      while (k.firstChild) d.appendChild(k.firstChild);
      d.addEventListener("toggle", () => {
        if (!d.isConnected) return;
        d.open ? offenGeklappt.add(schluessel) : offenGeklappt.delete(schluessel);
        const h = d.querySelector(".klapp-hinweis"); if (h) h.textContent = t(d.open ? "klappAus" : "klappZeigen");
      });
      k.replaceWith(d);
    }
  }

  /* Nach dem Füllen des Wissensfelds: Theorie oben, Frage vor den Verbesserungen (module/wissen.js) */
  (window.__erzweltWissenTeile ||= {}).quiz = function(segId){
    const inhalt = document.getElementById("lupeinhalt");
    if (inhalt) langeKartenKlappen(segId, inhalt);
    if (!RICHTIG[segId] || tutorialLaeuft()) return;
    inhalt.querySelector(".quiz-karte")?.remove();
    const perk = inhalt.querySelector(".perkkarte");
    const html = karte(segId);
    if (perk) perk.insertAdjacentHTML("beforebegin", html);
    else inhalt.insertAdjacentHTML("beforeend", html);
    // Rabatt am Knopf zeigen
    const knopf = inhalt.querySelector("[data-tun='perk']");
    if (knopf && stand(segId) === 1 && !knopf.disabled) knopf.insertAdjacentHTML("beforeend", ` <span class="quiz-rabatt">${t("rabatt", {p:prozent()})}</span>`);
  };

  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-quiz]");
    if (!b || b.disabled) return;
    const segId = b.dataset.quiz, nr = +b.dataset.nr;
    if (stand(segId) >= 1 || +b.dataset.frage !== frageNr(segId)) return;
    if (nr === richtigJetzt(segId)){
      delete erklaert[segId];
      setzen(segId, stand(segId) === 0 ? 2 : 1);
      speichern();
      lupeFuellen(segId);
      const neu = document.querySelector(`.quiz-antwort[data-quiz="${segId}"][data-nr="${nr}"]`);
      if (neu && typeof funkenAn === "function") funkenAn(neu, ["#2fbe7e", "#82e2b4", "#f5b73d", "#fff"], 24);
      window.__erzweltErfolgFeier?.kaufTon?.();
      return;
    }
    if (stand(segId) === undefined) setzen(segId, 0);
    // Erklärung zur verpassten Frage merken, dann zur anderen Frage wechseln
    erklaert[segId] = t(fx(segId, "erklaerung"));
    (S.wissenQuizFrage ||= {})[segId] = frageNr(segId) === 2 ? 1 : 2;
    speichern();
    const karteEl = b.closest(".quiz-karte");
    const alle = karteEl.querySelectorAll(".quiz-antwort");
    alle.forEach(x => { x.disabled = true; x.classList.remove("wackeln"); void x.offsetWidth; x.classList.add("wackeln"); });
    if (navigator.vibrate && OPT.vib !== 0) try { navigator.vibrate([40, 40, 40]); } catch (err) {}
    // Nach dem Wackeln die neue Karte zeigen (Erklärung + andere Frage); ohne Animation sofort
    setTimeout(() => {
      const offen = document.querySelector(`.quiz-karte .quiz-antwort[data-quiz="${segId}"]`);
      if (!offen) return;
      lupeFuellen(segId);
      document.querySelector(".quiz-karte .quiz-erklaerung")?.scrollIntoView?.({block:"nearest"});
    }, document.body.dataset.anim === "0" ? 0 : 650);
  });

  const stil = document.createElement("style");
  stil.id = "erzwelt-wissen-quiz-style";
  stil.textContent = `
    .quiz-karte{border:2px solid #f5b73d66}
    .quiz-karte.geloest{border-color:#2fbe7e66}
    .ueberlage p.quiz-frage{font-weight:800;font-size:var(--f2);margin:4px 0 10px;line-height:1.3}
    .quiz-antworten{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
    .quiz-antwort{min-width:0;max-width:100%;overflow-wrap:anywhere;white-space:normal;min-height:48px;padding:10px 14px;border-radius:12px;border:2px solid #e3d7bf;background:#fff;
      color:#192f36;font:700 var(--f1)/1.3 Nunito,sans-serif;text-align:left;box-shadow:0 3px 0 #e3d7bf;cursor:pointer}
    .quiz-antwort:active{transform:translateY(2px);box-shadow:0 1px 0 #e3d7bf}
    .quiz-antwort:disabled{cursor:default;opacity:.55;box-shadow:none}
    .quiz-antwort.richtig,.quiz-antwort.richtig:disabled{opacity:1;background:#e3f6ec;border-color:#2fbe7e;box-shadow:0 3px 0 #2a9e6b;color:#155c3b}
    .quiz-antwort.wackeln{background:#fde8e6;border-color:#e0504a;box-shadow:0 3px 0 #b23a2f;color:#8a2a22;animation:quizWackeln .6s ease}
    @keyframes quizWackeln{0%,100%{transform:none}15%,55%{transform:translateX(-7px)}35%,75%{transform:translateX(7px)}}
    body[data-anim="0"] .quiz-antwort.wackeln{animation:none}
    .ueberlage p.quiz-rueckmeldung{font-size:var(--f0);margin:10px 0 0;color:var(--grau)}
    .ueberlage p.quiz-rueckmeldung.falsch{color:#b23a2f;font-weight:800}
    .ueberlage p.quiz-rueckmeldung.gut{color:#1f7a4a;font-weight:800}
    .quiz-erklaerung{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:#fdf0ee;border:2px solid #f0c4be;
      color:#5a1f19;font-size:var(--f1);line-height:1.35}
    .quiz-erklaerung b{color:#b23a2f}
    .klapp-karte > summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:4px 10px;flex-wrap:wrap;min-height:44px}
    .klapp-karte > summary::-webkit-details-marker{display:none}
    .klapp-karte > summary h3{margin:0;min-width:0;overflow-wrap:anywhere}
    .klapp-hinweis{flex:none;padding:6px 12px;border-radius:99px;background:#f1e6cc;font-weight:800;font-size:var(--f0);color:#5b4520}
    .klapp-karte[open] .klapp-hinweis{background:#e8e1d2}
    .klapp-karte[open] > summary{margin-bottom:8px}
    .segkarte .quiz-marke{display:table;margin:3px 0 2px}
    .quiz-marke{display:inline-block;vertical-align:middle;padding:1px 8px;border-radius:99px;background:#fff2c9;color:#6b4a0a;font:800 var(--f0)/1.5 Nunito,sans-serif}
    .quiz-marke.ok{background:#e3f6ec;color:#155c3b}
    .quiz-rabatt{display:inline-block;flex:none;white-space:nowrap;margin-left:6px;padding:1px 7px;border-radius:99px;background:#2fbe7e;color:#fff;font-size:.85em}
  `;
  document.head.append(stil);

  window.__erzweltWissenQuiz = {version:VERSION, richtig:RICHTIG, richtig2:RICHTIG2, richtigJetzt, frageNr, stand};
})();
