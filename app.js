/* The whole behaviour of the page: the language memory and the trial request.
   No framework, nothing fetched at runtime, nothing tracked. Nothing here hides
   content, so a visitor whose browser skips the script still sees the page. */
(function () {
  'use strict';

  var cfg = window.MARKETING_CONFIG || {};
  var lang = document.body.getAttribute('data-lang') || 'ar';

  /* A visitor who switched to English once lands on English next time. Only the
     Arabic page redirects, so the two pages can never bounce a visitor between
     each other. */
  try {
    var remembered = localStorage.getItem('sros-lang');
    if (remembered === 'en' && lang === 'ar' && !location.search) {
      location.replace('/en/');
      return;
    }
  } catch (error) {
    /* private mode: the page works without memory */
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-lang-switch]'), function (link) {
    link.addEventListener('click', function () {
      try {
        localStorage.setItem('sros-lang', link.getAttribute('data-lang-switch'));
      } catch (error) {
        /* nothing to remember */
      }
    });
  });

  /* ── The trial request ─────────────────────────────────────────────── */

  var form = document.getElementById('request-form');
  var status = document.querySelector('.form-status');
  var composed = document.querySelector('.composed');
  var composedText = document.getElementById('composed-text');
  var copyButton = document.getElementById('copy-request');

  function field(name) {
    var input = form.querySelector('[name="' + name + '"]');
    return input ? String(input.value || '').trim() : '';
  }

  function labelFor(name) {
    var input = form.querySelector('[name="' + name + '"]');
    var label = input && input.id ? form.querySelector('label[for="' + input.id + '"]') : null;
    return label ? label.textContent.trim() : name;
  }

  function buildMessage() {
    var lines = [form.getAttribute('data-subject') || 'Trial account request'];
    ['name', 'shop', 'phone', 'city', 'trade', 'notes'].forEach(function (name) {
      var value = field(name);
      if (value) lines.push(labelFor(name) + ': ' + value);
    });
    return lines.join('\n');
  }

  function show(kind, message) {
    if (!status) return;
    status.hidden = false;
    status.setAttribute('data-kind', kind);
    status.textContent = message;
  }

  function revealComposed(text) {
    if (!composed || !composedText) return;
    composedText.textContent = text;
    composed.hidden = false;
  }

  function destination() {
    return {
      endpoint: String(cfg.formEndpoint || '').trim(),
      email: String(cfg.contactEmail || '').trim(),
      whatsapp: String(cfg.contactWhatsApp || '').replace(/[^0-9]/g, ''),
    };
  }

  function submit(event) {
    event.preventDefault();
    if (!form.reportValidity()) return;

    var text = buildMessage();
    var target = destination();
    var button = form.querySelector('button[type="submit"]');
    var idleLabel = button ? button.textContent : '';

    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.textContent = form.getAttribute('data-msg-sending') || idleLabel;
    }

    function done() {
      if (button) {
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.textContent = idleLabel;
      }
    }

    if (target.endpoint) {
      fetch(target.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: field('name'),
          shop: field('shop'),
          phone: field('phone'),
          city: field('city'),
          trade: field('trade'),
          notes: field('notes'),
          lang: lang,
          page: location.href,
          sentAt: new Date().toISOString(),
        }),
      })
        .then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          show('ok', form.getAttribute('data-msg-ok') || '');
          form.reset();
          done();
        })
        .catch(function () {
          show('error', form.getAttribute('data-msg-error') || '');
          revealComposed(text);
          done();
        });
      return;
    }

    /* No endpoint configured. The request is handed to a channel a person
       already owns, and the composed text stays on screen so it can be copied
       into any of them. */
    if (target.whatsapp) {
      window.open('https://wa.me/' + target.whatsapp + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      show('ok', form.getAttribute('data-msg-ok') || '');
      revealComposed(text);
      done();
      return;
    }

    var subject = form.getAttribute('data-subject') || 'Trial account request';

    /* An address to write to: hand it to the mail app. With nothing configured
       at all there is no address, and opening a mail window with an empty To:
       is a control that does nothing. The request is composed and shown with
       the copy button beside it instead. */
    if (target.email) {
      window.location.href =
        'mailto:' + target.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
      show('ok', form.getAttribute('data-msg-ok') || '');
    } else {
      show('ok', form.getAttribute('data-msg-ready') || '');
    }
    revealComposed(text);
    done();
  }

  if (form) form.addEventListener('submit', submit);

  if (copyButton && composedText) {
    copyButton.addEventListener('click', function () {
      var text = composedText.textContent || '';
      var done = function () {
        copyButton.textContent = copyButton.getAttribute('data-copied') || copyButton.textContent;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
        return;
      }
      var range = document.createRange();
      range.selectNodeContents(composedText);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      done();
    });
  }

})();
