// ============================================
// CONFIGURACIÓN Y ESTADO DE LA APLICACIÓN
// ============================================

const AppState = {
  currentLetter: null,
  learnedLetters: new Set(),
  isArduinoConnected: false,
  validationInProgress: false,

  // Método para actualizar la letra actual
  setCurrentLetter(letter) {
    this.currentLetter = letter;
    this.updateUI();
  },

  // Método para marcar/desmarcar letra como aprendida
  toggleLearned(letter) {
    if (this.learnedLetters.has(letter)) {
      this.learnedLetters.delete(letter);
      console.log(`Letra ${letter} desmarcada como aprendida`);
    } else {
      this.learnedLetters.add(letter);
      console.log(`Letra ${letter} marcada como aprendida`);
    }
    this.updateProgress();
    this.saveProgress();
  },

  // Método para marcar letra como aprendida (mantenido para compatibilidad)
  markAsLearned(letter) {
    this.learnedLetters.add(letter);
    this.updateProgress();
    this.saveProgress();
  },

  // Actualizar UI cuando cambia el estado
  updateUI() {
    updateDisplayArea(this.currentLetter);
    updateKeyboardSelection(this.currentLetter);
    updateMarkButton(); // Actualizar texto del botón
  },

  // Actualizar progreso
  updateProgress() {
    const total = 27; // 27 letras en español (incluyendo Ñ)
    const learned = this.learnedLetters.size;
    document.getElementById(
      "progress-count"
    ).textContent = `${learned}/${total}`;

    // Actualizar nivel
    const level =
      learned <= 9
        ? "Principiante"
        : learned <= 18
        ? "Intermedio"
        : learned < 27
        ? "Avanzado"
        : "¡Maestro!";
    document.getElementById("level-display").textContent = level;
  },

  // Guardar progreso en memoria (preparado para backend)
  saveProgress() {
    const progressData = {
      learned: Array.from(this.learnedLetters),
      timestamp: new Date().toISOString(),
    };

    try {
      localStorage.setItem(
        "signLanguageProgress",
        JSON.stringify(progressData)
      );
      console.log("Progreso guardado:", progressData);
    } catch (error) {
      console.warn("Error guardando en localStorage:", error);
    }
  },

  // Cargar progreso (preparado para backend)
  loadProgress() {
    try {
      const saved = localStorage.getItem("signLanguageProgress");
      if (saved) {
        const data = JSON.parse(saved);
        this.learnedLetters = new Set(data.learned);
        console.log("Progreso cargado:", data);
      }
    } catch (error) {
      console.warn("Error cargando desde localStorage:", error);
    }
  },
};

// ============================================
// CONSTANTES Y CONFIGURACIÓN
// ============================================

// Abecedario español completo con Ñ
const ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
const MEDIA_PATH = "assets/senas/"; // Ruta para archivos de señas

// Elementos del DOM
const elements = {
  keyboard: document.getElementById("keyboard"),
  signImage: document.getElementById("sign-image"),
  signVideo: document.getElementById("sign-video"),
  placeholder: document.getElementById("placeholder"),
  selectedLetterDisplay: document.getElementById("selected-letter-display"),
  displayContent: document.getElementById("display-content"),
  practiceBtn: document.getElementById("practice-btn"),
  markLearnedBtn: document.getElementById("mark-learned-btn"),
  statusArea: document.getElementById("status-area"),
};

// ============================================
// INICIALIZACIÓN
// ============================================

function init() {
  generateKeyboard();
  setupEventListeners();
  AppState.loadProgress();
  AppState.updateProgress();

  // Simular estado del Arduino (para desarrollo)
  checkArduinoConnection();

  console.log("Aplicación inicializada correctamente");
  console.log("Abecedario español: 27 letras (A-Z + Ñ)");
}

// ============================================
// GENERACIÓN DE TECLADO
// ============================================

