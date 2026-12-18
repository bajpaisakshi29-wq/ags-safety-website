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
  ['international', 'oem-footwear', 'private-label-safety-footwear', 'leather-shoe-uppers', 'military-tactical-boots'].forEach(function (page) {
    sourcePages[page] = '/' + page + '/';
  });
  var sourceParam = params.get('source');
  var source = Object.prototype.hasOwnProperty.call(sourcePages, sourceParam) ? sourceParam : 'homepage';
  var exportForm = document.getElementById('exportForm');
  var exportModels = {'sj-2703':'SJ 2703', 'se-2005':'SE 2005', 'se-3004':'SE 3004', 'sk-2517':'SK 2517'};
  if (exportForm && Object.prototype.hasOwnProperty.call(exportModels, params.get('product'))) {
    var messageField = exportForm.elements.namedItem('message');
    if (messageField && !messageField.value) messageField.value = exportModels[params.get('product')] + ' — ';
  }
  var quoteForm = document.getElementById('oemForm');
  if (quoteForm) {
    var purchaseType = quoteForm.elements.namedItem('purchase_type');
    if (purchaseType && params.get('intent') === 'private-label') purchaseType.value = 'private-label';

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
    ['sampleModalForm', 'sampleModalStatus', 'SICURA — Sample request'],
    ['exportForm', 'exportStatus', 'AGS Safety — International sourcing enquiry']
  ];
  // Only allow known categories into analytics. Never send contact details,
  // requirements, reference URLs, or arbitrary form text to the data layer.
  var locales = ['en', 'es', 'pt-pt', 'pt-br'];
  var services = ['international', 'oem-footwear', 'private-label-safety-footwear', 'leather-shoe-uppers', 'military-tactical-boots'];
  var countries = ['IN','PT','BR','MX','CO','PE','CL','EC','AR','UY','PY','PA','CR','GT','BO','HN','NI','SV','DO','VE','CA','US','GB','DE','FR','ES','IT','NO','SE','FI','DK','NL','BE','PL','CZ','ZA','ZM','TZ','KE','EG','JO','AE','SA','KW','QA','OM','BH','LK','AU','NZ','IL','AM'];
  function normalise(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
  function countryCode(value) {
    var input = normalise(value);
    if (!input) return 'unknown';
    var found = 'other';
    countries.some(function (code) {
      if (normalise(code) === input) { found = code; return true; }
      return locales.some(function (locale) {
        try {
          if (normalise(new Intl.DisplayNames([locale], {type:'region'}).of(code)) === input) { found = code; return true; }
        } catch (_) { /* Older browsers still accept ISO country codes. */ }
        return false;
      });
    });
    return found;
  }
  function leadMetadata(data, form) {
    var value = String(data.get('quantity') || '').trim();
    var quantity = /^\d+$/.test(value) ? Number(value) : 0;
    var purpose = data.get('purchase_type');
    var locale = form.getAttribute('data-locale') || 'en';
    var service = form.getAttribute('data-service');
    return {
      lead_country: countryCode(data.get('country')),
      lead_language: locales.indexOf(locale) >= 0 ? locale : 'en',
      lead_purpose: ['distribution','private-label','company-use','uppers','other'].indexOf(purpose) >= 0 ? purpose : 'unspecified',
      quantity_band: !quantity ? 'unspecified' : quantity < 500 ? 'under_500' : quantity < 2000 ? '500_1999' : quantity < 10000 ? '2000_9999' : '10000_plus',
      page_service: services.indexOf(service) >= 0 ? service : source
    };
  }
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
        status.textContent = status.getAttribute('data-error') || 'Please email sales@sicura.in or use WhatsApp to send your request.';
        status.classList.add('visible');
        return;
      }
      pending = true;
      var button = form.querySelector('[type="submit"]');
      var originalLabel = button ? button.textContent : '';
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 20000);
      status.textContent = status.getAttribute('data-sending') || 'Sending your request…';
      status.classList.add('visible', 'sending');
      if (button) { button.disabled = true; button.textContent = status.getAttribute('data-sending') || 'Sending…'; }
      try {
        var payload = {};
        data.forEach(function (value, name) {
          if (name !== 'bot-field' && name !== 'form-name') payload[name] = value;
        });
        payload.subject = config[2];
        payload.from_name = 'SICURA website';
        payload.enquiry_type = form.getAttribute('name');
        var isExport = config[0] === 'exportForm';
        var isQuote = config[0] === 'oemForm';
        var isSample = config[0] === 'sampleModalForm';
        var submissionSource = isQuote || isSample ? source : 'homepage';
        payload.source_url = window.location.origin + (sourcePages[submissionSource] || window.location.pathname);
        if (isExport) {
          payload.source_url = window.location.origin + window.location.pathname;
          payload.page_language = form.getAttribute('data-locale');
          payload.manufacturing_service = form.getAttribute('data-service');
        }
        var metadata = leadMetadata(data, form);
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
        if (isQuote || isSample || isExport) {
          (window.dataLayer = window.dataLayer || []).push(Object.assign({
            event: 'generate_lead',
            lead_form: form.getAttribute('name')
          }, metadata));
        }
      } catch (error) {
        status.textContent = status.getAttribute('data-error') || (error.name === 'AbortError'
          ? 'We could not confirm delivery. Please contact sales@sicura.in or use WhatsApp.'
          : 'Your request could not be sent. Please retry, email sales@sicura.in or use WhatsApp.');
      } finally {
        clearTimeout(timeout);
        pending = false;
        status.classList.remove('sending');
        if (button) { button.disabled = false; button.textContent = originalLabel; }
      }
    });
  });
})();
