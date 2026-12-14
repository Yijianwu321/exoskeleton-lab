(function(){
  "use strict";

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduce = motionQuery.matches;

  /* ---------- timeline engine ----------
     Progress is measured from the timeline block's own geometry, updated inside a
     requestAnimationFrame loop that only runs while the block is on screen. No
     scroll listener, no library. Reduced motion gets the finished state at rest. */
  var tl      = document.querySelector("[data-timeline]");
  if(!tl) return;
  var rail    = document.querySelector(".tlx__rail");
  var fill    = document.getElementById("tlxFill");
  var head    = document.getElementById("tlxHead");
  var meter   = document.getElementById("tlxMeter");
  var pctOut  = document.getElementById("tlxPct");
  if(!rail || !fill || !head || !meter || !pctOut) return;
  var rows    = Array.prototype.slice.call(tl.querySelectorAll("[data-row]"));
  var idxLinks= Array.prototype.slice.call(document.querySelectorAll(".tlx__index a"));
  var lastPct = -1;

  function clamp01(v){ return v<0?0:(v>1?1:v); }

  function paint(){
    var r  = rail.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    /* Use the rail's geometry and reachable document end, so the last entry
       completes even when the closing section is shorter than the viewport. */
    var y = window.scrollY;
    var startY = r.top + y - vh*0.78;
    var endY = Math.min(r.bottom + y - vh*0.22,
      Math.max(0, document.documentElement.scrollHeight - vh));
    var p = clamp01((y - startY) / Math.max(1, endY - startY));

    var railH = Math.max(0, r.height - 9);
    fill.style.transform = "scaleY(" + p + ")";
    head.style.transform = "translateY(" + (p * railH) + "px)";

    /* A node fills once the rail's fill has actually reached it, and stays filled
       from then on. is-active only adds emphasis (size + halo) to the row you are
       looking at, so a passed node can never fall back to white. */
    var headY = r.top + p * railH + 4.5;
    rows.forEach(function(row){
      var node = row.querySelector(".tlx__node");
      if(!node) return;
      var nb = node.getBoundingClientRect();
      row.classList.toggle("is-passed", (nb.top + nb.height/2) <= headY + 1.5);
    });

    var pct = Math.round(p*100);
    if(pct !== lastPct){
      lastPct = pct;
      pctOut.textContent = pct;
      meter.style.width = pct + "%";
    }

    /* the row nearest the middle of the viewport is the active one */
    var best = null, bestD = Infinity;
    rows.forEach(function(row){
      var rr = row.getBoundingClientRect();
      var c  = rr.top + rr.height/2;
      var d  = Math.abs(c - vh*0.45);
      if(d < bestD){ bestD = d; best = row; }
    });
    rows.forEach(function(row){ row.classList.toggle("is-active", row === best); });
    idxLinks.forEach(function(a){
      var active = best && a.getAttribute("href") === "#" + best.id;
      a.classList.toggle("is-active", active);
      if(active) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    });
  }

  var raf = null, live = false;
  function loop(){
    if(!live || reduce){ raf = null; return; }
    paint();
    raf = requestAnimationFrame(loop);
  }
  function syncMotion(){
    reduce = motionQuery.matches;
    if(reduce){
      if(raf !== null){ cancelAnimationFrame(raf); raf = null; }
      fill.style.transform = "scaleY(1)";
      head.style.display = "none";
      pctOut.textContent = "100";
      meter.style.width = "100%";
      rows.forEach(function(row,i){
        row.classList.toggle("is-active",i===0);
        row.classList.add("is-passed");
      });
      idxLinks.forEach(function(a,i){
        a.classList.toggle("is-active",i===0);
        if(i===0) a.setAttribute("aria-current","step");
        else a.removeAttribute("aria-current");
      });
    }else{
      head.style.display = "";
      lastPct = -1;
      paint();
      if(live && raf === null){ raf = requestAnimationFrame(loop); }
    }
  }
  if("IntersectionObserver" in window){
    var vio = new IntersectionObserver(function(es){
      live = es[0].isIntersecting;
      if(live && !reduce && raf === null){ raf = requestAnimationFrame(loop); }
    },{rootMargin:"160px 0px"});
    vio.observe(tl);
  }else{
    live = true;
  }
  motionQuery.addEventListener("change",syncMotion);
  syncMotion();
})();
