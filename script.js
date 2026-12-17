const form = document.getElementById("contact-form");
const confirmation = document.getElementById("confirmation");
const captchaCanvas = document.getElementById("captcha-canvas");
const captchaRefreshBtn = document.getElementById("captcha-refresh");
const captchaInput = document.getElementById("captcha-input");
const submitBtn = form ? form.querySelector('button[type="submit"]') : null;

const successModal = document.getElementById("success-modal");
const modalMessage = document.getElementById("modal-message");
const modalCloseBtn = document.getElementById("modal-close");
const modalOkBtn = document.getElementById("modal-ok");

const CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CAPTCHA_LENGTH = 6;
const MAX_ATTEMPTS = 4;
const COOLDOWN_SECONDS = 15;

const DARK_INK_COLORS = ["#1e3a16", "#1f1a14", "#172554", "#3b1d5e", "#4c1d24", "#0f172a"];
const PASTEL_DOTS = [
  "rgba(244, 114, 182, 0.55)",
  "rgba(167, 139, 250, 0.55)",
  "rgba(52, 211, 153, 0.55)",
  "rgba(251, 191, 36, 0.6)",
  "rgba(96, 165, 250, 0.55)",
];
const FINE_LINES = [
  "rgba(134, 197, 158, 0.55)",
  "rgba(147, 197, 253, 0.55)",
  "rgba(249, 168, 212, 0.5)",
  "rgba(253, 224, 71, 0.55)",
];

let expectedCode = "";
let failedAttempts = 0;
let cooldownTimer = null;

function openModal(customText) {
  if (!successModal) return;
  if (modalMessage && customText) {
    modalMessage.textContent = customText;
  }
  successModal.hidden = false;
  if (modalOkBtn) {
    modalOkBtn.focus();
  }
}

function closeModal() {
  if (!successModal) return;
  successModal.hidden = true;
}

if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
if (modalOkBtn) modalOkBtn.addEventListener("click", closeModal);

if (successModal) {
  successModal.addEventListener("click", (event) => {
    if (event.target === successModal) {
      closeModal();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && successModal && !successModal.hidden) {
    closeModal();
  }
});

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function generateCodeString() {
  let code = "";
  for (let i = 0; i < CAPTCHA_LENGTH; i++) {
    code += pickRandom(CHARS);
  }
  return code;
}

function drawCaptchaCanvas(code) {
  if (!captchaCanvas) return;
  const ctx = captchaCanvas.getContext("2d");
  if (!ctx) return;

  const width = 220;
  const height = 54;
  captchaCanvas.width = width;
  captchaCanvas.height = height;

  ctx.clearRect(0, 0, width, height);

  // Fond clair
  ctx.fillStyle = "#f4f6f9";
  ctx.fillRect(0, 0, width, height);

  // Petits points pastel
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = pickRandom(PASTEL_DOTS);
    ctx.beginPath();
    ctx.arc(randomBetween(4, width - 4), randomBetween(4, height - 4), randomBetween(1.4, 2.6), 0, Math.PI * 2);
    ctx.fill();
  }

  // Lignes fines croisées
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = pickRandom(FINE_LINES);
    ctx.lineWidth = randomBetween(1, 1.5);
    ctx.beginPath();
    ctx.moveTo(randomBetween(0, width * 0.4), randomBetween(0, height));
    ctx.lineTo(randomBetween(width * 0.6, width), randomBetween(0, height));
    ctx.stroke();
  }

  // Caractères bien visibles et espacés
  const paddingX = 14;
  const step = (width - paddingX * 2) / code.length;

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const fontSize = Math.floor(randomBetween(22, 27));
    const angle = randomBetween(-0.2, 0.2);
    const x = paddingX + step * i + step / 2;
    const y = height / 2 + randomBetween(-2, 3);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.font = `bold ${fontSize}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = pickRandom(DARK_INK_COLORS);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }
}

function generateCaptcha() {
  expectedCode = generateCodeString();
  drawCaptchaCanvas(expectedCode);
  if (captchaInput) {
    captchaInput.value = "";
  }
}

function startCooldown() {
  if (!submitBtn || !captchaInput) return;
  let remaining = COOLDOWN_SECONDS;
  submitBtn.disabled = true;
  captchaInput.disabled = true;

  confirmation.hidden = false;
  confirmation.style.color = "#f87171";
  confirmation.textContent = `Trop d'essais incorrects. Patiente ${remaining}s avant de réessayer.`;

  clearInterval(cooldownTimer);
  cooldownTimer = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      confirmation.textContent = `Trop d'essais incorrects. Patiente ${remaining}s avant de réessayer.`;
    } else {
      clearInterval(cooldownTimer);
      failedAttempts = 0;
      submitBtn.disabled = false;
      captchaInput.disabled = false;
      generateCaptcha();
      confirmation.textContent = "Tu peux réessayer avec un nouveau code.";
    }
  }, 1000);
}

window.addEventListener("DOMContentLoaded", generateCaptcha);
generateCaptcha();

if (captchaRefreshBtn) {
  captchaRefreshBtn.addEventListener("click", () => {
    if (!captchaInput || !captchaInput.disabled) {
      generateCaptcha();
    }
  });
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitBtn && submitBtn.disabled) return;

    const prenom = document.getElementById("prenom").value.trim();
    const nom = document.getElementById("nom").value.trim();
    const identite = [prenom, nom].filter(Boolean).join(" ") || "à toi";
    const formule = document.getElementById("formule").value;
    const userCode = captchaInput.value.trim();

    if (userCode !== expectedCode) {
      failedAttempts += 1;
      generateCaptcha();

      if (failedAttempts >= MAX_ATTEMPTS) {
        startCooldown();
      } else {
        const restant = MAX_ATTEMPTS - failedAttempts;
        confirmation.hidden = false;
        confirmation.style.color = "#f87171";
        confirmation.textContent = `Code incorrect (${restant} essai${restant > 1 ? "s" : ""} avant pause). Un nouveau code a été généré.`;
      }
      return;
    }

    failedAttempts = 0;
    confirmation.hidden = false;
    confirmation.style.color = "#4ade80";

    if (form.action.includes("TON_ID")) {
      confirmation.textContent = `Merci ${identite} ! Ta demande pour « ${formule} » a bien été prise en compte (démo).`;
      openModal(
        `Merci ${identite} de votre confiance pour votre demande « ${formule} ». Je vous répondrai très rapidement !`
      );
      form.reset();
      generateCaptcha();
      return;
    }

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });

      if (response.ok) {
        confirmation.textContent = `Merci ${identite} ! Ta demande pour « ${formule} » a bien été envoyée.`;
        openModal(
          `Merci ${identite} de votre confiance pour votre demande « ${formule} ». Je vous répondrai très rapidement !`
        );
        form.reset();
        generateCaptcha();
      } else {
        confirmation.style.color = "#f87171";
        confirmation.textContent = "Un souci est survenu lors de l'envoi. Réessaie dans un instant.";
      }
    } catch {
      confirmation.style.color = "#f87171";
      confirmation.textContent = "Erreur réseau. Vérifie ta connexion et réessaie.";
    }
  });
}
