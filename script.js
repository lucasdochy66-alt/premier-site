const form = document.getElementById("contact-form");
const confirmation = document.getElementById("confirmation");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const nom = document.getElementById("nom").value.trim();
  confirmation.hidden = false;
  confirmation.textContent = `Merci ${nom || "à toi"} ! Ton message a bien été pris en compte (démo).`;
  form.reset();
});