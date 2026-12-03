"use strict";
/* ============================================================
   REGELN UND BUCHUNGEN

   Einziger Ort, an dem produktBuchen, wareVerkaufen, warenPreis,
   etappeWeiter, neuerZustand, mineErlaubt, gesperrt und anstellbar
   festgelegt werden. Andere Dateien umhüllen diese Funktionen nicht,
   sondern melden einen Schritt in window.__erzweltRegelnTeile an
   (der Build prüft das: scripts/neuzuweisungen.mjs --pruefen).

   Schritt                 Datei                   Wirkung
   ----------------------  ----------------------  ----------------------------
   buchenVor(p, h, v, e)   geld-sichtbar.js        Erlös für «+Geld» sammeln
   buchenVor / buchenNach  produktentdeckungen.js  erstes Stück → Entdeckung
   verkauft(ergebnis)      premium-spielgefuehl.js Kasse zeigt den Erlös
   preisFaktor(p)          produktentwicklung.js   Preis nach Forschungsstufe
   etappeVor()             logik-fixes.js          Investitionswert merken
   neuerZustand(z)         einfuehrung.js          neue Runde mit 0 Personen
   mineErlaubt(id)         einfuehrung.js          Einführung: nur der Zielort
   gesperrt(art, id)       einfuehrung.js          Einführung: nur der Zielort
   anstellbar()            einfuehrung.js          Einführung: nicht im Team-Reiter

   Wächter (mineErlaubt, gesperrt, anstellbar) geben einen Wert zurück,
   wenn sie entscheiden, sonst undefined; dann gilt die Regel des Kerns.
   ============================================================ */
(function(){
  const T = (window.__erzweltRegelnTeile ||= {});
  const kern = {produktBuchen, wareVerkaufen, warenPreis, etappeWeiter, neuerZustand, mineErlaubt, gesperrt, anstellbar};
  const waechter = (name, args, sonst) => {
    const r = T[name]?.(...args);
    return r !== undefined ? r : sonst();
  };

  produktBuchen = function(produkt, hergestellt, verkauft = 0, erloes = 0){
    for (const teil of T.buchenVor || []) teil(produkt, hergestellt, verkauft, erloes);
    kern.produktBuchen(produkt, hergestellt, verkauft, erloes);
    for (const teil of T.buchenNach || []) teil(produkt, hergestellt, verkauft, erloes);
  };

  wareVerkaufen = function(grenze){
    const ergebnis = kern.wareVerkaufen(grenze);
    T.verkauft?.(ergebnis);
    return ergebnis;
  };

  warenPreis = function(p){
    return kern.warenPreis(p) * (T.preisFaktor ? T.preisFaktor(p) : 1);
  };

  etappeWeiter = function(...args){
    T.etappeVor?.();
    return kern.etappeWeiter.apply(this, args);
  };

  neuerZustand = function(){
    const z = kern.neuerZustand.apply(this, arguments);
    T.neuerZustand?.(z);
    return z;
  };

  mineErlaubt = id => waechter("mineErlaubt", [id], () => kern.mineErlaubt(id));
  gesperrt = (art, id) => waechter("gesperrt", [art, id], () => kern.gesperrt(art, id));
  anstellbar = () => waechter("anstellbar", [], () => kern.anstellbar());

  /* Mehrere Dateien dürfen vor und nach dem Buchen etwas tun */
  T.buchenVor ||= [];
  T.buchenNach ||= [];
})();
