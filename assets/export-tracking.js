(function () {
  'use strict';
  // Catalogue IDs and language codes are fixed; no free-text form fields enter analytics.
  document.addEventListener('click', function (event) {
    var link = event.target.closest('a');
    if (!link) return;
    var catalogue = link.getAttribute('data-download');
    var language = document.documentElement.lang.toLowerCase();
    if (catalogue === 'safety-catalogue') {
      (window.dataLayer = window.dataLayer || []).push({event:'catalogue_download',catalogue_id:catalogue,page_language:language});
    } else if (link.getAttribute('href') === '#enquiry') {
      (window.dataLayer = window.dataLayer || []).push({event:'export_quote_click',page_language:language});
    }
  });
})();
