document.getElementById("year").textContent = new Date().getFullYear();

(() => {
  const status = document.getElementById("status");
  status.textContent = "Server check: page loaded successfully";
})();