function generateKeyboard() {
  if (!elements.keyboard) return;

  elements.keyboard.innerHTML = "";

  ALPHABET.forEach((letter) => {
    const button = document.createElement("button");
    button.className = "key-btn";
    button.textContent = letter;
    button.setAttribute("data-letter", letter);
    button.setAttribute("aria-label", `Letra ${letter}`);
    button.onclick = () => selectLetter(letter);

    // Marcar letras aprendidas con iconos
    if (AppState.learnedLetters.has(letter)) {
      button.classList.add("learned");
      // Agregar icono de visto
      const checkIcon = document.createElement("span");
      checkIcon.className = "letter-status-icon check-icon";
      checkIcon.innerHTML = "✓";
      button.appendChild(checkIcon);
    }

    // Estilo especial para la Ñ
    if (letter === "Ñ") {
      button.style.fontWeight = "900";
    }

    elements.keyboard.appendChild(button);
  });
}

// ============================================
// MANEJO DE SELECCIÓN DE LETRA
// ============================================

function selectLetter(letter) {
  if (!letter) return;

  AppState.setCurrentLetter(letter);

  // Habilitar botones
  if (elements.practiceBtn) elements.practiceBtn.disabled = false;
  if (elements.markLearnedBtn) elements.markLearnedBtn.disabled = false;

  // Limpiar estado de validación
  clearValidationStatus();

  console.log(`Letra seleccionada: ${letter}`);
}

function updateDisplayArea(letter) {
  if (!letter || !elements.placeholder || !elements.selectedLetterDisplay)
    return;

  // Ocultar placeholder
  elements.placeholder.classList.add("hidden");

  // Mostrar letra seleccionada
  elements.selectedLetterDisplay.textContent = letter;
  elements.selectedLetterDisplay.classList.remove("hidden");

  // Cargar media (imagen o video)
  loadSignMedia(letter);
}

function loadSignMedia(letter) {
  if (!elements.signImage || !elements.signVideo) return;

  // Resetear media
  elements.signImage.classList.add("hidden");
  elements.signVideo.classList.add("hidden");

  // Intentar cargar video primero, si no existe usar imagen
  const videoSrc = `${MEDIA_PATH}${letter}.mp4`;
  const imageSrc = `${MEDIA_PATH}${letter}.png`;

  // Por ahora usar imagen (puedes implementar detección de archivo)
  const useVideo = false; // Cambiar a true si tienes videos

  if (useVideo) {
    elements.signVideo.src = videoSrc;
    elements.signVideo.alt = `Video de la seña para la letra ${letter}`;
    elements.signVideo.classList.remove("hidden");

    elements.signVideo.onerror = () => {
      // Si el video falla, intentar con imagen
      loadImageFallback(letter, imageSrc);
    };
  } else {
    loadImageFallback(letter, imageSrc);
  }
}

function loadImageFallback(letter, imageSrc) {
  if (!elements.signImage) return;

  elements.signImage.src = imageSrc;
  elements.signImage.alt = `Seña para la letra ${letter}`;
  elements.signImage.classList.remove("hidden");

  // Manejar error de carga
  elements.signImage.onerror = () => {
    elements.signImage.classList.add("hidden");
    showMediaError(letter);
  };
}

function showMediaError(letter) {
  if (!elements.placeholder) return;

  const displayLetter = letter === "Ñ" ? "Ñ (eñe)" : letter;
  elements.placeholder.innerHTML = `
    <div class="placeholder-icon">⚠️</div>
    <p>No se encontró el recurso para la letra <strong>${displayLetter}</strong></p>
    <p style="font-size: 0.85rem; margin-top: 0.5rem; color: #6b7280;">
      Por favor, añade el archivo en:<br>
      <code style="background: #f3f4f6; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.8rem;">
        ${MEDIA_PATH}${letter}.png
      </code>
    </p>
  `;
  elements.placeholder.classList.remove("hidden");
}

function updateKeyboardSelection(letter) {
  // Remover selección previa
  document.querySelectorAll(".key-btn.selected").forEach((btn) => {
    btn.classList.remove("selected");
  });

  // Agregar selección actual
  if (letter) {
    const btn = document.querySelector(`[data-letter="${letter}"]`);
    if (btn) btn.classList.add("selected");
  }
}

