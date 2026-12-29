/**************************************************
 * FRONTEND EVALUASI PENGURUS
 * BEM FAPET UGM 2026
 **************************************************/

const API_URL =
  "https://script.google.com/macros/s/AKfycbz0o5UPhRhQkqz8Vb52tcqQYSf4FpVvYt4fxyF1fvMxaVvM7WIi9xQh6iC7tHsc5jpJfg/exec";
const CHANNEL = "EVALUASI_BEM_FAPET_2026";

const INDIKATOR = [
  {
    id: "kedisiplinan",
    nama: "Kedisiplinan",
    deskripsi:
      "Menilai kedisiplinan dalam kehadiran, ketepatan waktu, dan kepatuhan terhadap aturan organisasi.",
  },
  {
    id: "tanggung-jawab",
    nama: "Tanggung Jawab",
    deskripsi:
      "Menilai kemampuan menjalankan tugas dan menyelesaikan tanggung jawab yang diberikan.",
  },
  {
    id: "teamwork",
    nama: "Kerja Tim (Teamwork)",
    deskripsi:
      "Menilai kemampuan bekerja sama, berkomunikasi, dan berkontribusi dalam tim.",
  },
  {
    id: "problem-solving",
    nama: "Problem Solving",
    deskripsi:
      "Menilai kemampuan mengidentifikasi masalah dan mencari solusi yang tepat.",
  },
];

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const evaluationSection = document.getElementById("evaluationSection");

const loginForm = document.getElementById("loginForm");
const evaluationForm = document.getElementById("evaluationForm");

const loginMessage = document.getElementById("loginMessage");
const submitMessage = document.getElementById("submitMessage");

const loginButton = document.getElementById("loginButton");
const submitButton = document.getElementById("submitButton");

const assignmentList = document.getElementById("assignmentList");
const indicatorContainer = document.getElementById("indicatorContainer");
const backendFrame = document.getElementById("backendFrame");

let currentEvaluator = null;
let currentAssignment = null;
let currentAssignments = [];
let sessionCode = null;

/**
 * Komunikasi POST dengan Apps Script.
 * Kode akses dikirim melalui body form,
 * bukan melalui URL.
 */
