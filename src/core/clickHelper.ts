export const CLICK_HELPER_SCRIPT = `(function(){
  window.augmentrartPoint = function(event, area) {
    area = area || document.documentElement;
    var rect = area.getBoundingClientRect();
    var x = event.clientX - rect.left;
    var y = event.clientY - rect.top;
    var settings = document.getElementById('augmentrart-settings');
    var placement = settings && settings.getAttribute('data-click-placement');
    if (placement === 'top' || placement === 'middle' || placement === 'bottom') {
      var height = rect.height;
      var third = height / 3;
      var index = placement === 'top' ? 0 : placement === 'middle' ? 1 : 2;
      y = index * third + (y / height) * third;
    }
    return { x: x, y: y, xPercent: x / rect.width * 100, yPercent: y / rect.height * 100 };
  };
})();`;