// ============================================
// NUEVA FUNCIÓN: Actualizar botón de marcar/desmarcar
// ============================================

function updateMarkButton() {
  if (!elements.markLearnedBtn || !AppState.currentLetter) return;

  const isLearned = AppState.learnedLetters.has(AppState.currentLetter);

  if (isLearned) {
    elements.markLearnedBtn.innerHTML =
      "<span>✗</span> Desmarcar como Aprendida";
    elements.markLearnedBtn.classList.remove("btn-secondary");
    elements.markLearnedBtn.classList.add("btn-danger");
  } else {
    elements.markLearnedBtn.innerHTML = "<span>✓</span> Marcar como Aprendida";
    elements.markLearnedBtn.classList.remove("btn-danger");
    elements.markLearnedBtn.classList.add("btn-secondary");
  }
}

// ============================================
// VALIDACIÓN CON ARDUINO (PREPARADO)
// ============================================

function checkArduinoConnection() {
  // Simular verificación de conexión Arduino
  // En producción, esto se conectaría vía Serial/WebUSB/WebSocket

  setTimeout(() => {
    AppState.isArduinoConnected = false; // Cambiar a true cuando esté conectado
    updateArduinoStatus();
  }, 1000);
}

function updateArduinoStatus() {
  const practiceBtn = elements.practiceBtn;
  if (!practiceBtn) return;

  if (AppState.isArduinoConnected) {
    practiceBtn.innerHTML = "<span>🎯</span> Practicar con Guante";
  } else {
    practiceBtn.innerHTML = "<span>⚠️</span> Guante no conectado";
    // En desarrollo, permitir práctica simulada
    // practiceBtn.disabled = true;
  }
}

async function startPracticeMode() {
  if (!AppState.currentLetter) return;

  AppState.validationInProgress = true;
  elements.practiceBtn.disabled = true;

  showValidationStatus("waiting", "Realiza la seña con el guante...");

  // Aquí se implementará la comunicación con Arduino
  // Por ahora, simular validación
  if (AppState.isArduinoConnected) {
    // Llamar a la API de Arduino
    await ArduinoAPI.sendCurrentLetter(AppState.currentLetter);
    // Esperar respuesta del guante
    const result = await ArduinoAPI.receiveData();
    handleValidationResult(result);
  } else {
    // Simulación para desarrollo
    simulateArduinoValidation();
  }
}

function simulateArduinoValidation() {
  // Simulación para desarrollo - remover en producción
  console.log("Simulando validación de Arduino...");

  setTimeout(() => {
    const isCorrect = Math.random() > 0.3; // 70% de éxito
    handleValidationResult(isCorrect);
  }, 2000);
}

function handleValidationResult(isCorrect) {
  AppState.validationInProgress = false;
  elements.practiceBtn.disabled = false;

  if (isCorrect) {
    showValidationStatus("correct", "¡Excelente! Seña correcta ✓");
    AppState.markAsLearned(AppState.currentLetter);
    generateKeyboard(); // Actualizar teclado con checkmark

    // Efecto de celebración
    celebrateSuccess();
  } else {
    showValidationStatus(
      "incorrect",
      "Intenta nuevamente. Revisa la posición de tus dedos."
    );
  }
}

function celebrateSuccess() {
  // Pequeña animación de celebración
  const letterDisplay = elements.selectedLetterDisplay;
  if (!letterDisplay) return;

  letterDisplay.style.transform = "scale(1.2)";

  setTimeout(() => {
    letterDisplay.style.transform = "scale(1)";
  }, 300);
}

// ============================================
// MANEJO DE ESTADOS VISUALES
// ============================================

function showValidationStatus(type, message) {
  if (!elements.statusArea) return;

  elements.statusArea.className = `status-badge ${type}`;
  elements.statusArea.textContent = message;
  elements.statusArea.classList.remove("hidden");
}

