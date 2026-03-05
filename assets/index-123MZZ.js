async function loadMoeCounter() {
  const img = document.getElementById("moe-img");
  if (!img) return;
  const counterUrl =
    "https://count.getloli.com/get/@lastlife-profile-new-id?theme=rule34&padding=0&offset=0&darkmode=0";
  try {
    img.src = counterUrl;
  } catch {}
}
loadMoeCounter();