function requestBackend(data) {
  return new Promise((resolve, reject) => {
    if (
      !API_URL.startsWith("https://script.google.com/macros/s/") ||
      !API_URL.endsWith("/exec")
    ) {
      reject(new Error("URL backend belum diatur dengan benar."));
      return;
    }

    const requestId =
      window.crypto && crypto.randomUUID
        ? crypto.randomUUID()
        : "REQ-" + Date.now() + "-" + Math.random().toString(36).slice(2);

    const timeout = setTimeout(() => {
      window.removeEventListener("message", handleMessage);
      reject(
        new Error(
          "Server tidak merespons. Periksa koneksi dan deployment Apps Script.",
        ),
      );
    }, 30000);

    function handleMessage(event) {
      const message = event.data;

      if (
        !message ||
        message.channel !== CHANNEL ||
        message.requestId !== requestId
      ) {
        return;
      }

      clearTimeout(timeout);
      window.removeEventListener("message", handleMessage);

      if (message.payload) {
        resolve(message.payload);
      } else {
        reject(new Error("Respons server tidak valid."));
      }
    }

    window.addEventListener("message", handleMessage);

    const form = document.createElement("form");
    form.method = "POST";
    form.action = API_URL;
    form.target = "backendFrame";
    form.style.display = "none";

    const fields = {
      ...data,
      requestId: requestId,
    };

    Object.entries(fields).forEach(([key, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = String(value);
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();

    setTimeout(() => form.remove(), 1000);
  });
}

/**
 * Pesan informasi.
 */
function showMessage(element, message, type = "") {
  element.textContent = message;
  element.className = "message " + type;
}

/**
 * Mengatur halaman yang terlihat.
 */
function showSection(section) {
  loginSection.classList.add("hidden");
  dashboardSection.classList.add("hidden");
  evaluationSection.classList.add("hidden");

  section.classList.remove("hidden");
}

/**
 * Login evaluator.
 */
loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const kode = document.getElementById("accessCode").value.trim();

  if (!kode) {
    showMessage(loginMessage, "Masukkan Nomor Induk Mahasiswa.", "error");
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "Memeriksa akses...";
  showMessage(loginMessage, "");

  try {
    const result = await requestBackend({
      action: "login",
      kode: kode,
    });

    if (!result.success) {
      throw new Error(result.message || "Login gagal.");
    }

    sessionCode = kode;
    currentEvaluator = result.evaluator;
    currentAssignments = result.assignments || [];

    document.getElementById("accessCode").value = "";

    document.getElementById("evaluatorName").textContent =
      currentEvaluator.nama;

    document.getElementById("evaluatorPosition").textContent =
      currentEvaluator.jabatan + " • " + currentEvaluator.biro_departemen;

    renderAssignments(currentAssignments);
    showSection(dashboardSection);
  } catch (error) {
    showMessage(
      loginMessage,
      error.message || "Tidak dapat terhubung ke server.",
      "error",
    );

    document.getElementById("accessCode").value = "";
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Masuk ke Sistem";
  }
});

/**
 * Menampilkan daftar pengurus.
 */
function renderAssignments(assignments) {
  assignmentList.innerHTML = "";

  if (!assignments.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Belum ada pengurus yang ditugaskan untuk kamu nilai.";

    assignmentList.appendChild(empty);
    return;
  }

  assignments.forEach((item) => {
    const card = document.createElement("div");
    card.className = "assignment-card";

    const info = document.createElement("div");
    info.className = "assignment-info";

    const name = document.createElement("h4");
    name.textContent = item.nama;

    const position = document.createElement("p");
    position.textContent =
      (item.jabatan || "-") +
      (item.biro_departemen ? " • " + item.biro_departemen : "");

    info.appendChild(name);
    info.appendChild(position);

    const action = document.createElement("div");
    action.className = "assignment-action";

    if (item.status === "SELESAI") {
      const status = document.createElement("span");
      status.className = "status-complete";
      status.textContent = "✓ Selesai";
      action.appendChild(status);
    } else {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "evaluate-button";
      button.textContent = "Nilai";

      button.addEventListener("click", () => {
        openEvaluation(item);
      });

      action.appendChild(button);
    }

    card.appendChild(info);
    card.appendChild(action);
    assignmentList.appendChild(card);
  });
}

/**
 * Membuat empat indikator penilaian.
 */
function renderIndicators() {
  indicatorContainer.innerHTML = "";

  INDIKATOR.forEach((indicator, index) => {
    const item = document.createElement("div");
    item.className = "indicator-item";

    const title = document.createElement("h3");
    title.className = "indicator-title";
    title.textContent = `${index + 1}. ${indicator.nama}`;

    const description = document.createElement("p");
    description.className = "indicator-description";
    description.textContent = indicator.deskripsi;

    const options = document.createElement("div");
    options.className = "score-options";

    for (let score = 1; score <= 10; score++) {
      const label = document.createElement("label");
      label.className = "score-option";

      const input = document.createElement("input");
      input.type = "radio";
      input.name = indicator.id;
      input.value = score;
      input.required = true;

      const span = document.createElement("span");
      span.textContent = score;

      label.appendChild(input);
      label.appendChild(span);
      options.appendChild(label);
    }

    const hint = document.createElement("div");
    hint.className = "score-hint";

    const low = document.createElement("span");
    low.textContent = "1 = Sangat Kurang";

    const high = document.createElement("span");
    high.textContent = "10 = Sangat Baik";

    hint.appendChild(low);
    hint.appendChild(high);

    item.appendChild(title);
    item.appendChild(description);
    item.appendChild(options);
    item.appendChild(hint);

    indicatorContainer.appendChild(item);
  });
}

/**
 * Membuka form pengurus terpilih.
 */
function openEvaluation(assignment) {
  currentAssignment = assignment;

  document.getElementById("targetName").textContent = assignment.nama;

  document.getElementById("targetPosition").textContent =
    assignment.jabatan || "-";

  evaluationForm.reset();
  showMessage(submitMessage, "");

  showSection(evaluationSection);
}

/**
 * Mengirim empat nilai ke backend.
 */
evaluationForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!currentEvaluator || !currentAssignment || !sessionCode) {
    showMessage(
      submitMessage,
      "Sesi tidak valid. Silakan login kembali.",
      "error",
    );
    return;
  }

  const scores = INDIKATOR.map((indicator) => {
    const selected = document.querySelector(
      `input[name="${indicator.id}"]:checked`,
    );

    return selected ? Number(selected.value) : null;
  });

  if (
    scores.some((value) => !Number.isInteger(value) || value < 1 || value > 10)
  ) {
    showMessage(
      submitMessage,
      "Semua indikator wajib diisi dengan nilai 1–10.",
      "error",
    );
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Mengirim evaluasi...";
  showMessage(submitMessage, "");

  try {
    const result = await requestBackend({
      action: "submit",
      kode: sessionCode,
      evaluator_id: currentEvaluator.evaluator_id,
      assignment_id: currentAssignment.assignment_id,
      token: currentAssignment.token,
      scores: JSON.stringify(scores),
    });

    if (!result.success) {
      throw new Error(result.message || "Pengiriman gagal.");
    }

    currentAssignments = currentAssignments.map((item) => {
      if (item.assignment_id === currentAssignment.assignment_id) {
        return { ...item, status: "SELESAI" };
      }
      return item;
    });

    renderAssignments(currentAssignments);
    currentAssignment = null;

    showMessage(
      submitMessage,
      "Evaluasi berhasil dikirim dan tersimpan.",
      "success",
    );

    evaluationForm.reset();

    setTimeout(() => {
      showSection(dashboardSection);
    }, 1200);
  } catch (error) {
    showMessage(
      submitMessage,
      error.message || "Gagal mengirim evaluasi.",
      "error",
    );
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Kirim Evaluasi";
  }
});

