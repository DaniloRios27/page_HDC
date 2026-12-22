(() => {
  const shareButton = document.querySelector("[data-share]");
  const status = document.querySelector("[data-share-status]");
  if (!shareButton) return;

  let statusTimer = 0;

  function showStatus(message) {
    if (!status) return;
    status.textContent = message;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      status.textContent = "";
    }, 4000);
  }

  function copyWithSelection(text) {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }

    field.remove();
    return copied;
  }

  async function copyLink() {
    const url = window.location.href;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(url);
        showStatus("Enlace de la tarjeta copiado al portapapeles.");
        return;
      } catch (error) {
        // Continúa con el método alternativo.
      }
    }

    if (copyWithSelection(url)) {
      showStatus("Enlace de la tarjeta copiado al portapapeles.");
    } else {
      showStatus("Copia este enlace: " + url);
    }
  }

  shareButton.addEventListener("click", async () => {
    const shareData = {
      title: "Dr. Jhon Jairo Mogollón | HDC Gestión Biomédica",
      text: "Tarjeta digital de contacto de HDC Gestión Biomédica.",
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }

    await copyLink();
  });
})();
