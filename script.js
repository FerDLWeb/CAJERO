// =========================
// Datos base de usuarios
// =========================
// Cada usuario tiene: contraseña, saldo y pregunta de seguridad.
const users = {
  KiraNebulon: {
    password: "A7m!Q9pL",
    balance: 1320.5,
    securityQuestion: "¿Cuál es tu planeta favorito?",
    securityAnswer: "saturno",
    movements: ["Cuenta creada con saldo inicial de Q 1320.50"],
  },
  ZyxorPanda: {
    password: "R2#tV8xK",
    balance: 860.0,
    securityQuestion: "¿Nombre de tu primera mascota?",
    securityAnswer: "pixel",
    movements: ["Cuenta creada con saldo inicial de Q 860.00"],
  },
};

// =========================
// Estado de sesión
// =========================
let currentUserKey = null;

// =========================
// Selectores de elementos
// =========================
const loginView = document.getElementById("loginView");
const atmView = document.getElementById("atmView");
const loginForm = document.getElementById("loginForm");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const welcomeMessage = document.getElementById("welcomeMessage");
const balanceText = document.getElementById("balanceText");
const checkBalanceBtn = document.getElementById("checkBalanceBtn");
const logoutBtn = document.getElementById("logoutBtn");
const cashWithdrawalForm = document.getElementById("cashWithdrawalForm");
const cashAmountInput = document.getElementById("cashAmount");
const mobileWithdrawalForm = document.getElementById("mobileWithdrawalForm");
const mobilePhoneInput = document.getElementById("mobilePhone");
const mobileAmountInput = document.getElementById("mobileAmount");
const movementsList = document.getElementById("movementsList");
const themeToggle = document.getElementById("themeToggle");

// =========================
// Configuración Nyan Cat para SweetAlert2
// =========================
const NYAN_IMAGE = "https://media.giphy.com/media/sIIhZliB2McAo/giphy.gif";

// Creamos un mixin para reutilizar estilo y comportamiento de alertas.
const nyanSwal = Swal.mixin({
  customClass: {
    popup: "nyan-popup",
    confirmButton: "nyan-confirm",
    cancelButton: "nyan-cancel",
  },
  buttonsStyling: true,
  background: "transparent",
  color: "#f7fbff",
  backdrop:
    "rgba(4, 12, 24, 0.88) url('https://media.giphy.com/media/13CoXDiaCcCoyk/giphy.gif') left top / 180px no-repeat",
});

// Helper para disparar alertas con imagen Nyan Cat por defecto.
function showNyanAlert(options) {
  return nyanSwal.fire({
    imageUrl: NYAN_IMAGE,
    imageWidth: 120,
    imageAlt: "Nyan Cat",
    ...options,
  });
}

// =========================
// Utilidades de formato y validación
// =========================

// Convierte numeros en formato de moneda de Guatemala (quetzal).
function formatCurrency(value) {
  return new Intl.NumberFormat("es-GT", {
    style: "currency",
    currency: "GTQ",
  }).format(value);
}

// Devuelve fecha/hora corta para registrar movimientos.
function getTimestamp() {
  return new Date().toLocaleString("es-GT");
}

// Agrega un texto al historial del usuario logueado.
function addMovement(text) {
  if (!currentUserKey) return;
  users[currentUserKey].movements.unshift(`${getTimestamp()} - ${text}`);
}

// Genera un código simple para retiro móvil.
function createMobileCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// =========================
// Renderizado de interfaz
// =========================

// Actualiza saldo visible y lista de movimientos.
function updateDashboard() {
  const user = users[currentUserKey];
  if (!user) return;

  welcomeMessage.textContent = `Bienvenido, ${currentUserKey}`;
  balanceText.textContent = `Saldo actual: ${formatCurrency(user.balance)}`;

  movementsList.innerHTML = "";
  user.movements.slice(0, 8).forEach((movement) => {
    const item = document.createElement("li");
    item.textContent = movement;
    movementsList.appendChild(item);
  });
}

// Cambia de login a panel ATM.
function showAtmView() {
  loginView.classList.add("hidden");
  atmView.classList.remove("hidden");
  updateDashboard();
}

// Cierra sesión y vuelve al login.
function showLoginView() {
  currentUserKey = null;
  atmView.classList.add("hidden");
  loginView.classList.remove("hidden");
  loginForm.reset();
}

// =========================
// Tema claro / oscuro
// =========================

// Actualiza texto del botón según el tema activo.
function setThemeButtonText() {
  const isLight = document.body.classList.contains("light-mode");
  themeToggle.textContent = isLight
    ? "Cambiar a modo oscuro"
    : "Cambiar a modo claro";
}

// Carga tema guardado en localStorage.
function loadSavedTheme() {
  const savedTheme = localStorage.getItem("atm-theme");
  if (savedTheme === "light") {
    document.body.classList.add("light-mode");
  }
  setThemeButtonText();
}

// Alterna tema y persiste la preferencia.
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  localStorage.setItem("atm-theme", isLight ? "light" : "dark");
  setThemeButtonText();
});

// =========================
// Flujo de seguridad por contraseña incorrecta
// =========================

