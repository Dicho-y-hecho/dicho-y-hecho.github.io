/* Dicho y hecho — juego de refranes */
(function () {
  'use strict';

  var REFRANES_POR_PARTIDA = 5;
  var PARTIDAS_RECORDADAS = 3;
  var CLAVE_AJUSTES = 'dyh-ajustes';
  var CLAVE_HISTORIAL = 'dyh-historial';

  var AJUSTES_INICIALES = {
    opciones: 2,
    letra: 'normal',
    voz: false,
    significado: true,
    sonido: false
  };

  var reducirMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ms(n) { return reducirMovimiento ? 0 : n; }
  function esperar(n) { return new Promise(function (r) { setTimeout(r, ms(n)); }); }

  /* ---------- Almacenamiento ---------- */
  function leer(clave, porDefecto) {
    try {
      var v = localStorage.getItem(clave);
      return v ? JSON.parse(v) : porDefecto;
    } catch (e) { return porDefecto; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin almacenamiento */ }
  }

  var ajustes = Object.assign({}, AJUSTES_INICIALES, leer(CLAVE_AJUSTES, {}));

  /* ---------- Utilidades ---------- */
  var $ = function (id) { return document.getElementById(id); };

  function barajar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function textoCompleto(r) {
    return r.inicio + (r.coma ? ', ' : ' ') + r.final + '.';
  }

  /* ---------- Pantallas ---------- */
  var pantallaActual = $('pantalla-inicio');

  function mostrarPantalla(id, foco) {
    var siguiente = $(id);
    if (siguiente === pantallaActual) return Promise.resolve();
    var anterior = pantallaActual;
    pantallaActual = siguiente;
    anterior.classList.add('saliendo');
    return esperar(400).then(function () {
      anterior.hidden = true;
      anterior.classList.remove('saliendo');
      siguiente.classList.add('entrando');
      siguiente.hidden = false;
      window.scrollTo(0, 0);
      // forzar el reflujo para que la transición de entrada se aplique
      void siguiente.offsetWidth;
      siguiente.classList.remove('entrando');
      var f = foco ? $(foco) : siguiente.querySelector('[tabindex="-1"]');
      if (f) f.focus({ preventScroll: true });
    });
  }

  /* ---------- Voz ---------- */
  var voz = null;
  var hayVoz = 'speechSynthesis' in window;

  function elegirVoz() {
    if (!hayVoz) return;
    var voces = window.speechSynthesis.getVoices() || [];
    var es = voces.filter(function (v) { return /^es([-_]|$)/i.test(v.lang); });
    voz = es.find(function (v) { return /^es[-_]ES$/i.test(v.lang) && v.localService; }) ||
          es.find(function (v) { return /^es[-_]ES$/i.test(v.lang); }) ||
          es[0] || null;
    $('ajuste-voz').hidden = !voz;
  }
  if (hayVoz) {
    elegirVoz();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', elegirVoz);
    } else {
      window.speechSynthesis.onvoiceschanged = elegirVoz;
    }
  }

  function decir(texto) {
    if (!ajustes.voz || !voz) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(texto);
      u.voice = voz;
      u.lang = voz.lang;
      u.rate = 0.85;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { /* sin voz */ }
  }
  function callar() {
    if (hayVoz) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  }

  /* ---------- Sonido suave ---------- */
  var audioCtx = null;
  function sonar() {
    if (!ajustes.sonido) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var ahora = audioCtx.currentTime;
      [[523.25, 0], [783.99, 0.18]].forEach(function (nota) {
        var osc = audioCtx.createOscillator();
        var gan = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = nota[0];
        var t = ahora + nota[1];
        gan.gain.setValueAtTime(0.0001, t);
        gan.gain.exponentialRampToValueAtTime(0.07, t + 0.04);
        gan.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        osc.connect(gan).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 1.5);
      });
    } catch (e) { /* sin audio */ }
  }

  /* ---------- Datos ---------- */
  var refranes = [];

  function cargarRefranes() {
    return fetch('data/refranes.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (datos) {
        refranes = datos.filter(function (r) {
          return r && r.id && r.inicio && r.final && Array.isArray(r.distractores) && r.distractores.length >= 2;
        });
        if (refranes.length < REFRANES_POR_PARTIDA) throw new Error('pocos refranes');
      });
  }

  /* ---------- Partida ---------- */
  var partida = null;
  var bloqueado = false;
  var avanzando = false;

  function elegirRefranes() {
    var historial = leer(CLAVE_HISTORIAL, []);
    if (!Array.isArray(historial)) historial = [];
    var recientes = {};
    historial.forEach(function (p) { (p || []).forEach(function (id) { recientes[id] = true; }); });
    var disponibles = refranes.filter(function (r) { return !recientes[r.id]; });
    if (disponibles.length < REFRANES_POR_PARTIDA) disponibles = refranes;
    var elegidos = barajar(disponibles).slice(0, REFRANES_POR_PARTIDA);
    historial.push(elegidos.map(function (r) { return r.id; }));
    guardar(CLAVE_HISTORIAL, historial.slice(-PARTIDAS_RECORDADAS));
    return elegidos;
  }

  function nuevaPartida() {
    var lista = elegirRefranes();
    partida = {
      lista: lista,
      cola: lista.slice(),
      fallados: [],
      hechos: 0,
      repaso: false,
      actual: null
    };
    pintarPuntos();
    siguienteRefran(true);
  }

  function pintarPuntos(resuelto) {
    var ol = $('puntos');
    ol.innerHTML = '';
    for (var i = 0; i < REFRANES_POR_PARTIDA; i++) {
      var li = document.createElement('li');
      if (i < partida.hechos) li.className = 'hecho';
      else if (i === partida.hechos && !partida.repaso && !resuelto) li.className = 'actual';
      ol.appendChild(li);
    }
    var n = Math.min(partida.hechos + (partida.repaso ? 0 : 1), REFRANES_POR_PARTIDA);
    ol.setAttribute('aria-label', 'Refrán ' + n + ' de ' + REFRANES_POR_PARTIDA);
  }

  function siguienteRefran(primero) {
    if (!partida.cola.length && !partida.repaso && partida.fallados.length) {
      // Repaso suave: los que costaron vuelven una vez, sin avisar.
      partida.repaso = true;
      partida.cola = barajar(partida.fallados);
    }
    if (!partida.cola.length) { cerrarPartida(); return; }
    partida.actual = partida.cola.shift();

    if (primero) {
      prepararPregunta(partida.actual);
      mostrarPantalla('pantalla-juego', 'refran').then(function () { decir(partida.actual.inicio); });
      return;
    }

    // Transición suave dentro de la misma pantalla
    var refranEl = $('refran'), indic = $('indicacion'), sig = $('significado'), seguir = $('zona-seguir');
    refranEl.classList.add('cambiando');
    indic.classList.add('cambiando');
    seguir.classList.add('entrando');
    sig.classList.add('cambiando');
    esperar(350).then(function () {
      prepararPregunta(partida.actual);
      void refranEl.offsetWidth;
      refranEl.classList.remove('cambiando');
      indic.classList.remove('cambiando');
      sig.classList.remove('cambiando');
      refranEl.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      decir(partida.actual.inicio);
    });
  }

  function prepararPregunta(r) {
    bloqueado = false;
    avanzando = false;
    pintarPuntos();
    $('medallon-juego').classList.remove('unido');
    $('indicacion').textContent = 'Elija cómo termina el refrán.';
    $('refran').textContent = r.inicio + '…';
    $('significado').hidden = true;
    $('significado').textContent = '';
    $('zona-seguir').hidden = true;
    $('zona-seguir').classList.remove('entrando');
    $('anuncio').textContent = '';

    var cuantos = ajustes.opciones === 3 ? 2 : 1;
    var finales = [r.final].concat(barajar(r.distractores).slice(0, cuantos));
    var zona = $('zona-opciones');
    zona.innerHTML = '';
    zona.classList.remove('saliendo');
    zona.hidden = false;
    barajar(finales).forEach(function (texto) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opcion';
      b.textContent = texto;
      b.dataset.correcta = texto === r.final ? 'si' : 'no';
      b.addEventListener('click', function () { elegir(b); });
      zona.appendChild(b);
    });
  }

  function elegir(boton) {
    if (bloqueado) return;
    bloqueado = true;
    var r = partida.actual;
    var acierto = boton.dataset.correcta === 'si';
    var botones = Array.prototype.slice.call($('zona-opciones').querySelectorAll('.opcion'));

    botones.forEach(function (b) {
      b.setAttribute('aria-disabled', 'true');
      if (b.dataset.correcta === 'si') b.classList.add('correcta');
      else b.classList.add('apagada');
    });

    if (!acierto && !partida.repaso && partida.fallados.indexOf(r) === -1) {
      partida.fallados.push(r);
    }
    callar();

    // Un momento para ver qué opción se ilumina; después, el refrán completo.
    esperar(acierto ? 700 : 1300).then(function () { resolver(r, acierto); });
  }

  function resolver(r, acierto) {
    var refranEl = $('refran'), indic = $('indicacion'), zona = $('zona-opciones');

    if (!partida.repaso) partida.hechos = Math.min(partida.hechos + 1, REFRANES_POR_PARTIDA);

    refranEl.classList.add('cambiando');
    indic.classList.add('cambiando');
    zona.classList.add('saliendo');

    esperar(400).then(function () {
      zona.hidden = true;
      zona.innerHTML = '';

      indic.textContent = acierto ? 'Así es.' : 'El refrán dice así:';
      refranEl.textContent = '';
      refranEl.appendChild(document.createTextNode(r.inicio + (r.coma ? ', ' : ' ')));
      var fin = document.createElement('span');
      fin.className = 'final';
      fin.textContent = r.final;
      refranEl.appendChild(fin);
      refranEl.appendChild(document.createTextNode('.'));

      var sig = $('significado');
      if (ajustes.significado && r.significado) {
        sig.textContent = r.significado;
        sig.hidden = false;
      }

      var seguir = $('zona-seguir');
      seguir.classList.add('entrando');
      seguir.hidden = false;

      void refranEl.offsetWidth;
      refranEl.classList.remove('cambiando');
      indic.classList.remove('cambiando');
      seguir.classList.remove('entrando');

      $('medallon-juego').classList.add('unido');
      pintarPuntos(true);

      $('anuncio').textContent = (acierto ? 'Así es. ' : 'El refrán dice así: ') + textoCompleto(r) +
        (ajustes.significado && r.significado ? ' ' + r.significado : '');

      $('btn-seguir').focus({ preventScroll: true });
      sonar();
      decir(textoCompleto(r));
    });
  }

  function cerrarPartida() {
    callar();
    avanzando = false;
    var ol = $('lista-refranes');
    ol.innerHTML = '';
    partida.lista.forEach(function (r) {
      var li = document.createElement('li');
      li.textContent = textoCompleto(r);
      ol.appendChild(li);
    });
    mostrarPantalla('pantalla-cierre');
  }

  /* ---------- Ajustes ---------- */
  function aplicarAjustes() {
    document.documentElement.setAttribute('data-letra', ajustes.letra);
    var valores = {
      opciones: String(ajustes.opciones),
      letra: ajustes.letra,
      voz: ajustes.voz ? 'si' : 'no',
      significado: ajustes.significado ? 'si' : 'no',
      sonido: ajustes.sonido ? 'si' : 'no'
    };
    Array.prototype.forEach.call(document.querySelectorAll('.selector'), function (sel) {
      var clave = sel.dataset.ajuste;
      Array.prototype.forEach.call(sel.querySelectorAll('.opcion-ajuste'), function (b) {
        b.setAttribute('aria-pressed', b.dataset.valor === valores[clave] ? 'true' : 'false');
      });
    });
  }

  function cambiarAjuste(clave, valor) {
    if (clave === 'opciones') ajustes.opciones = valor === '3' ? 3 : 2;
    else if (clave === 'letra') ajustes.letra = valor;
    else ajustes[clave] = valor === 'si';
    guardar(CLAVE_AJUSTES, ajustes);
    aplicarAjustes();
    if (clave === 'sonido' && ajustes.sonido) sonar();
    if (clave === 'voz' && ajustes.voz) decir('Leeré los refranes en voz alta.');
    if (clave === 'voz' && !ajustes.voz) callar();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.selector'), function (sel) {
    sel.addEventListener('click', function (e) {
      var b = e.target.closest('.opcion-ajuste');
      if (b) cambiarAjuste(sel.dataset.ajuste, b.dataset.valor);
    });
  });

  /* ---------- Botones ---------- */
  $('btn-empezar').addEventListener('click', nuevaPartida);
  $('btn-otra').addEventListener('click', nuevaPartida);
  $('btn-volver').addEventListener('click', function () { mostrarPantalla('pantalla-inicio'); });
  $('btn-salir').addEventListener('click', function () { callar(); mostrarPantalla('pantalla-inicio'); });
  $('btn-seguir').addEventListener('click', function () {
    if (!bloqueado || avanzando) return; // evita dobles pulsaciones
    avanzando = true;
    callar();
    siguienteRefran(false);
  });
  $('btn-ajustes').addEventListener('click', function () { mostrarPantalla('pantalla-ajustes'); });
  $('btn-ajustes-volver').addEventListener('click', function () { callar(); mostrarPantalla('pantalla-inicio'); });

  /* ---------- Arranque ---------- */
  aplicarAjustes();
  cargarRefranes().then(function () {
    $('btn-empezar').disabled = false;
    $('aviso-carga').textContent = '';
  }).catch(function () {
    $('aviso-carga').textContent = 'No se han podido cargar los refranes. Vuelva a abrir la aplicación con conexión a internet.';
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
