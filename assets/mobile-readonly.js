(function () {
  document.body.classList.add("mobile-readonly");
  window.ATLAS_READ_ONLY = true;

  const blockedActions = new Set([
    "add-image", "add-occ-country", "add-occ-river", "add-occ-species",
    "delete-custom-river", "delete-occ", "delete-port", "delete-species",
    "edit-custom-river", "edit-occ", "edit-port", "edit-species",
    "manage-images", "merge-species", "reset", "tomc-add", "tomc-add-occ"
  ]);
  const blockedTargets = [
    "#btn-edit", "#btn-save", "#btn-data", "#btn-pick", "#btn-add-species-top",
    ".species-eye", ".tomc-act", ".gallery-add", ".gallery-manage",
    "#image-crop-open", ".edit-dock", "[data-tomc-row-add]", "[data-tomc-row-occ]"
  ].join(",");

  document.addEventListener("click", event => {
    const actionEl = event.target.closest?.("[data-action]");
    if (actionEl && blockedActions.has(actionEl.dataset.action)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const blocked = event.target.closest?.(blockedTargets);
    if (blocked) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener("keydown", event => {
    const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (!typing && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "e") {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

})();
