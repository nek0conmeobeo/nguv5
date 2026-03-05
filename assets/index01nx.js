const cards = document.querySelectorAll("._0x1f");
const MAX_ROTATION = 1.33;
// (function () {
//   const _0x4a2c = ["lastlife.site", "www.lastlife.site"];
//   if (!_0x4a2c.includes(window.location.hostname)) {
//     window.location.replace("https://lastlife.site");
//   }
// })();

cards.forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    if (e.target.closest("._0xbf") || e.target.closest("._0xcc")) {
      card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
      return;
    }
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const centerX = rect.width / 2,
      centerY = rect.height / 2;
    const percentX = (x - centerX) / centerX,
      percentY = (y - centerY) / centerY;
    const rotateX = percentY * MAX_ROTATION,
      rotateY = -percentX * MAX_ROTATION;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
  });
});
