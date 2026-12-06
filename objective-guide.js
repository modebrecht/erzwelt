"use strict";
/* ============================================================
   OBJECTIVE GUIDE

   Sichtbarer Hilfeweg fuer Lernende, die nicht wissen, wo sie als
   Naechstes klicken sollen. Der bestehende Hinweis bleibt als Ganzes
   anklickbar; zusaetzlich zeigt ein eindeutiger Button das aktuelle Ziel.

   Keine Progression und keine Wirtschaft werden veraendert.
   ============================================================ */
(function(){
  const VERSION=3;

  /* Stil der Aufgabenkarte: aufgabe-stil.js */

  const arrowSvg=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h12M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  function guideAvailable(q){
    if(!q||q.hidden||offenesBlatt) return false;
    if(q.querySelector(".wissen-quest-action")||q.classList.contains("wissen-bereit")) return false;
    return q.dataset.contextAction==="1";
  }

  function syncGuide(){
    const q=document.getElementById("quest");
    if(!q) return;
    q.querySelector(".objective-guide-action")?.remove();
    if(!guideAvailable(q)) return;

    const button=document.createElement("button");
    button.type="button";
    button.className="objective-guide-action";
    button.dataset.objectiveGuide="1";
    button.innerHTML=`${arrowSvg}<span>${textVon("objectiveguide.ziel-zeigen")}</span>`;
    button.setAttribute("aria-label",textVon("objectiveguide.aktuelles-ziel-anzeigen"));
    button.addEventListener("click",e=>{
      e.preventDefault();
      e.stopPropagation();
      q.click();
    });

    const progress=document.getElementById("q-punkte");
    if(progress) progress.insertAdjacentElement("beforebegin",button);
    else q.appendChild(button);
    if(typeof questHoeheMessen==="function") questHoeheMessen();
  }

  /* Nach jedem Zeichnen der Aufgabenkarte (module/quest.js) */
  (window.__erzweltQuestTeile ||= {}).zielZeigen=syncGuide;

  /* Falls ein Klick ausserhalb des Hinweiss den Kontext aendert, ist der
     Button nach dem naechsten Render ebenfalls korrekt. */
  document.addEventListener("click",e=>{
    if(e.target.closest("#quest")) return;
    requestAnimationFrame(syncGuide);
  });

  syncGuide();
  window.__erzweltObjectiveGuide={version:VERSION,label:textVon("objectiveguide.ziel-zeigen-2")};
})();
