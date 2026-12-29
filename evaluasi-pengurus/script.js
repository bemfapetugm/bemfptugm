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
    showMessage(loginMessage, "Masukkan kode akses.", "error");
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

// Inisialisasi
renderIndicators();
showSection(loginSection);