function clearValidationStatus() {
  if (elements.statusArea) {
    elements.statusArea.classList.add("hidden");
  }
}

// ============================================
// MARCAR/DESMARCAR COMO APRENDIDA
// ============================================

function toggleCurrentLetterLearned() {
  if (!AppState.currentLetter) return;

  AppState.toggleLearned(AppState.currentLetter);
  generateKeyboard();

  const isLearned = AppState.learnedLetters.has(AppState.currentLetter);
  const message = isLearned
    ? "¡Letra marcada como aprendida! ✓"
    : "Letra desmarcada como aprendida ✗";

  showValidationStatus(isLearned ? "correct" : "warning", message);

  setTimeout(() => {
    clearValidationStatus();
  }, 2000);
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
  if (elements.practiceBtn) {
    elements.practiceBtn.addEventListener("click", startPracticeMode);
  }

  if (elements.markLearnedBtn) {
    elements.markLearnedBtn.addEventListener(
      "click",
      toggleCurrentLetterLearned
    );
  }

  // Soporte para teclado físico (incluyendo Ñ)
  document.addEventListener("keydown", (e) => {
    let key = e.key.toUpperCase();

    // Manejar la Ñ desde el teclado
    if (key === "Ñ" || (key === "N" && (e.altKey || e.shiftKey))) {
      key = "Ñ";
    }

    if (ALPHABET.includes(key)) {
      selectLetter(key);
    }
  });

  // Prevenir comportamiento por defecto en botones
  if (elements.practiceBtn) {
    elements.practiceBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
    });
  }

  if (elements.markLearnedBtn) {
    elements.markLearnedBtn.addEventListener("mousedown", (e) => {
      e.preventDefault();
    });
  }
}

// ============================================
// INICIAR APLICACIÓN
// ============================================

document.addEventListener("DOMContentLoaded", init);

// ============================================
// API PARA INTEGRACIÓN ARDUINO (PREPARADO)
// ============================================

const ArduinoAPI = {
  port: null,
  reader: null,
  writer: null,

  // Conectar con dispositivo Arduino via Web Serial API
  async connect() {
    try {
      console.log("Intentando conectar con Arduino...");

      // Verificar si el navegador soporta Web Serial API
      if (!("serial" in navigator)) {
        console.error("Web Serial API no soportada en este navegador");
        alert("Tu navegador no soporta Web Serial API. Usa Chrome o Edge.");
        return false;
      }

      // Solicitar puerto serial
      this.port = await navigator.serial.requestPort();
      await this.port.open({ baudRate: 9600 });

      // Configurar reader y writer
      const decoder = new TextDecoderStream();
      const inputDone = this.port.readable.pipeTo(decoder.writable);
      this.reader = decoder.readable.getReader();

      const encoder = new TextEncoderStream();
      const outputDone = encoder.readable.pipeTo(this.port.writable);
      this.writer = encoder.writable.getWriter();

      AppState.isArduinoConnected = true;
      updateArduinoStatus();
      console.log("Arduino conectado exitosamente");

      // Iniciar lectura continua
      this.startReading();

      return true;
    } catch (error) {
      console.error("Error conectando Arduino:", error);
      alert("Error al conectar con Arduino: " + error.message);
      return false;
    }
  },

  // Enviar letra actual para validación
  async sendCurrentLetter(letter) {
    if (!AppState.isArduinoConnected || !this.writer) {
      console.warn("Arduino no conectado");
      return false;
    }

    try {
      console.log(`Enviando letra ${letter} al Arduino...`);
      // Enviar la letra con un identificador especial para Ñ
      const letterToSend = letter === "Ñ" ? "ENYE" : letter;
      await this.writer.write(letterToSend + "\n");
      return true;
    } catch (error) {
      console.error("Error enviando datos:", error);
      return false;
    }
  },

  // Leer datos continuamente del Arduino
  async startReading() {
    try {
      while (true) {
        const { value, done } = await this.reader.read();
        if (done) {
          console.log("Lectura del Arduino finalizada");
          break;
        }

        if (value) {
          this.processArduinoData(value);
        }
      }
    } catch (error) {
      console.error("Error leyendo datos del Arduino:", error);
    }
  },

  // Procesar datos recibidos del Arduino
  processArduinoData(data) {
    console.log("Datos recibidos del Arduino:", data);

    // El Arduino debe enviar 'CORRECT' o 'INCORRECT'
    const cleanData = data.trim().toUpperCase();

    if (cleanData === "CORRECT") {
      handleValidationResult(true);
    } else if (cleanData === "INCORRECT") {
      handleValidationResult(false);
    } else {
      console.log("Datos del Arduino:", cleanData);
    }
  },

  // Recibir datos del guante (método alternativo)
  async receiveData() {
    if (!AppState.isArduinoConnected || !this.reader) {
      console.warn("Arduino no conectado");
      return null;
    }

    try {
      const { value, done } = await this.reader.read();
      if (done) {
        return null;
      }
      return value;
    } catch (error) {
      console.error("Error recibiendo datos:", error);
      return null;
    }
  },

  // Desconectar Arduino
  async disconnect() {
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader = null;
      }

      if (this.writer) {
        await this.writer.close();
        this.writer = null;
      }

      if (this.port) {
        await this.port.close();
        this.port = null;
      }

      AppState.isArduinoConnected = false;
      updateArduinoStatus();
      console.log("Arduino desconectado");

      return true;
    } catch (error) {
      console.error("Error desconectando:", error);
      return false;
    }
  },
};

