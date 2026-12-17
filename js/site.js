/* Tupilak : comportements du site (maquette OBT Agency, décembre 2026).
   En-tête, menu mobile, diaporama de l'accueil, onglets des sorties, rubans qui défilent,
   visionneuse des photos, filtres du blog et des topos, formulaire de contact,
   et démonstration de l'espace auteur (articles enregistrés dans le navigateur). */
(function () {
  "use strict";

  var doc = document;
  var racine = doc.body.getAttribute("data-racine") || "";
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NB = " ", NNB = " ";
  var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  // un seul blog en trois rubriques (retouche de Tom du 16/12)
  var BLOGS = {
    guide: { nom: "Guide de haute montagne", page: "guide.html", contact: "guide" },
    editions: { nom: "Éditions Tupilak", page: "editions.html", contact: "edition" },
    escalade: { nom: "Topos escalade et ski", page: "escalade.html", contact: "escalade" }
  };
  var CLE = "tupilak.articles";

  function toutes(sel, base) { return Array.prototype.slice.call((base || doc).querySelectorAll(sel)); }
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* même typographie que la construction : espaces insécables devant les unités et la ponctuation haute */
  function typo(t) {
    return String(t)
      .replace(/(\d) (\d{3})(?!\d)/g, "$1" + NNB + "$2")
      .replace(/(\d) (?=(m|km|h|heures?|jours?|nuits?|semaines?|personnes?|longueurs?|ans|places|voies|mètres|litres)\b)/g, "$1" + NB)
      .replace(/« /g, "«" + NB).replace(/ »/g, NB + "»")
      .replace(/ :/g, NB + ":").replace(/ ([;?!])/g, NNB + "$1");
  }
  function dateFr(iso) {
    var p = iso.split("-"), j = parseInt(p[2], 10);
    return (j === 1 ? "1er" : j) + " " + MOIS[parseInt(p[1], 10) - 1] + " " + p[0];
  }
  function lireArticles() {
    try { var l = JSON.parse(localStorage.getItem(CLE)); return Array.isArray(l) ? l : []; } catch (e) { return []; }
  }
  function ecrireArticles(l) { localStorage.setItem(CLE, JSON.stringify(l)); }
  function srcImage(a) { return /^data:/.test(a.image) ? a.image : racine + "images/" + a.image; }
  var FLECHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ------------------------------------------------ en-tête et menu */
  var entete = doc.querySelector("[data-entete]");
  if (entete && !entete.hasAttribute("data-toujours-plein")) {
    var majEntete = function () { entete.classList.toggle("est-plein", window.scrollY > 40); };
    majEntete();
    window.addEventListener("scroll", majEntete, { passive: true });
  }
  var burger = doc.querySelector(".entete__burger");
  function fermerMenu() {
    if (!entete || !entete.classList.contains("menu-ouvert")) return;
    entete.classList.remove("menu-ouvert");
    doc.body.classList.remove("menu-bloque");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Ouvrir le menu");
  }
  if (burger) {
    burger.addEventListener("click", function () {
      var ouvert = entete.classList.toggle("menu-ouvert");
      doc.body.classList.toggle("menu-bloque", ouvert);
      burger.setAttribute("aria-expanded", ouvert ? "true" : "false");
      burger.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    });
    toutes(".menu a, .entete__appel").forEach(function (a) { a.addEventListener("click", fermerMenu); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") fermerMenu(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1080) fermerMenu(); });
  }

  /* ------------------------------------------------ diaporama de l'accueil */
  var diapo = doc.querySelector("[data-diapo]");
  if (diapo) {
    var vues = toutes(".diapo__vue", diapo);
    var barre = doc.querySelector("[data-diapo-barre]");
    var pistes = toutes(".diapo__piste", barre);
    var num = barre.querySelector("[data-diapo-num]");
    var legende = barre.querySelector(".diapo__legende");
    var heros = diapo.parentElement;
    /* 4 s par photo (Tom, 17/12/2026 : « un peu plus vite » ; 6 s avant) */
    var DUREE = 4000, courant = 0, minuteur = null, debut = 0, reste = DUREE, enPause = false;
    barre.style.setProperty("--duree", DUREE / 1000 + "s");

    var montrer = function (n) {
      courant = (n + vues.length) % vues.length;
      vues.forEach(function (v, k) { v.classList.toggle("est-active", k === courant); });
      pistes.forEach(function (p, k) {
        p.classList.remove("est-active");
        p.classList.toggle("est-vue", k < courant);
        p.setAttribute("aria-current", k === courant ? "true" : "false");
      });
      void barre.offsetWidth; /* relance l'animation de la piste active */
      pistes[courant].classList.add("est-active");
      num.textContent = (courant + 1 < 10 ? "0" : "") + (courant + 1);
      legende.textContent = vues[courant].getAttribute("data-legende");
      reste = DUREE;
      programmer();
    };
    var programmer = function () {
      clearTimeout(minuteur);
      if (reduit || enPause) return;
      debut = Date.now();
      minuteur = setTimeout(function () { montrer(courant + 1); }, reste);
    };
    var pauser = function () {
      if (enPause) return;
      enPause = true;
      barre.classList.add("est-en-pause");
      clearTimeout(minuteur);
      reste = Math.max(400, reste - (Date.now() - debut));
    };
    var reprendre = function () {
      if (!enPause) return;
      enPause = false;
      barre.classList.remove("est-en-pause");
      programmer();
    };
    pistes.forEach(function (p, k) { p.addEventListener("click", function () { montrer(k); }); });
    barre.querySelector("[data-diapo-prec]").addEventListener("click", function () { montrer(courant - 1); });
    barre.querySelector("[data-diapo-suiv]").addEventListener("click", function () { montrer(courant + 1); });
    heros.addEventListener("mouseenter", pauser);
    heros.addEventListener("mouseleave", reprendre);
    barre.addEventListener("focusin", pauser);
    barre.addEventListener("focusout", reprendre);
    barre.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); montrer(courant + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); montrer(courant - 1); }
    });
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) pauser(); else reprendre(); });
    var x0 = null;
    heros.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    heros.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) montrer(courant + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    if (reduit) barre.classList.add("est-en-pause");
    montrer(0);
  }

  /* ------------------------------------------------ onglets des sorties */
  toutes('[role="tablist"]').forEach(function (liste) {
    var onglets = toutes('[role="tab"]', liste);
    var choisir = function (t, focus) {
      onglets.forEach(function (o) {
        var s = o === t;
        o.setAttribute("aria-selected", s ? "true" : "false");
        o.tabIndex = s ? 0 : -1;
        doc.getElementById(o.getAttribute("aria-controls")).hidden = !s;
      });
      var panneau = doc.getElementById(t.getAttribute("aria-controls"));
      toutes("[data-defile]", panneau).forEach(function (d) { if (d.majDefile) d.majDefile(true); });
      if (focus) t.focus();
    };
    onglets.forEach(function (o, k) {
      o.addEventListener("click", function () { choisir(o); });
      o.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (e.key === "Home") { e.preventDefault(); choisir(onglets[0], true); }
        if (e.key === "End") { e.preventDefault(); choisir(onglets[onglets.length - 1], true); }
        if (d) { e.preventDefault(); choisir(onglets[(k + d + onglets.length) % onglets.length], true); }
      });
    });
    var cible = location.hash.slice(1);
    onglets.forEach(function (o) { if (o.getAttribute("aria-controls") === cible) { choisir(o); } });
  });

  /* ------------------------------------------------ rubans qui défilent de gauche à droite */
  toutes("[data-defile]").forEach(function (d) {
    var piste = d.querySelector(".defile__piste");
    var prec = d.querySelector("[data-defile-prec]"), suiv = d.querySelector("[data-defile-suiv]");
    var barre = d.querySelector(".defile__barre span");
    var pas = function () {
      var c = piste.querySelector(".defile__case");
      if (!c) return piste.clientWidth;
      var g = parseFloat(getComputedStyle(piste).columnGap) || 0;
      // on avance d'autant de cases entières qu'il en tient à l'écran, au moins une
      return Math.max(1, Math.floor((piste.clientWidth + g) / (c.offsetWidth + g))) * (c.offsetWidth + g);
    };
    var maj = function (debut) {
      if (debut === true) piste.scrollLeft = 0;
      var max = piste.scrollWidth - piste.clientWidth;
      prec.disabled = piste.scrollLeft <= 8;
      suiv.disabled = piste.scrollLeft >= max - 8;
      d.classList.toggle("defile--plein", max <= 2);
      var vu = piste.scrollWidth ? piste.clientWidth / piste.scrollWidth : 1;
      barre.style.setProperty("--vu", Math.min(100, vu * 100) + "%");
      barre.style.setProperty("--pos", (max > 0 ? (piste.scrollLeft / max) * (1 - vu) * 100 : 0) + "%");
    };
    d.majDefile = maj;
    prec.addEventListener("click", function () { piste.scrollBy({ left: -pas(), behavior: reduit ? "auto" : "smooth" }); });
    suiv.addEventListener("click", function () { piste.scrollBy({ left: pas(), behavior: reduit ? "auto" : "smooth" }); });
    piste.addEventListener("scroll", function () { maj(); }, { passive: true });
    piste.addEventListener("keydown", function (e) {
      if (e.target !== piste) return;
      if (e.key === "ArrowRight") { e.preventDefault(); suiv.click(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prec.click(); }
    });
    window.addEventListener("resize", function () { maj(); });
    maj();
  });

  /* ------------------------------------------------ visionneuse des photos */
  function ouvrir(d) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
  function fermer(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
  toutes("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) fermer(d); });
    toutes("[data-fermer]", d).forEach(function (b) { b.addEventListener("click", function () { fermer(d); }); });
  });

  var visionneuse = doc.querySelector(".visionneuse");
  if (visionneuse) {
    var liens = toutes("[data-visionneuse]");
    var vImg = visionneuse.querySelector("img"), vLeg = visionneuse.querySelector("figcaption"), vI = 0;
    var afficher = function (k) {
      vI = (k + liens.length) % liens.length;
      vImg.src = liens[vI].getAttribute("href");
      vImg.alt = liens[vI].getAttribute("data-legende");
      vLeg.textContent = liens[vI].getAttribute("data-legende");
    };
    liens.forEach(function (a, k) {
      a.addEventListener("click", function (e) { e.preventDefault(); afficher(k); ouvrir(visionneuse); });
    });
    visionneuse.querySelector("[data-prec]").addEventListener("click", function () { afficher(vI - 1); });
    visionneuse.querySelector("[data-suiv]").addEventListener("click", function () { afficher(vI + 1); });
    visionneuse.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") afficher(vI + 1);
      if (e.key === "ArrowLeft") afficher(vI - 1);
    });
    if (liens.length < 2) toutes("[data-prec], [data-suiv]", visionneuse).forEach(function (b) { b.hidden = true; });
    // « Voir le topo dessiné » de la fiche ouvre la même photo de la galerie dans la visionneuse
    toutes("[data-voir-topo]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        for (var k = 0; k < liens.length; k++) if (liens[k].getAttribute("href") === b.getAttribute("href")) { e.preventDefault(); afficher(k); ouvrir(visionneuse); return; }
      });
    });
  }

  /* ------------------------------------------------ articles publiés depuis l'espace auteur (démonstration) */
  function carteLocale(a) {
    var fiche = "";
    if (a.blog === "escalade" && a.fiche) {
      var morceaux = a.fiche.filter(function (f) { return f[0] === "Hauteur" || f[0] === "Difficulté max"; }).slice(0, 2);
      if (morceaux.length) fiche = '<ul class="carte-article__fiche">' + morceaux.map(function (f) { return "<li>" + esc(typo(f[1])) + "</li>"; }).join("") + "</ul>";
    }
    // sur la page des topos l'étiquette donne le massif, ailleurs la rubrique
    var etiquette = a.massif && doc.querySelector('[data-filtre-sur="massif"]') ? a.massif : BLOGS[a.blog].nom;
    return '<a class="carte-article est-vu" data-local href="' + racine + "blog/article.html?id=" + encodeURIComponent(a.id) + '"' +
      ' data-rubrique="' + esc(a.blog) + '"' + (a.massif ? ' data-massif="' + esc(a.massif) + '"' : "") + ">" +
      '<div class="carte-article__image"><img src="' + esc(srcImage(a)) + '" alt="" loading="lazy">' +
      '<span class="carte-article__etiquette">' + esc(etiquette) + "</span>" +
      '<span class="carte-article__nouveau">Nouveau</span></div>' +
      '<div class="carte-article__corps"><span class="carte-article__date">' + dateFr(a.date) + "</span>" +
      "<h3>" + esc(typo(a.titre)) + "</h3>" + fiche + "<p>" + esc(typo(a.resume)) + "</p>" +
      '<span class="lien-fleche">Lire l\'article ' + FLECHE + "</span></div></a>";
  }
  var locaux = lireArticles().slice().sort(function (x, y) { return x.cree - y.cree; });
  toutes("[data-blog]").forEach(function (grille) {
    var b = grille.getAttribute("data-blog");
    locaux.filter(function (a) { return b === "tous" || a.blog === b; }).forEach(function (a) {
      grille.insertAdjacentHTML("afterbegin", carteLocale(a));
    });
  });
  var derniers = doc.querySelector("[data-derniers]");
  if (derniers && locaux.length) {
    var dernier = locaux[locaux.length - 1];
    derniers.insertAdjacentHTML("afterbegin", carteLocale(dernier));
    var cartes = toutes(".carte-article", derniers);
    if (cartes.length > 3) cartes[cartes.length - 1].remove();
  }

  /* ------------------------------------------------ filtres du blog (par rubrique) et des topos (par massif) */
  // sur trois colonnes, des cartes « à la une » sur deux colonnes complètent les rangées (même règle que construire.py)
  function alaUne(grille) {
    var vues = toutes(".carte-article", grille).filter(function (c) { return !c.hidden; });
    var n = vues.length, reste = n % 3;
    toutes(".carte-article", grille).forEach(function (c) { c.classList.remove("carte-article--une"); });
    if (reste === 2 && n) vues[0].classList.add("carte-article--une");
    if (reste === 1 && n > 3) { vues[0].classList.add("carte-article--une"); vues[n - 1].classList.add("carte-article--une"); }
  }
  toutes(".filtres").forEach(function (barreFiltres) {
    var section = barreFiltres.parentElement;
    var cle = "data-" + (barreFiltres.getAttribute("data-filtre-sur") || "massif");
    var grille = section.querySelector(".grille-articles");
    var appliquer = function (b) {
      var m = b.getAttribute("data-filtre");
      toutes("[data-filtre]", barreFiltres).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      toutes(".carte-article", section).forEach(function (c) {
        c.hidden = !!m && c.getAttribute(cle) !== m;
      });
      // les articles ajoutés dans ce navigateur comptent aussi
      toutes("[data-filtre]", barreFiltres).forEach(function (x) {
        var v = x.getAttribute("data-filtre"), nb = x.querySelector(".filtre__nombre");
        if (nb) nb.textContent = toutes(".carte-article", section).filter(function (c) { return !v || c.getAttribute(cle) === v; }).length;
      });
      if (grille) alaUne(grille);
    };
    toutes("[data-filtre]", barreFiltres).forEach(function (b) {
      b.addEventListener("click", function () {
        appliquer(b);
        if (cle === "data-rubrique" && window.history && history.replaceState) {
          var v = b.getAttribute("data-filtre");
          history.replaceState(null, "", location.pathname + (v ? "?rubrique=" + v : "") + location.hash);
        }
      });
    });
    // blog.html?rubrique=guide ouvre le blog sur une rubrique (lien des fils d'Ariane)
    var voulu = new URLSearchParams(location.search).get("rubrique");
    var depart = toutes("[data-filtre]", barreFiltres).filter(function (x) { return cle === "data-rubrique" && voulu && x.getAttribute("data-filtre") === voulu; })[0];
    appliquer(depart || barreFiltres.querySelector('[data-filtre=""]'));
  });

  /* ------------------------------------------------ page d'un article du navigateur */
  var pageLocale = doc.querySelector("[data-article-local]");
  if (pageLocale) {
    var id = new URLSearchParams(location.search).get("id");
    var a = lireArticles().filter(function (x) { return x.id === id; })[0];
    if (a) {
      var blog = BLOGS[a.blog];
      var q = function (s) { return pageLocale.querySelector(s); };
      doc.title = a.titre + " · " + blog.nom + " · Tupilak";
      q("[data-local-titre]").textContent = typo(a.titre);
      q("[data-local-ariane]").textContent = a.titre;
      q("[data-local-rubrique]").textContent = blog.nom;
      q("[data-local-rubrique]").setAttribute("href", racine + "blog.html?rubrique=" + a.blog);
      q("[data-local-blog]").textContent = a.massif || blog.nom;
      q("[data-local-date]").textContent = "Publié le " + dateFr(a.date);
      q("[data-local-resume]").textContent = typo(a.resume);
      var bloc = q("[data-local-image]");
      bloc.hidden = false;
      bloc.querySelector("img").src = srcImage(a);
      bloc.querySelector("img").alt = a.titre;
      q("[data-local-texte]").innerHTML = a.texte.split(/\n\s*\n/).map(function (p) {
        return "<p>" + esc(typo(p.trim())).replace(/\n/g, "<br>") + "</p>";
      }).join("");
      var fiche = q("[data-local-fiche]");
      fiche.hidden = false;
      fiche.querySelector("h2").textContent = a.blog === "escalade" ? "Fiche technique" : "En bref";
      fiche.querySelector("dl").innerHTML = (a.fiche || []).map(function (f) {
        return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(typo(f[1])) + "</dd></div>";
      }).join("");
      fiche.querySelector(".bouton").setAttribute("href", racine + "contact.html?sujet=" + blog.contact + "&precision=" + encodeURIComponent(a.titre));
      var retour = q("[data-local-retour]");
      retour.setAttribute("href", racine + "blog.html?rubrique=" + a.blog);
      retour.querySelector("strong").textContent = "Le blog : " + blog.nom;
    }
  }

  /* ------------------------------------------------ formulaire de contact */
  var form = doc.querySelector("[data-formulaire] form");
  if (form) {
    var params = new URLSearchParams(location.search);
    var sujet = form.querySelector("#sujet"), precision = form.querySelector("#precision");
    var EXEMPLES = {
      guide: "Par exemple : Dent Blanche, arête sud, en juillet",
      edition: "Par exemple : Le Mont-Artamare, 2 exemplaires",
      escalade: "Par exemple : Cosa Nostra, ou un stage de grandes voies",
      autre: "Votre sujet en quelques mots"
    };
    var majExemple = function () { if (EXEMPLES[sujet.value]) precision.placeholder = EXEMPLES[sujet.value]; };
    if (params.get("sujet") && sujet.querySelector('option[value="' + params.get("sujet") + '"]')) sujet.value = params.get("sujet");
    if (params.get("precision")) precision.value = params.get("precision");
    majExemple();
    sujet.addEventListener("change", majExemple);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var premier = null;
      toutes("[required]", form).forEach(function (c) {
        var ok = c.type === "checkbox" ? c.checked : c.value.trim() !== "" && (c.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim()));
        c.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !premier) premier = c;
      });
      if (premier) { premier.focus(); return; }
      var bloc = form.parentElement;
      bloc.classList.add("est-envoye");
      bloc.querySelector(".message-envoye").focus();
    });
  }

  /* ------------------------------------------------ espace auteur (démonstration) */
  var auteur = doc.querySelector("[data-auteur]");
  if (auteur) {
    var fa = auteur.querySelector("form");
    var choixBlog = fa.querySelector("#blog"), ficheTopo = fa.querySelector("[data-fiche-topo]");
    var champPhoto = fa.querySelector("#photo"), photoPerso = null;
    var majFiche = function () { ficheTopo.classList.toggle("est-visible", choixBlog.value === "escalade"); };
    choixBlog.addEventListener("change", majFiche);
    majFiche();
    champPhoto.addEventListener("change", function () {
      var f = champPhoto.files && champPhoto.files[0];
      photoPerso = null;
      if (!f) return;
      var lecteur = new FileReader();
      lecteur.onload = function () {
        var image = new Image();
        image.onload = function () {
          var l = Math.min(1400, image.naturalWidth), h = Math.round(image.naturalHeight * l / image.naturalWidth);
          var c = doc.createElement("canvas");
          c.width = l; c.height = h;
          c.getContext("2d").drawImage(image, 0, 0, l, h);
          photoPerso = c.toDataURL("image/jpeg", 0.8);
        };
        image.src = lecteur.result;
      };
      lecteur.readAsDataURL(f);
    });

    var majListe = function () {
      var ul = doc.querySelector("[data-mes-articles]");
      var l = lireArticles().slice().sort(function (x, y) { return y.cree - x.cree; });
      if (!l.length) { ul.innerHTML = "<li><small>Aucun article pour l'instant.</small></li>"; return; }
      ul.innerHTML = l.map(function (a) {
        return '<li><a href="blog/article.html?id=' + encodeURIComponent(a.id) + '">' + esc(typo(a.titre)) + "</a>" +
          "<small>" + esc(BLOGS[a.blog].nom) + " · " + dateFr(a.date) + "</small>" +
          '<button type="button" data-retirer="' + esc(a.id) + '">Retirer</button></li>';
      }).join("");
      toutes("[data-retirer]", ul).forEach(function (b) {
        b.addEventListener("click", function () {
          ecrireArticles(lireArticles().filter(function (a) { return a.id !== b.getAttribute("data-retirer"); }));
          majListe();
        });
      });
    };
    majListe();

    fa.addEventListener("submit", function (e) {
      e.preventDefault();
      var premier = null;
      toutes("[required]", fa).forEach(function (c) {
        var ok = c.value.trim() !== "";
        c.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !premier) premier = c;
      });
      if (premier) { premier.focus(); return; }
      var v = function (n) { var c = fa.querySelector("#" + n); return c ? c.value.trim() : ""; };
      var maintenant = new Date();
      var iso = maintenant.getFullYear() + "-" + String(maintenant.getMonth() + 1).padStart(2, "0") + "-" + String(maintenant.getDate()).padStart(2, "0");
      var choisie = fa.querySelector('input[name="image"]:checked');
      var art = {
        id: "a" + maintenant.getTime().toString(36),
        cree: maintenant.getTime(),
        blog: choixBlog.value,
        titre: v("titre"),
        resume: v("resume"),
        texte: v("texte"),
        date: iso,
        image: photoPerso || (choisie ? choisie.value : "hero-shivling.jpg"),
        massif: choixBlog.value === "escalade" ? v("massif") : "",
        fiche: []
      };
      if (art.blog === "escalade") {
        [["Lieu", "lieu"], ["Hauteur", "hauteur"], ["Difficulté max", "max"], ["Obligatoire", "oblig"], ["Ouverture", "avec"]].forEach(function (p) {
          if (v(p[1])) art.fiche.push([p[0], v(p[1])]);
        });
      }
      var liste = lireArticles();
      liste.push(art);
      try { ecrireArticles(liste); } catch (err) {
        /* photo trop lourde pour la mémoire du navigateur : on garde la photo choisie dans la liste */
        art.image = choisie ? choisie.value : "hero-shivling.jpg";
        liste[liste.length - 1] = art;
        ecrireArticles(liste);
      }
      auteur.querySelector("[data-voir-article]").setAttribute("href", "blog/article.html?id=" + encodeURIComponent(art.id));
      auteur.querySelector("[data-voir-blog]").setAttribute("href", "blog.html?rubrique=" + art.blog);
      auteur.classList.add("est-envoye");
      auteur.querySelector(".message-envoye").focus();
      majListe();
    });
    auteur.querySelector("[data-encore]").addEventListener("click", function () {
      fa.reset();
      photoPerso = null;
      majFiche();
      auteur.classList.remove("est-envoye");
      fa.querySelector("#titre").focus();
    });
  }

  /* ------------------------------------------------ apparition au défilement */
  var aMontrer = toutes(".apparait");
  if ("IntersectionObserver" in window && !reduit) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("est-vu"); obs.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    aMontrer.forEach(function (el) { obs.observe(el); });
  } else {
    aMontrer.forEach(function (el) { el.classList.add("est-vu"); });
  }
})();
