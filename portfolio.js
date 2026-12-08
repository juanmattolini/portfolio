// Interacciones completas de la portada, sin dependencias externas.
(function () {
  'use strict';

  var reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Carga breve: el contenido permanece visible y el estudio desaparece sin bloquear la navegación.
  var loader = document.querySelector('.page-loader');
  var hideLoader = function () { if (loader) loader.classList.add('is-done'); };
  if (reducedMotion) hideLoader();
  else addEventListener('load', function () { setTimeout(hideLoader, 180); });
  setTimeout(hideLoader, 2200);

  // Navegación móvil accesible.
  var menuButton = document.querySelector('.menu-btn');
  var menu = document.querySelector('#menu-principal');
  var cursor = document.querySelector('.cursor-dot');
  var modal = null;
  var syncOverlayCursor = function () {
    var open = Boolean(
      (menuButton && menuButton.getAttribute('aria-expanded') === 'true') ||
      (modal && modal.open)
    );
    document.body.classList.toggle('overlay-open', open);
    if (cursor) {
      cursor.classList.remove('is-active');
      cursor.classList.toggle('is-suppressed', open);
      cursor.style.opacity = '0';
    }
  };
  var closeMenu = function () {
    if (!menuButton || !menu) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menú');
    menu.classList.remove('is-open');
    syncOverlayCursor();
  };
  if (menuButton && menu) {
    menuButton.addEventListener('click', function () {
      var open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      menuButton.setAttribute('aria-label', open ? 'Abrir menú' : 'Cerrar menú');
      menu.classList.toggle('is-open', !open);
      syncOverlayCursor();
    });
    menu.addEventListener('click', function (ev) {
      if (ev.target.closest('a')) closeMenu();
    });
    addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeMenu(); });
  }

  // Filtros de proyectos con estado anunciable y sin cambiar el enlace original.
  var filterButtons = document.querySelectorAll('.filter-btn');
  var projects = document.querySelectorAll('.project');
  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var filter = button.dataset.filter;
      filterButtons.forEach(function (item) {
        var active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      projects.forEach(function (project) {
        var categories = project.dataset.category || '';
        var visible = filter === 'todos' || categories.split(' ').includes(filter);
        project.classList.toggle('is-hidden', !visible);
        project.setAttribute('aria-hidden', String(!visible));
      });
    });
  });

  // Modal con detalle de cada proyecto y copia de su maqueta real.
  modal = document.querySelector('#project-modal');
  var modalClose = modal ? modal.querySelector('.modal-close') : null;
  var modalMedia = modal ? modal.querySelector('.modal-media') : null;
  var modalTitle = modal ? modal.querySelector('#modal-title') : null;
  var modalKind = modal ? modal.querySelector('#modal-kind') : null;
  var modalDescription = modal ? modal.querySelector('#modal-description') : null;
  var modalLink = modal ? modal.querySelector('#modal-link') : null;
  var openProject = function (card) {
    if (!modal) return;
    var kind = card.querySelector('.project-kind');
    var title = card.querySelector('h3');
    var description = card.querySelector('.project-body > p:not(.project-kind)');
    var media = card.querySelector('.project-media');
    if (modalMedia) {
      modalMedia.replaceChildren();
      if (media) modalMedia.appendChild(media.cloneNode(true));
    }
    if (modalKind) modalKind.textContent = kind ? kind.textContent : '';
    if (modalTitle) modalTitle.textContent = title ? title.textContent : '';
    if (modalDescription) modalDescription.textContent = description ? description.textContent : '';
    if (modalLink) modalLink.href = card.href;
    if (typeof modal.showModal === 'function') {
      modal.showModal();
      syncOverlayCursor();
    }
  };
  projects.forEach(function (card) {
    card.addEventListener('click', function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      openProject(card);
    });
  });
  if (modalClose) modalClose.addEventListener('click', function () { modal.close(); });
  if (modal) modal.addEventListener('click', function (ev) {
    if (ev.target === modal) modal.close();
  });
  if (modal) {
    modal.addEventListener('close', syncOverlayCursor);
    modal.addEventListener('cancel', syncOverlayCursor);
  }

  // Barras y línea de proceso entran al visible; sin animaciones si se pidió menos movimiento.
  var revealTargets = document.querySelectorAll('.skills, .about');
  if ('IntersectionObserver' in window && !reducedMotion) {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: .18 });
    revealTargets.forEach(function (target) { revealObserver.observe(target); });
  } else {
    revealTargets.forEach(function (target) { target.classList.add('is-visible'); });
  }

  // Formulario estático: valida y abre el cliente de correo, sin afirmar que un envío llegó.
  var form = document.querySelector('#contact-form');
  if (form) {
    var fields = {
      nombre: { el: form.elements.nombre, error: document.querySelector('#nombre-error'), empty: 'Contame cómo te llamás.' },
      email: { el: form.elements.email, error: document.querySelector('#email-error'), empty: 'Indicá un email de respuesta.' },
      mensaje: { el: form.elements.mensaje, error: document.querySelector('#mensaje-error'), empty: 'Describí brevemente qué necesitás.' }
    };
    var validateField = function (field) {
      var el = field.el;
      var message = '';
      if (!el.value.trim()) message = field.empty;
      else if (el.validity.typeMismatch) message = 'Ingresá un email válido.';
      else if (el.validity.tooShort) message = el === fields.nombre.el ? 'Usá al menos 2 caracteres.' : 'Usá al menos 20 caracteres.';
      el.setAttribute('aria-invalid', String(Boolean(message)));
      field.error.textContent = message;
      return !message;
    };
    Object.keys(fields).forEach(function (name) {
      fields[name].el.addEventListener('blur', function () { validateField(fields[name]); });
      fields[name].el.addEventListener('input', function () {
        if (fields[name].el.getAttribute('aria-invalid') === 'true') validateField(fields[name]);
      });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var valid = Object.keys(fields).every(function (name) { return validateField(fields[name]); });
      var status = form.querySelector('.form-status');
      if (!valid) {
        if (status) status.textContent = 'Revisá los campos marcados antes de continuar.';
        var firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      var nombre = fields.nombre.el.value.trim();
      var email = fields.email.el.value.trim();
      var mensaje = fields.mensaje.el.value.trim();
      var subject = encodeURIComponent('Consulta desde el portafolio - ' + nombre);
      var body = encodeURIComponent('Nombre: ' + nombre + '\nEmail: ' + email + '\n\nNecesidad:\n' + mensaje);
      if (status) status.textContent = 'Se abrirá tu cliente de correo para revisar y enviar el mensaje.';
      window.location.href = 'mailto:mattolinijuansebastian@gmail.com?subject=' + subject + '&body=' + body;
    });
  }

  // Cursor puntual y reversible: solo aparece con puntero fino.
  if (cursor && finePointer && !reducedMotion) {
    document.body.classList.add('has-custom-cursor');
    addEventListener('pointermove', function (ev) {
      if (document.body.classList.contains('overlay-open')) return;
      cursor.style.left = ev.clientX + 'px';
      cursor.style.top = ev.clientY + 'px';
      cursor.style.opacity = '1';
    });
    document.querySelectorAll('a, button, [tabindex]').forEach(function (interactive) {
      interactive.addEventListener('pointerenter', function () { cursor.classList.add('is-active'); });
      interactive.addEventListener('pointerleave', function () { cursor.classList.remove('is-active'); });
    });
  }

  // Partículas discretas dentro del hero, con límite de cuadro y fallback sin canvas.
  var canvas = document.querySelector('#hero-particles');
  if (canvas && finePointer && !reducedMotion) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (ctx) {
      var width = 0;
      var height = 0;
      var particles = [];
      var pointer = { x: 0, y: 0 };
      var resize = function () {
        var rect = canvas.getBoundingClientRect();
        var scale = Math.min(window.devicePixelRatio || 1, 1.5);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        particles = [];
        var count = Math.min(32, Math.max(16, Math.round(width / 38)));
        for (var i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - .5) * .18,
            vy: (Math.random() - .5) * .18,
            r: i % 5 === 0 ? 3 : 1.5
          });
        }
      };
      var draw = function () {
        ctx.clearRect(0, 0, width, height);
        var ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
        var mark = getComputedStyle(document.documentElement).getPropertyValue('--mark').trim();
        particles.forEach(function (particle) {
          var dx = particle.x - pointer.x;
          var dy = particle.y - pointer.y;
          var distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 100 && pointer.x && pointer.y) {
            particle.x += dx / distance * .12;
            particle.y += dy / distance * .12;
          }
          particle.x += particle.vx;
          particle.y += particle.vy;
          if (particle.x < 0 || particle.x > width) particle.vx *= -1;
          if (particle.y < 0 || particle.y > height) particle.vy *= -1;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
          ctx.fillStyle = particle.r > 2 ? mark : ink;
          ctx.globalAlpha = particle.r > 2 ? .75 : .38;
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
      };
      canvas.addEventListener('pointermove', function (ev) {
        var rect = canvas.getBoundingClientRect();
        pointer.x = ev.clientX - rect.left;
        pointer.y = ev.clientY - rect.top;
      });
      canvas.addEventListener('pointerleave', function () { pointer.x = 0; pointer.y = 0; });
      addEventListener('resize', resize, { passive: true });
      resize();
      requestAnimationFrame(draw);
    }
  }
})();