/**
 * Kembali ke dashboard.
 */
document.getElementById("backButton").addEventListener("click", function () {
  currentAssignment = null;
  evaluationForm.reset();
  showMessage(submitMessage, "");
  showSection(dashboardSection);
});

/**
 * Logout.
 */
document.getElementById("logoutButton").addEventListener("click", function () {
  currentEvaluator = null;
  currentAssignment = null;
  currentAssignments = [];
  sessionCode = null;

  loginForm.reset();
  evaluationForm.reset();

  showMessage(loginMessage, "");
  showMessage(submitMessage, "");

  showSection(loginSection);
});


/**
 * Fitur lihat/sembunyikan kode akses.
 * Nilai input tetap sama sehingga proses login tidak berubah.
 */
const accessCodeInput = document.getElementById("accessCode");
const accessInputWrap = document.querySelector(".access-input-wrap");

if (accessCodeInput && accessInputWrap) {
  const togglePasswordButton = document.createElement("button");
  togglePasswordButton.type = "button";
  togglePasswordButton.className = "toggle-password";
  togglePasswordButton.setAttribute("aria-label", "Lihat kode akses");
  togglePasswordButton.setAttribute("aria-pressed", "false");
  togglePasswordButton.title = "Lihat kode akses";

  const eyeOpenIcon = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  `;

  const eyeClosedIcon = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m3 3 18 18"></path>
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path>
      <path d="M9.9 5.2A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-4 4.8"></path>
      <path d="M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.1 0 2.1-.2 3-.5"></path>
    </svg>
  `;

  togglePasswordButton.innerHTML = eyeOpenIcon;
  accessInputWrap.appendChild(togglePasswordButton);

  togglePasswordButton.addEventListener("click", function () {
    const willShow = accessCodeInput.type === "password";

    accessCodeInput.type = willShow ? "text" : "password";
    togglePasswordButton.innerHTML = willShow ? eyeClosedIcon : eyeOpenIcon;
    togglePasswordButton.setAttribute("aria-pressed", String(willShow));
    togglePasswordButton.setAttribute(
      "aria-label",
      willShow ? "Sembunyikan kode akses" : "Lihat kode akses"
    );
    togglePasswordButton.title = willShow
      ? "Sembunyikan kode akses"
      : "Lihat kode akses";

    accessCodeInput.focus();
  });

  // Kembalikan ke mode tersembunyi setelah login dikirim.
  loginForm.addEventListener("submit", function () {
    accessCodeInput.type = "password";
    togglePasswordButton.innerHTML = eyeOpenIcon;
    togglePasswordButton.setAttribute("aria-pressed", "false");
    togglePasswordButton.setAttribute("aria-label", "Lihat kode akses");
    togglePasswordButton.title = "Lihat kode akses";
  });
}

// Inisialisasi
renderIndicators();
showSection(loginSection);



/* =====================================
   EFEK SPOTLIGHT MENGIKUTI CURSOR
   Hanya memengaruhi panel login utama.
   ===================================== */
const loginShell = document.querySelector(".login-shell");

if (loginShell) {
  loginShell.addEventListener("pointermove", function (event) {
    // Abaikan sentuhan layar; efek ini ditujukan untuk cursor mouse/pen.
    if (event.pointerType === "touch") return;

    const rect = loginShell.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    loginShell.style.setProperty("--spotlight-x", `${x}px`);
    loginShell.style.setProperty("--spotlight-y", `${y}px`);
    loginShell.classList.add("is-spotlight-active");
  });

  loginShell.addEventListener("pointerleave", function () {
    loginShell.classList.remove("is-spotlight-active");
  });
}


/* =====================================
   POP-UP HIMBAUAN EVALUASI
   Menutup otomatis setelah 5 detik.
   ===================================== */
(function initEvaluationNotice() {
  const noticeOverlay = document.getElementById("noticeOverlay");
  const noticeClose = document.getElementById("noticeClose");
  if (!noticeOverlay) return;
  function closeNotice() {
    noticeOverlay.classList.add("is-hidden");
    window.setTimeout(() => noticeOverlay.setAttribute("aria-hidden", "true"), 280);
  }
  if (noticeClose) noticeClose.addEventListener("click", closeNotice);
  noticeOverlay.addEventListener("click", event => { if (event.target === noticeOverlay) closeNotice(); });
  window.setTimeout(closeNotice, 7000);
})();