// Si fallan la contraseña, se pregunta seguridad y se permite cambiar clave.
async function runSecurityRecovery(username) {
  const user = users[username];

  const securityAttempt = await nyanSwal.fire({
    title: "Contraseña incorrecta",
    text: `Responde para verificar identidad: ${user.securityQuestion}`,
    input: "text",
    inputPlaceholder: "Tu respuesta...",
    showCancelButton: true,
    cancelButtonText: "Cancelar",
    confirmButtonText: "Validar",
    imageUrl: NYAN_IMAGE,
    imageWidth: 120,
    inputValidator: (value) => {
      if (!value) return "Debes escribir una respuesta.";
      return null;
    },
  });

  if (!securityAttempt.isConfirmed) {
    return;
  }

  const normalizedAnswer = securityAttempt.value.trim().toLowerCase();
  if (normalizedAnswer !== user.securityAnswer) {
    await showNyanAlert({
      icon: "error",
      title: "Respuesta incorrecta",
      text: "No se pudo validar tu identidad.",
    });
    return;
  }

  const newPassAttempt = await nyanSwal.fire({
    title: "Identidad validada",
    text: "Define una nueva contraseña (mínimo 6 caracteres).",
    input: "password",
    inputPlaceholder: "Nueva contraseña",
    showCancelButton: true,
    confirmButtonText: "Guardar",
    cancelButtonText: "Cancelar",
    imageUrl: NYAN_IMAGE,
    imageWidth: 120,
    inputValidator: (value) => {
      if (!value || value.length < 6) {
        return "La contraseña debe tener al menos 6 caracteres.";
      }
      return null;
    },
  });

  if (!newPassAttempt.isConfirmed) {
    return;
  }

  users[username].password = newPassAttempt.value;
  await showNyanAlert({
    icon: "success",
    title: "Contraseña actualizada",
    text: "Ahora puedes iniciar sesión con tu nueva clave.",
  });
}

// =========================
// Login y logout
// =========================

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!users[username]) {
    await showNyanAlert({
      icon: "warning",
      title: "Usuario no encontrado",
      text: "Revisa el nombre de usuario e inténtalo nuevamente.",
    });
    return;
  }

  if (users[username].password !== password) {
    await runSecurityRecovery(username);
    passwordInput.value = "";
    return;
  }

  currentUserKey = username;
  addMovement("Inicio de sesión correcto");
  showAtmView();

  await showNyanAlert({
    icon: "success",
    title: `Hola, ${username}`,
    text: "Acceso concedido al Cajero Galáctico.",
  });
});

logoutBtn.addEventListener("click", async () => {
  if (!currentUserKey) return;
  addMovement("Cierre de sesión");
  showLoginView();
  await showNyanAlert({
    icon: "info",
    title: "Sesión finalizada",
    text: "Vuelve pronto al Cajero Galáctico.",
  });
});

// =========================
// Consulta de saldo
// =========================
checkBalanceBtn.addEventListener("click", async () => {
  if (!currentUserKey) return;
  const balance = users[currentUserKey].balance;
  await showNyanAlert({
    icon: "info",
    title: "Saldo disponible",
    text: `${currentUserKey}, tu saldo es ${formatCurrency(balance)}.`,
  });
});

// =========================
// Retiro en efectivo
// =========================
cashWithdrawalForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUserKey) return;

  const amount = Number(cashAmountInput.value);
  const user = users[currentUserKey];

  if (!Number.isFinite(amount) || amount <= 0 || amount % 10 !== 0) {
    await showNyanAlert({
      icon: "warning",
      title: "Monto inválido",
      text: "El retiro en efectivo debe ser mayor a 0 y múltiplo de 10.",
    });
    return;
  }

  if (amount > user.balance) {
    await showNyanAlert({
      icon: "error",
      title: "Fondos insuficientes",
      text: "No tienes saldo suficiente para ese retiro.",
    });
    return;
  }

  user.balance -= amount;
  addMovement(`Retiro en efectivo por ${formatCurrency(amount)}`);
  updateDashboard();
  cashWithdrawalForm.reset();

  await showNyanAlert({
    icon: "success",
    title: "Retiro exitoso",
    text: `Retiraste ${formatCurrency(amount)}. Nuevo saldo: ${formatCurrency(
      user.balance
    )}.`,
  });
});

// =========================
// Retiro móvil
// =========================
mobileWithdrawalForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUserKey) return;

  const rawPhone = mobilePhoneInput.value.trim();
  const normalizedPhone = rawPhone.replace(/[\s-]/g, "");
  const amount = Number(mobileAmountInput.value);
  const user = users[currentUserKey];

  // Validacion para Guatemala: 8 digitos, con prefijo +502 opcional.
  const validPhone = /^(?:\+502)?\d{8}$/.test(normalizedPhone);
  if (!validPhone) {
    await showNyanAlert({
      icon: "warning",
      title: "Teléfono inválido",
      text: "Ingresa un número guatemalteco de 8 dígitos (+502 opcional).",
    });
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    await showNyanAlert({
      icon: "warning",
      title: "Monto inválido",
      text: "Ingresa un monto mayor a cero.",
    });
    return;
  }

  if (amount > user.balance) {
    await showNyanAlert({
      icon: "error",
      title: "Fondos insuficientes",
      text: "No tienes saldo suficiente para retiro móvil.",
    });
    return;
  }

  const phoneForOperation = normalizedPhone.startsWith("+502")
    ? normalizedPhone
    : `+502${normalizedPhone}`;

  user.balance -= amount;
  const operationCode = createMobileCode();
  addMovement(
    `Retiro móvil por ${formatCurrency(amount)} para ${phoneForOperation}. Código: ${operationCode}`
  );
  updateDashboard();
  mobileWithdrawalForm.reset();

  await showNyanAlert({
    icon: "success",
    title: "Retiro móvil generado",
    html: `
      Código de retiro: <strong>${operationCode}</strong><br>
      Teléfono: <strong>${phoneForOperation}</strong><br>
      Monto: <strong>${formatCurrency(amount)}</strong><br>
      Nuevo saldo: <strong>${formatCurrency(user.balance)}</strong>
    `,
  });
});

// =========================
// Inicialización
// =========================
loadSavedTheme();
