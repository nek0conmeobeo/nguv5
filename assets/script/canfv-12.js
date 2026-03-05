(function () {
  const WARNING_HTML = `<style>._0xec{background:#0a0a0a;color:#dbdee1;height:100vh;width:100vw;display:flex;align-items:center;justify-content:center;font-family:"Courier New",Courier,monospace;position:fixed;top:0;left:0;z-index:999999;padding:30px;box-sizing:border-box}._0xed{max-width:1100px;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:50px;text-align:left}._0xee p{margin-bottom:20px;line-height:1.6;font-size:15px;text-shadow:0 2px 4px rgba(0,0,0,0.5)}._0xef{color:#ff3333;font-size:24px;margin-bottom:25px;font-weight:bold;border-bottom:1px solid #ff333355;padding-bottom:10px}._0xfa{color:#00a8fc;font-size:24px;margin-bottom:25px;font-weight:bold;border-bottom:1px solid #00a8fc55;padding-bottom:10px}._0xfb{position:absolute;bottom:40px;color:#555;font-size:13px;width:100%;text-align:center}</style><div class="_0xec"><div class="_0xed"><div class="_0xee" style="border-right:1px solid #333;padding-right:50px"><div class="_0xef">[ EN ]</div><p>- Stop finding for src code.</p><p>- Do u understand what the word "personal" means and I believe you can make a better website than me ?</p><p>- If ur stealing, at least change ur words.</p></div><div class="_0xee"><div class="_0xfa">[ VN ]</div><p>- Dừng việc tìm kiếm mã nguồn đi.</p><p>- Bạn có thực sự hiểu rằng bạn có thể sáng tạo và làm ra một trang web cá nhân còn đẹp hơn tôi nữa không?</p><p>- Nếu bạn đang cố ăn cắp mã nguồn, thì hãy tự mà đổi các từ thành của bạn đi.</p></div></div><div class="_0xfb" id="redirect-msg">.</div></div>`;

  const punishIntruder = () => {
    document.body.innerHTML = WARNING_HTML;
    let secondsLeft = 10;
    const msgEl = document.getElementById("redirect-msg");
    const timer = setInterval(() => {
      secondsLeft--;
      if (msgEl) msgEl.innerText = `.`;
      if (secondsLeft <= 0) {
        clearInterval(timer);
        window.location.href = "https://lastlife.site";
      }
    }, 1000);
  };

  setInterval(() => {
    console.clear();
    console.log(
      "%cDỪNG LẠI ĐI",
      "color: red; font-size: 50px; font-weight: 900; text-shadow: 2px 2px 0px black;",
    );
  }, 500);

  setInterval(() => {
    const start = performance.now();
    (function () {
      return false;
    })["constructor"]("debugger")();
    if (performance.now() - start > 50) punishIntruder();
  }, 500);

  window.addEventListener("resize", () => {
    if (
      window.outerWidth - window.innerWidth > 160 ||
      window.outerHeight - window.innerHeight > 160
    )
      punishIntruder();
  });

  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "F12" ||
      (e.ctrlKey &&
        e.shiftKey &&
        ["I", "J", "C"].includes(e.key.toUpperCase())) ||
      (e.ctrlKey && ["U", "S"].includes(e.key.toUpperCase()))
    ) {
      e.preventDefault();
    }
  });
})();
