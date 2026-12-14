/* Web3Forms: public form access key is supplied on each form, never a mail password. */
(function () {
  'use strict';
  var endpoint = 'https://api.web3forms.com/submit';
  var params = new URLSearchParams(window.location.search);
  var campaign = {};
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (name) {
    var value = params.get(name);
    if (value) campaign[name] = value.slice(0, 120);
  });
  document.querySelectorAll('[data-carry-campaign]').forEach(function (link) {
    var url = new URL(link.href);
    Object.keys(campaign).forEach(function (name) {
      if (!url.searchParams.has(name)) url.searchParams.set(name, campaign[name]);
    });
    link.href = url.href;
  });
  var sourcePages = {
    'industrial-safety-shoes': '/industrial-safety-shoes/',
    'oem-footwear': '/oem-footwear/',
    'sj-2703': '/products/sj-2703/'
  };
  var sourceParam = params.get('source');
  var source = Object.prototype.hasOwnProperty.call(sourcePages, sourceParam) ? sourceParam : 'homepage';
  var quoteForm = document.getElementById('oemForm');
  if (quoteForm) {
    var purchaseType = quoteForm.elements.namedItem('purchase_type');
    if (params.get('intent') === 'private-label') purchaseType.value = 'private-label';

    var requestedProduct = params.get('product');
    var productCard = Array.from(document.querySelectorAll('.product-card')).find(function (card) {
      return card.dataset.product === requestedProduct;
    });
    if (productCard) {
      quoteForm.elements.namedItem('product_model').value = productCard.dataset.model || productCard.dataset.product;
      quoteForm.elements.namedItem('category').value = productCard.dataset.purpose === 'military' ? 'military-boots' : 'safety-footwear';
    }
  }
  var configs = [
    ['oemForm', 'oemStatus', 'SICURA — OEM enquiry'],
    ['overviewModalForm', 'overviewModalStatus', 'SICURA — Capability overview request'],
    ['sampleModalForm', 'sampleModalStatus', 'SICURA — Sample request']
  ];
  configs.forEach(function (config) {
    var form = document.getElementById(config[0]);
    var status = document.getElementById(config[1]);
    if (!form || !status) return;
    var pending = false;
    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (pending || !form.reportValidity()) return;
      var data = new FormData(form);
      // Ignore filled honeypots without reporting a successful delivery.
      if (data.get('bot-field') || data.get('botcheck')) return;
      var key = data.get('access_key');
      if (!key || key === 'WEB3FORMS_ACCESS_KEY_PENDING') {
        status.textContent = 'Please email sales@sicura.in or use WhatsApp to send your request.';
        status.classList.add('visible');
        return;
      }
      pending = true;
      var button = form.querySelector('[type="submit"]');
      var originalLabel = button ? button.textContent : '';
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 20000);
      status.textContent = 'Sending your request…';
      status.classList.add('visible', 'sending');
      if (button) { button.disabled = true; button.textContent = 'Sending…'; }
      try {
        var payload = {};
        data.forEach(function (value, name) {
          if (name !== 'bot-field' && name !== 'form-name') payload[name] = value;
        });
        payload.subject = config[2];
        payload.from_name = 'SICURA website';
        payload.enquiry_type = form.getAttribute('name');
        var isQuote = config[0] === 'oemForm';
        var isSample = config[0] === 'sampleModalForm';
        var submissionSource = isQuote || isSample ? source : 'homepage';
        payload.source_url = window.location.origin + (sourcePages[submissionSource] || window.location.pathname);
        Object.assign(payload, campaign);
        var response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        var result = await response.json();
        if (!response.ok || result.success !== true) throw new Error('Submission rejected');
        status.textContent = status.getAttribute('data-confirm');
        form.reset();
        if (isQuote) {
          (window.dataLayer = window.dataLayer || []).push({
            event: 'bulk_quote_submitted',
            quote_source: source
          });
        }
        if (isSample) {
          (window.dataLayer = window.dataLayer || []).push({
            event: 'sample_request_submitted',
            sample_source: source
          });
        }
      } catch (error) {
        status.textContent = error.name === 'AbortError'
          ? 'We could not confirm delivery. Please contact sales@sicura.in or use WhatsApp.'
          : 'Your request could not be sent. Please retry, email sales@sicura.in or use WhatsApp.';
      } finally {
        clearTimeout(timeout);
        pending = false;
        status.classList.remove('sending');
        if (button) { button.disabled = false; button.textContent = originalLabel; }
      }
    });
  });
})();
