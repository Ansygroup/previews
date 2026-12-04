// Stash Camp quote form -> own Cloudflare Worker endpoint (D1). No third-party service sees visitor data.
// If the endpoint is unreachable, it falls back to the existing mailto flow so no lead is lost.
(function () {
  var form = document.getElementById("sc-quote");
  if (!form) return;
  var hint = document.getElementById("sc-quote-hint");
  var btn = form.querySelector('button[type="submit"]');
  var started = Date.now();
  var MAIL = "stashcamp@gmail.com";
  var AR = (document.documentElement.lang || "").toLowerCase().indexOf("ar") === 0;
  var t = function (en, ar) { return AR ? ar : en; };

  function say(msg, bad) {
    if (!hint) return;
    hint.textContent = msg;
    hint.style.color = bad ? "#b00020" : "";
  }

  function mailtoFallback() {
    var v = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
    var body = "Name: " + v("name") + "\nBusiness / website: " + v("business") + "\nEmail: " + v("email") + "\nI need: " + v("need") + "\n\n" + v("message");
    location.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Stash Camp quote request: " + v("need")) + "&body=" + encodeURIComponent(body);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
    var payload = {
      name: v("name"), email: v("email"), business: v("business"), need: v("need"),
      message: v("message"), company_website: v("company_website"),
      page: location.pathname + location.search, referrer: document.referrer,
      elapsed_ms: Date.now() - started
    };
    if (payload.name.length < 2) return say(t("Add your name.", "اكتب اسمك."), true);
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(payload.email)) return say(t("That email does not look right.", "البريد شكله غلط."), true);
    if (payload.business.length < 2) return say(t("Add the business or site.", "اكتب النشاط أو الموقع."), true);

    var endpoint = form.getAttribute("data-endpoint") || "";
    if (!endpoint || endpoint.indexOf("YOUR-SUBDOMAIN") !== -1) return mailtoFallback();

    if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
    say(t("Sending...", "بيتبعت..."));
    var done = false;
    var timer = setTimeout(function () { if (!done) { done = true; if (btn) btn.disabled = false; mailtoFallback(); } }, 8000);

    fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); })
      .then(function (res) {
        if (done) return; done = true; clearTimeout(timer);
        if (btn) { btn.disabled = false; btn.removeAttribute("aria-busy"); }
        if (res.ok && res.body && res.body.ok) {
          form.reset();
          say(t("Got it. We reply within one working day.", "وصلنا. بنرد خلال يوم عمل."));
        } else {
          say((res.body && res.body.error) ? res.body.error : t("Could not send. Write to " + MAIL, "ما اتبعتش. راسلنا على " + MAIL), true);
        }
      })
      .catch(function () {
        if (done) return; done = true; clearTimeout(timer);
        if (btn) btn.disabled = false;
        mailtoFallback();
      });
  });
})();