// ============================================
// UTILIDADES Y HELPERS
// ============================================

// Función para resetear la aplicación
function resetApp() {
  AppState.currentLetter = null;
  AppState.learnedLetters.clear();
  AppState.updateProgress();
  generateKeyboard();

  elements.selectedLetterDisplay.classList.add("hidden");
  elements.placeholder.classList.remove("hidden");
  elements.signImage.classList.add("hidden");
  elements.signVideo.classList.add("hidden");
  elements.practiceBtn.disabled = true;
  elements.markLearnedBtn.disabled = true;

  console.log("Aplicación reseteada");
}

// Función para exportar progreso
function exportProgress() {
  const progressData = {
    learned: Array.from(AppState.learnedLetters),
    total: 27,
    percentage: Math.round((AppState.learnedLetters.size / 27) * 100),
    timestamp: new Date().toISOString(),
    alphabet: "español",
  };

  const dataStr = JSON.stringify(progressData, null, 2);
  const dataBlob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(dataBlob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `progreso-lengua-senas-${Date.now()}.json`;
  link.click();

  URL.revokeObjectURL(url);
  console.log("Progreso exportado");
}

// Función para importar progreso
function importProgress(jsonData) {
  try {
    const data = JSON.parse(jsonData);
    AppState.learnedLetters = new Set(data.learned);
    AppState.updateProgress();
    generateKeyboard();
    console.log("Progreso importado exitosamente");
    return true;
  } catch (error) {
    console.error("Error importando progreso:", error);
    return false;
  }
}

// ============================================
// EXPONER API GLOBALMENTE PARA DESARROLLO
// ============================================

// Exponer funciones útiles para testing y desarrollo
window.SignLanguageApp = {
  ArduinoAPI,
  AppState,
  resetApp,
  exportProgress,
  importProgress,
  selectLetter,
  version: "1.0.0",
  alphabet: "español (27 letras)",
};

console.log(
  "SignLanguageApp cargado. Usa window.SignLanguageApp para acceder a la API."
);
console.log("Ejemplo: window.SignLanguageApp.ArduinoAPI.connect()");
console.log("Abecedario español: A-Z + Ñ (27 letras)");

// ============================================
// DETECCIÓN DE ERRORES GLOBALES
// ============================================

window.addEventListener("error", (e) => {
  console.error("Error global capturado:", e.error);
});

window.addEventListener("unhandledrejection", (e) => {
  console.error("Promise rechazada no manejada:", e.reason);
});
