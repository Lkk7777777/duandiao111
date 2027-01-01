(function () {
  "use strict";

  const legal = document.getElementById("ios-legal");
  const accept = document.getElementById("ios-legal-accept");
  if (legal && accept) {
    accept.addEventListener("click", () => {
      legal.hidden = true;
    });
    requestAnimationFrame(() => accept.focus({ preventScroll: true }));
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js", { scope: "./" })
        .catch(error => console.warn("离线缓存注册失败", error));
    });
  }
})();
