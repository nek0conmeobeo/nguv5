document.addEventListener("DOMContentLoaded", function () {
  const overlay = document.getElementById("click-overlay");
  
  if (overlay) {
    overlay.addEventListener("click", function () {
      overlay.style.opacity = "0";
      setTimeout(() => {
        overlay.style.visibility = "hidden";
      }, 500);
      const playBtn = document.getElementById("btn-play");
      if (playBtn) {
        playBtn.click();
      }
    });
  }
});
