(function () {
  const inspector = document.querySelector('.product-inspector');
  const caption = inspector.querySelector('figcaption');
  const buttons = Array.from(inspector.querySelectorAll('[data-specification]'));

  buttons.forEach(function (button) {
    const specification = document.getElementById(button.dataset.specification);
    button.hidden = false;
    button.addEventListener('click', function () {
      buttons.forEach(function (other) {
        other.setAttribute('aria-pressed', String(other === button));
      });
      caption.textContent = button.textContent.trim() + ' · ' + specification.textContent.trim();
    });
  });
})();
