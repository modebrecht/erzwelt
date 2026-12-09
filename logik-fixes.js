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

  /* Abschluss kompakt (9.12.2026, Matty: «Etappenziel verfehlt hat kaum Platz auf einem gewöhnlichen Natel»):
     ein Kasten mit Betrag, Balken, Ziel und Ruf, ein Satz, Knöpfe in Reihen (dialogZeigen: klasse, reihe). */
  function abschlussZeigen(vorherTempo = 1, mittelUnlock = false){
    const {grund, gewinn, geschafft} = S.ende;
    const ziel = zielGewinn();
    // Auf Einfach verfehlt: neue Runde von vorn, wahlweise mit mehr Verkaufserlös – drei kleine Knöpfe in einer Reihe
    const hilfeRunden = S.schwierigkeit === "einfach" && !geschafft && window.__erzweltSpielstaende
      ? [0, 40, 60].map(prozent => ({
          text: textVon("abschluss.runde", {prozent:prozent || 20}), reihe:"neu", reiheText:textVon("abschluss.neu-text"),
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
        art:textVon("abschlusszerti.insolvenz"), titel:textVon("logikfixes.die-firma-ist-zahlungsunfaehig"), klasse:"kompakt abschluss",
        text:textVon("logikfixes.deine-kasse-ist-unter", {p1:(S.tag)}) + pleiteGrund(),
        wahlen: hilfeRunden || [{text:textVon("logikfixes.neue-runde-starten"), klein:textVon("logikfixes.schwierigkeit-neu-waehlen"), tun:()=>{ setTimeout(zuruecksetzen,0); }}]
      });
      return;
    }

    // Medaille (nur wenn geschafft): Bild, «Du hast Silber geholt!», die drei Schwellen
    const med = geschafft ? (S.ende.medaille || medailleFuer(gewinn)) : null;
    const m = medaillenStufen(), naechste = MEDAILLEN_ARTEN.find(a => gewinn < m[a]);
    const stufenText = textVon("medaille.stufen", {bronze:mioText(m.bronze), silber:mioText(m.silber), gold:mioText(m.gold)});
    const medailleKopf = med ? `<div class="abschluss-medaille">${medailleSvg(med, 52)}<p><b>${textVon("medaille.gewonnen", {medaille:textVon("medaille." + med)})}</b><br>${stufenText}</p></div>` : "";
    const medailleRest = !naechste ? textVon("medaille.gold-erreicht")
      : textVon("medaille.fehlte", {medaille:textVon("medaille." + naechste), betrag:chf(m[naechste] - Math.max(0, gewinn))});
    // Stand: Betrag, Balken bis zum Ziel (nur wenn verfehlt), Ziel und Ruf
    const rufOk = S.ruf >= ZIEL_RUF, anteil = Math.max(0, Math.min(1, gewinn / ziel));
    const stand = `<div class="abschluss-stand">
        <div class="kopf"><span>${textVon(ohneInvestitionen() ? "abschluss.laufend" : "abschluss.etappengewinn")}</span><b>${chf(gewinn)}</b></div>
        ${geschafft ? "" : `<div class="abschluss-balken"><i style="width:${Math.round(anteil * 100)}%"></i></div>`}
        <div class="fuss"><span>${textVon(gewinn >= ziel ? "abschluss.ziel-ok" : "abschluss.ziel", {betrag:chf(ziel)})}</span>
          <span class="${rufOk ? "ok" : "nein"}">${textVon(rufOk ? "abschluss.ruf-ok" : "abschluss.ruf-tief", {ruf:Math.round(S.ruf), ziel:ZIEL_RUF})}</span></div>
      </div>`;
    const nachspielText = grund === "nachspiel" ? textVon("nachspiel.erreicht", {tag:S.ende.tag, tage:S.ende.tag - (etappenEnde() - ZIEL_TAGE)}) + " " : "";
    const satz = geschafft ? nachspielText + medailleRest
      : gewinn < ziel ? textVon("abschluss.fehlt", {betrag:chf(ziel - Math.max(0, gewinn))})
      : textVon("abschluss.ruf-fehlt", {ziel:ZIEL_RUF});
    const freischaltText = mittelUnlock ? "<br>" + textVon("logikfixes.schwer-freigeschaltet-du-kannst") : "";

    // Knöpfe: verfehlt Weiterspielen · PDF · Neu starten [+20 | +40 | +60] oder Neue Runde; erreicht [PDF | Etappe 2] · Neue Runde
    // PDF-Knopf: abschluss-zertifikat.js setzt ihn vorne in die Reihe «abschluss»
    // Ziel verfehlt: nur «Weiterspielen bis zum Ziel» (golden). «Etappe 2 starten» (Zählung von vorn, ohne Medaille) gab
    // es dort auch – Matty: «Ist das dasselbe wie weiterspielen? Ich verstehe das nicht.» Darum nur nach erreichtem Ziel.
    const wahlen = geschafft
      ? [{text:textVon("logikfixes.weiter-etappe", {p1:((S.etappe||1)+1)}), reihe:"abschluss", tun:()=>{ etappeWeiter(vorherTempo); }}]
      : [{text:textVon("nachspiel.weiter"), klein:textVon("nachspiel.weiter-klein", {betrag:chf(ziel), ruf:ZIEL_RUF}), haupt:true,
          tun:()=>{ S.ende = null; S.nachspiel = {seit:S.tag}; notiz(textVon("nachspiel.gestartet", {betrag:chf(ziel)}), "gut"); tempoSetzen(vorherTempo); }}];
    if (hilfeRunden) wahlen.push(...hilfeRunden);
    else wahlen.push({text:textVon("logikfixes.neue-runde-starten"), tun:()=>{ setTimeout(zuruecksetzen,0); }});
    dialogZeigen({
      art:textVon("logikfixes.etappe-tage", {p1:(S.etappe), p2:(ZIEL_TAGE)}), klasse:"kompakt abschluss",
      titel: geschafft ? textVon("medaille.titel", {medaille:textVon("medaille." + med)}) : textVon("abschlusszerti.etappenziel-verfehlt"),
      text: medailleKopf + stand + `<p class="abschluss-satz">${satz}${freischaltText}</p>`,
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
  medStil.textContent = `.abschluss-medaille{display:flex;align-items:center;gap:12px;margin:0 0 8px;padding:8px 10px;border-radius:12px;background:#fff8e6}
    .abschluss-medaille svg{flex:none}
    .dialog .abschluss-medaille p{margin:0;font-size:var(--f0,14px);line-height:1.35}
    .abschluss-medaille b{font-size:var(--f1,16px)}
    .abschluss-stand{background:#fff;border-radius:12px;padding:9px 12px;margin:0 0 8px;box-shadow:0 2px 0 #e0d3b8}
    .abschluss-stand .kopf,.abschluss-stand .fuss{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
    .abschluss-stand .kopf span{font-size:var(--f0);color:var(--grau);font-weight:700}
    .abschluss-stand .kopf b{font-family:"Baloo 2",sans-serif;font-size:var(--f3);white-space:nowrap}
    .abschluss-stand .fuss{font-size:var(--f0);font-weight:700;color:var(--grau);flex-wrap:wrap}
    .abschluss-stand .fuss .ok{color:#1d7a4f}.abschluss-stand .fuss .nein{color:#b23a2f}
    .abschluss-balken{height:8px;border-radius:99px;background:#efe6d4;margin:5px 0 6px;overflow:hidden}
    .abschluss-balken i{display:block;height:100%;border-radius:99px;background:var(--gold,#f2b632)}
    .dialog .abschluss-satz{margin:0;font-size:var(--f1);line-height:1.4}`;
  document.head.append(medStil);
  window.__erzweltLogikFixes = {version:3, ziele:ZIEL_NACH_STUFE, zielGewinn, zielWert, investitionswert, etappenInvestitionen, NACHWEIS_KOSTEN, abschlussZeigen};
  seitenStand = ""; blattStand = "";
})();
