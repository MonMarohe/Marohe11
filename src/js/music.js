'use strict';

(() => {
  const form = document.getElementById('song-form');
  if (!form) return;
  const share = document.getElementById('song-share');
  const feedback = document.getElementById('song-share-status');
  const musicUrl = 'https://latuks.vercel.app/musica';
  let clearFeedback;
  share.hidden = false;
  share.addEventListener('click', async () => {
    clearTimeout(clearFeedback);
    try {
      await navigator.clipboard.writeText(musicUrl);
      feedback.textContent = '¡Enlace copiado!';
      clearFeedback = setTimeout(() => { feedback.textContent = ''; }, 3000);
    } catch {
      feedback.textContent = musicUrl;
    }
  });

  const fields = form.elements;
  const preview = document.getElementById('song-preview');
  const status = document.getElementById('song-status');

  document.getElementById('song-start').addEventListener('click', () => {
    const brief = document.getElementById('song-brief');
    brief.focus({preventScroll: true});
    brief.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });

  function choice(field, custom, option) {
    const useCustom = fields[field].value === option;
    const input = fields[custom];
    input.closest('label').hidden = !useCustom;
    input.disabled = !useCustom;
    input.required = useCustom;
    return useCustom ? input.value.trim() : fields[field].value;
  }

  function update() {
    const details = fields.details.value.trim();
    fields.details.setCustomValidity(fields.details.value && !details ? 'Cuéntame algún detalle para la canción.' : '');
    const lines = [
      ['Para', fields.recipient.value.trim()],
      ['Ocasión', choice('occasion', 'customOccasion', 'Otra')],
      ['Género', choice('genre', 'customGenre', 'Otro')],
      ['Voz', fields.voice.value],
      ['Idioma', fields.language.value],
      ['Cualidades y detalles', details],
      ['Recuerdos favoritos', fields.memories.value.trim()],
      ['Mensaje desde el corazón', fields.heart.value.trim()]
    ];
    const body = lines.filter(([, value]) => value).map(([label, value]) => label + ': ' + value).join('\n');
    preview.value = '¡Hola, La Tuks! Me gustaría pedir una canción personalizada.' +
      (body ? '\n\n' + body : '') + '\n\n¿Me cuentas el precio y la fecha de entrega?';
    status.textContent = '';
  }

  // The brief stays on this page. Only an explicit copy puts it on the clipboard.
  form.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  document.getElementById('song-copy').disabled = false;
  update();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const message = preview.value;
    let copied = false;
    try {
      await navigator.clipboard.writeText(message);
      copied = true;
    } catch {
      if (preview.value !== message) return;
      preview.focus();
      preview.select();
      try { copied = document.execCommand('copy'); } catch { /* Keep text selected for manual copy. */ }
    }
    if (preview.value !== message) return;
    status.textContent = copied
      ? '¡Mensaje copiado! Ya puedes pegarlo en Instagram.'
      : 'Seleccioné tu mensaje. Usa la opción Copiar de tu dispositivo y pégalo en Instagram.';
  });
})();
