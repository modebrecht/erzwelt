"use strict";
/* ============================================================
   LOGIK-FIXES (Sek B)

   1. Etappenziel passend zur Schwierigkeit: Einfach CHF 1.5 Mio (nur laufendes Geschäft),
      Mittel CHF 3 Mio, Schwer CHF 2 Mio (weniger Erlös). Investitionen werden im
      Ziel-Reiter getrennt ausgewiesen, damit das Minus nach dem Bau
      nachvollziehbar ist.
   2. Herkunftsnachweise sind eine sichtbare Entscheidung pro
      Rohstoffquelle. Der Transparenzbericht nennt seine Nachweiswirkung.
   3. Taiwan-Ereignis: keine Rohstoffpreis-Behauptung mehr, weil
      Rohstoffpreise im Spiel nicht berechnet werden.
   4. Recherche-Ereignis: keine Strafe auf ein Produkt, das man
      vielleicht gar nicht herstellt. Die Folge läuft über den Ruf.
   ============================================================ */

(function(){
  /* ---------- 1. Etappenziel und Investitionen ---------- */
  /* Durchgerechnet mit dem Spielcode (Nov. 2026): Mit Ladekabeln allein
     sind höchstens rund 1.6 Mio (Etappe 1) bzw. 2.5 Mio (Etappe 2) möglich.
     Mittel/Schwer verlangen deshalb ein zweites Produkt, aber kein
     perfektes Timing mit hohen Schulden. */
  // Einfach zählt nur das laufende Geschäft; die Tutorial-Kette allein bringt
  // rund CHF 50'000 pro Monat – 1.5 Mio verlangen ein zweites Produkt oder deutlich mehr Ausbau (6.12.2026).
  /* Ziel pro Schwierigkeit, Investitionen und zielWert stehen jetzt im Kern (erzwelt-core.html). */

  /* Vor jeder neuen Etappe (module/regeln.js) */
  (window.__erzweltRegelnTeile ||= {}).etappeVor = () => { S.investStartWert = investitionswert(); };

  /* Weiterspielen bis zum Ziel (Matty, 9.12.2026): Ist das Ziel an Tag 720 nicht erreicht, läuft die Etappe auf Wunsch
     weiter (S.nachspiel). tagVor ruft dann jeden Tag rundeBeenden("etappe"): Erst wenn Gewinn und Ruf reichen, endet
     die Etappe – mit Feier, Medaille nach Summe und dem Tag im Zertifikat (S.ende.tag). */
  rundeBeenden = function(grund){
    if (S.ende) return;
    if (grund === "etappe" && S.nachspiel){
      if (!(zielWert() >= zielGewinn() && S.ruf >= ZIEL_RUF)) return;
      grund = "nachspiel";
    }
    const vorherTempo = tempo > 0 ? tempo : 1;
    const gewinn = zielWert();
    const ziel = zielGewinn();
    const geschafft = grund !== "insolvenz" && gewinn >= ziel && S.ruf >= ZIEL_RUF;
    const mittelUnlock = geschafft && S.schwierigkeit === "mittel" && !META.mittelGeschafft;
    if (mittelUnlock){ META.mittelGeschafft = true; metaSpeichern(); }
    // Medaille (8.12.2026): Bronze = Ziel erreicht, dazu Silber und Gold (Schwellen: MEDAILLEN im Kern)
    S.ende = {grund:grund||"etappe", etappe:S.etappe||1, gewinn, ruf:Math.round(S.ruf), geschafft, medaille:geschafft ? medailleFuer(gewinn) : null};
    if (grund === "nachspiel"){ S.ende.tag = S.tag; S.nachspiel = null; }
    tempoSetzen(0);
    abschlussZeigen(vorherTempo, mittelUnlock);
  };

  function abschlussZeigen(vorherTempo = 1, mittelUnlock = false){
    const {grund, gewinn, geschafft} = S.ende;
    const ziel = zielGewinn();
    // Auf Einfach verfehlt: neue Runde von vorn, wahlweise mit mehr Verkaufserlös
    const hilfeRunden = S.schwierigkeit === "einfach" && !geschafft && window.__erzweltSpielstaende
      ? [0, 40, 60].map(prozent => ({
          text: textVon(prozent ? "bonus.rundeMit" : "bonus.rundeOhne", {prozent}),
          klein: textVon(prozent ? "bonus.rundeMitKlein" : "bonus.rundeOhneKlein"),
          tun: () => { setTimeout(() => window.__erzweltSpielstaende.neueRundeEinfach(prozent), 0); }
        }))
      : null;
    /* Warum pleite? Summe der letzten (bis zu 3) Monate aus dem Monatsbuch: Einnahmen, laufende Kosten, Bauen */
    function pleiteGrund(){
      const buch = (S.monatsBuch || []).slice(-3);
      if (!buch.length) return "";
      const summe = k => buch.reduce((a, z) => a + (z[k] || 0), 0);
      const ein = summe("ein"), lauf = summe("betrieb"), bau = Math.max(0, summe("aus") - lauf);
      return "<br><br>" + textVon("logikfixes.pleite-grund", {monate:buch.length, ein:chf(ein), lauf:chf(lauf), bau:chf(bau)})
        + " " + textVon(lauf > ein ? "logikfixes.pleite-lauf" : "logikfixes.pleite-bau");
    }
    if (grund === "insolvenz"){
      dialogZeigen({
        art:textVon("abschlusszerti.insolvenz"), titel:textVon("logikfixes.die-firma-ist-zahlungsunfaehig"),
        text:textVon("logikfixes.deine-kasse-ist-unter", {p1:(S.tag)}) + pleiteGrund()
          + (hilfeRunden ? "<br><br>" + textVon("bonus.frage") : ""),
        wahlen: hilfeRunden || [{text:textVon("logikfixes.neue-runde-starten"), klein:textVon("logikfixes.schwierigkeit-neu-waehlen"), tun:()=>{ setTimeout(zuruecksetzen,0); }}]
      });
      return;
    }

    // Medaille: grosses Bild, die drei Schwellen, und was bis zur nächsten gefehlt hat
    const med = geschafft ? (S.ende.medaille || medailleFuer(gewinn)) : null;
    const m = medaillenStufen(), naechste = MEDAILLEN_ARTEN.find(a => gewinn < m[a]);
    const stufenText = textVon("medaille.stufen", {bronze:mioText(m.bronze), silber:mioText(m.silber), gold:mioText(m.gold)});
    const medailleKopf = `<div class="abschluss-medaille${med ? "" : " keine"}">${med ? medailleSvg(med, 64) : ""}<p><b>${med ? textVon("medaille.gewonnen", {medaille:textVon("medaille." + med)}) : textVon("medaille.keine")}</b><br>${stufenText}</p></div>`;
    const medailleRest = !naechste ? textVon("medaille.gold-erreicht")
      : textVon("medaille.fehlte", {medaille:textVon("medaille." + naechste), betrag:chf(m[naechste] - Math.max(0, gewinn))});
    const freischaltText = mittelUnlock
      ? textVon("logikfixes.schwer-freigeschaltet-du-kannst") : "";
    const wahlen = [
      {text:textVon("logikfixes.weiter-etappe", {p1:((S.etappe||1)+1)}), klein:textVon("logikfixes.nochmals-tage-mit-derselben", {p1:(ZIEL_TAGE)}), tun:()=>{ etappeWeiter(vorherTempo); }}
    ];
    // Ziel verfehlt: zuerst «Weiterspielen bis zum Ziel» (dieselbe Etappe läuft weiter)
    if (!geschafft) wahlen.unshift({text:textVon("nachspiel.weiter"), klein:textVon("nachspiel.weiter-klein", {betrag:chf(ziel), ruf:ZIEL_RUF}),
      tun:()=>{ S.ende = null; S.nachspiel = {seit:S.tag}; notiz(textVon("nachspiel.gestartet", {betrag:chf(ziel)}), "gut"); tempoSetzen(vorherTempo); }});
    const nachspielText = grund === "nachspiel" ? textVon("nachspiel.erreicht", {tag:S.ende.tag, tage:S.ende.tag - (etappenEnde() - ZIEL_TAGE)}) + "<br><br>" : "";
    if (hilfeRunden) wahlen.push(...hilfeRunden);
    else wahlen.push({text:textVon("logikfixes.neue-runde-starten"), klein:textVon("logikfixes.speicherplatz-und-schwierigkeit-waehlen"), tun:()=>{ setTimeout(zuruecksetzen,0); }});
    dialogZeigen({
      art:textVon("logikfixes.etappe-tage", {p1:(S.etappe), p2:(ZIEL_TAGE)}),
      titel: geschafft ? textVon("medaille.titel", {medaille:textVon("medaille." + med)}) : textVon("abschlusszerti.etappenziel-verfehlt"),
      text: medailleKopf + nachspielText + textVon(ohneInvestitionen() ? "logikfixes.laufend-ziel-ruf-ziel" : "logikfixes.etappengewinn-ziel-ruf-ziel", {p1:(chf(gewinn)), p2:(chf(ziel)), p3:(Math.round(S.ruf)), p4:(ZIEL_RUF)})
          + textVon("logikfixes.schwierigkeit", {p1:(schwierigkeitInfo().icon), p2:(schwierigkeitInfo().name), p3:(verkaufsEffektText())})
          + (geschafft
              ? textVon("logikfixes.du-hast-geld-verdient") + " " + medailleRest
              : (gewinn >= ziel
                 ? textVon("logikfixes.der-gewinn-stimmt-aber")
                 : textVon("logikfixes.der-gewinn-reicht-noch")))
          + (hilfeRunden ? "<br><br>" + textVon("bonus.frageEtappe") : "")
          + freischaltText,
      wahlen
    });
  }

  /* ---------- 2. Herkunftsnachweise ---------- */
  const NACHWEIS_KOSTEN = 30000;
  const nachweisDurchPerk = () => perkHat("ruf2") ? "zertifiziert" : perkHat("ruf1") ? "dokumentiert" : "";
  const geprueft = () => offeneMinen().filter(id => S.minen[id] && S.minen[id].nachweis).length;

  const rufSeg = WISSEN.find(s => s.id === "ruf");
  if (rufSeg){
    const p1 = rufSeg.perks.find(p => p.id === "ruf1");
    const p2 = rufSeg.perks.find(p => p.id === "ruf2");
    if (p1){
      p1.text = textVon("logikfixes.ein-transparenzbericht-dokumentiert-die");
      p1.wirkung = [textVon("logikfixes.herkunftsnachweise-fuer-alle-quellen"), textVon("logikfixes.ruf-sofort"), textVon("logikfixes.nachfrage")];
    }
    if (p2){
      p2.text = textVon("logikfixes.unabhaengige-stellen-pruefen-alle");
      p2.wirkung = [textVon("logikfixes.herkunftsnachweise-zertifiziert"), textVon("logikfixes.nachfrage-2"), textVon("logikfixes.rufverluste")];
    }
  }

  function nachweisKarte(id){
    const m = S.minen[id];
    if (!m || tutorialLaeuft()) return "";
    const perk = nachweisDurchPerk();
    const ok = !!(perk || m.nachweis);
    const status = perk ? textVon("logikfixes.perk-bericht", {perk}) : m.nachweis ? textVon("logikfixes.geprueft") : textVon("logikfixes.fehlt");
    const genug = S.kasse >= NACHWEIS_KOSTEN;
    return `<div class="karte nachweiskarte ${ok ? "sicher" : "offen"}">
      <h3>${textVon("logikfixes.nachweis.titel")}</h3>
      <div class="ort">${textVon("logikfixes.nachweis.text")}</div>
      <div class="zeile"><span>${textVon("kern.sicherheit.status")}</span><b style="color:${ok ? "var(--gruen)" : "var(--warn)"}">${status}</b></div>
      ${ok ? "" : `<button class="cta gruen" data-didaktik="nachweis" data-id="${id}" ${genug ? "" : "disabled"}>${IK.schild}${textVon(genug ? "logikfixes.herkunft-pruefen" : "logikfixes.zu-wenig-geld")} ${geldMarke(NACHWEIS_KOSTEN)}</button>`}
    </div>`;
  }

  /* Rohstoffquelle: Nachweis-Karte vor der Zufriedenheit (Reihenfolge: module/blatt.js) */
  (window.__erzweltBlattTeile ||= {}).nachweis = nachweisKarte;

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-didaktik='nachweis']");
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const id = b.dataset.id, m = S.minen[id];
    if (!m || m.nachweis || S.kasse < NACHWEIS_KOSTEN) return;
    S.kasse -= NACHWEIS_KOSTEN; S.ausgegeben += NACHWEIS_KOSTEN; m.nachweis = true;
    const n = offeneMinen().length, g = geprueft();
    notiz(textVon("logikfixes.herkunft-geprueft-von-rohstoffquellen", {p1:(MINEN.find(x => x.id === id).ort), p2:(g), p3:(n)}), "gut");
    speichern(); blattStand = ""; seitenStand = ""; zeichnen();
  }, true);

  /* Ziel-Reiter: Nachweis-Zähler und Hilfe in der Karte «Lieferkettennachweise» (module/seiten.js) */
  (window.__erzweltSeitenTeile ||= {}).zielNachweis = function(){
    const n = offeneMinen().length, g = geprueft(), perk = nachweisDurchPerk();
    const hilfe = perk
      ? textVon("logikfixes.der-transparenzbericht-gilt-fuer")
      : textVon("logikfixes.nachweis-holen-quelle-oeffnen", {p1:(chf(NACHWEIS_KOSTEN))});
    return `${perk ? "" : `<div class="zeile"><span>${textVon("logikfixes.ziel.geprueft")}</span><b>${textVon("logikfixes.ziel.von", {g, n})}</b></div>`}
      <div class="notiz">${textVon("logikfixes.ziel.nachweis-gesetz", {hilfe})}</div>`;
  };

  const gesetz = EREIGNISSE.find(e => e.id === "lieferkettengesetz");
  if (gesetz){
    gesetz.bau = function(){
      const status = nachweisStatus();
      if (status.stufe === 0){
        const n = offeneMinen().length, fehlen = n - geprueft();
        S.kasse -= 180000; S.ausgegeben += 180000;
        return {passiv:true, text:textVon("logikfixes.lieferkettengesetz-fuer-von-rohstoffquellen", {p1:(fehlen), p2:(n)}), art:"alarm"};
      }
      for (const f of S.fabriken || []) S.nachfrageMod[f.produkt] = {faktor:1.3, bis:S.tag+90};
      return {passiv:true, text:textVon("logikfixes.lieferkettengesetz-deine-nachweise-sind", {p1:(status.text)}), art:"gut"};
    };
  }

  /* ---------- 3. Taiwan ohne Rohstoffpreis ---------- */
  const taiwan = EREIGNISSE.find(e => e.id === "taiwan");
  if (taiwan){
    taiwan.bau = function(){
      S.nachfrageMod.phone = {faktor:1.5, bis:S.tag+70};
      S.nachfrageMod.konsole = {faktor:1.5, bis:S.tag+70};
      return {passiv:true, text:textVon("logikfixes.erdbeben-bei-taiwan-andere"), art:"warn"};
    };
  }

  /* ---------- 4. Recherche: Folge über den Ruf ---------- */
  const recherche = EREIGNISSE.find(e => e.id === "kinderarbeit");
  if (recherche){
    recherche.bau = function(id = offeneMinen().find(i => !S.minen[i].nachweis)){
      const def = MINEN.find(x => x.id === id);
      return {
        offenesEreignis:{id:recherche.id, mine:id},
        art:textVon("didacticevents.recherche"), titel:textVon("didacticevents.fragen-zu-deiner-lieferkette"), land:def.land,
        text:textVon("didacticevents.eine-recherche-stellt-fragen", {p1:(def.ort)}),
        wahlen:[
          {text:textVon("didacticevents.unabhaengige-pruefung-beauftragen"), kosten:90000, klein:textVon("logikfixes.chf-unter-zeitdruck-teurer"),
           tun(){ S.kasse-=90000; S.ausgegeben+=90000; S.minen[id].nachweis=true; notiz(textVon("didacticevents.unabhaengige-pruefung-abgeschlossen", {p1:(def.ort)}),"gut"); }},
          {text:textVon("didacticevents.keine-pruefung-vorlegen"), klein:textVon("logikfixes.kostet-nichts-ruf-sinkt"),
           tun(){ rufAendern(-18); notiz(textVon("logikfixes.keine-unabhaengigen-nachweise-vorgelegt"),"alarm"); }}
        ]
      };
    };
  }

  const style = document.createElement("style");
  style.id = "erzwelt-logik-fixes-style";
  style.textContent = `.nachweiskarte.offen{border:2px solid #e6b450}.nachweiskarte.sicher{border:2px solid #75aa93}`;
  document.head.appendChild(style);

  const medStil = document.createElement("style");
  medStil.textContent = `.abschluss-medaille{display:flex;align-items:center;gap:12px;margin:0 0 10px;padding:8px 10px;border-radius:12px;background:#fff8e6}
    .abschluss-medaille.keine{background:#f3ede2}
    .abschluss-medaille svg{flex:none}
    .abschluss-medaille p{margin:0;font-size:var(--f0,14px)}
    .abschluss-medaille b{font-size:var(--f1,16px)}`;
  document.head.append(medStil);
  window.__erzweltLogikFixes = {version:3, ziele:ZIEL_NACH_STUFE, zielGewinn, zielWert, investitionswert, etappenInvestitionen, NACHWEIS_KOSTEN, abschlussZeigen};
  seitenStand = ""; blattStand = "";
})();
