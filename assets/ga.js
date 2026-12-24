/* Google Analytics, plus call and form events. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag("js", new Date()); gtag("config", "G-R7RKPZ4Z0F");
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest('a[href^="tel:"]');
  if (a) { gtag("event", "phone_click", { phone_number: a.getAttribute("href").slice(4), link_text: (a.textContent || "").trim().slice(0, 60) }); }
}, true);
