setInterval(() => {
  const n = new Date();
  const c = document.getElementById("clock");
  const d = document.getElementById("date");

  if (c)
    c.innerHTML = `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}<span>${String(n.getSeconds()).padStart(2, "0")}</span>`;

  if (d)
    d.innerText = n.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
}, 1000);
