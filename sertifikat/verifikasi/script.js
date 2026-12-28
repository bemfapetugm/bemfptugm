
/* ==========================================
   VERIFIKASI SERTIFIKAT BEM FAPET UGM
   Main JavaScript
========================================== */

/* ==========================================
   1. KONFIGURASI API
========================================== */

// GANTI dengan URL Web App Apps Script milikmu
const API_URL = "https://script.google.com/macros/s/AKfycbzFEgnOcZgpblOPvJg_vbhmgaNg4WI-AmZaKPSv7uVbn0dhyxImTrxMxpp-t9PzBw17/exec";

/* ==========================================
   2. MENGAMBIL TOKEN DARI URL
========================================== */

function getCertificateToken() {
    const pathParts = window.location.pathname
        .split("/")
        .filter(Boolean);

    // Mengambil token dari bagian terakhir URL
    const pathToken = pathParts[pathParts.length - 1];

    // Alternatif token melalui query parameter
    const queryToken = new URLSearchParams(
        window.location.search
    ).get("token");

    const token = queryToken || pathToken;

    // Token harus terdiri dari 12 karakter heksadesimal
    if (!token || !/^[a-f0-9]{12}$/i.test(token)) {
        return null;
    }

    return token.toLowerCase();
}

/* ==========================================
   3. MENAMPILKAN LOADING
========================================== */

function showLoading() {
    document.getElementById("loading").hidden = false;
    document.getElementById("error").hidden = true;
    document.getElementById("certificate-content").hidden = true;
}

/* ==========================================
   4. MENAMPILKAN ERROR
========================================== */

function showError(message) {
    document.getElementById("loading").hidden = true;
    document.getElementById("certificate-content").hidden = true;
    document.getElementById("error").hidden = false;

    document.getElementById("error-message").textContent =
        message || "Data sertifikat tidak ditemukan.";
}

/* ==========================================
   5. MENGHUBUNGKAN KE GOOGLE APPS SCRIPT
========================================== */

function fetchCertificate(token) {
    showLoading();

    if (
        !API_URL.startsWith("https://script.google.com/") ||
        API_URL.includes("MASUKKAN_URL")
    ) {
        showError("Konfigurasi API belum diatur.");
        return;
    }

    const callbackName = "handleCertificateResponse";

    const script = document.createElement("script");

    const url = new URL(API_URL);

    url.searchParams.set("token", token);
    url.searchParams.set("callback", callbackName);

    let completed = false;

    const timeout = setTimeout(() => {
        if (completed) return;

        completed = true;
        cleanup();

        showError(
            "Koneksi ke server gagal atau membutuhkan waktu terlalu lama. Silakan coba kembali."
        );
    }, 15000);

    function cleanup() {
        clearTimeout(timeout);
        script.remove();

        delete window[callbackName];
    }

    // Callback menerima data dari Apps Script
    window[callbackName] = function (response) {
        if (completed) return;

        completed = true;
        cleanup();

        if (!response || !response.success) {
            showError(
                response?.message ||
                "Sertifikat tidak ditemukan."
            );
            return;
        }

        if (!response.data) {
            showError("Data sertifikat tidak tersedia.");
            return;
        }

        renderCertificate(response.data);
    };

    script.onerror = function () {
        if (completed) return;

        completed = true;
        cleanup();

        showError(
            "Tidak dapat terhubung ke server verifikasi."
        );
    };

    script.src = url.toString();

    document.body.appendChild(script);
}

/* ==========================================
   6. MENAMPILKAN IDENTITAS SERTIFIKAT
========================================== */

function renderCertificate(data) {
    document.getElementById("loading").hidden = true;
    document.getElementById("error").hidden = true;
    document.getElementById("certificate-content").hidden = false;

    // Identitas penerima
    document.getElementById("nama").textContent =
        data.nama || "-";

    document.getElementById("jabatan").textContent =
        data.jabatan || "-";

    document.getElementById("organisasi").textContent =
        data.organisasi || "-";

    document.getElementById("periode").textContent =
        data.periode || "-";

    document.getElementById("nomor-sertifikat").textContent =
        data.nomorSertifikat || "-";

    document.getElementById("tanggal-terbit").textContent =
        data.tanggalTerbit || "-";

    // Status sertifikat
    renderStatus(data.status);

    // Rincian penilaian
    renderAssessment(data.penilaian || []);
}

/* ==========================================
   7. MENAMPILKAN STATUS SERTIFIKAT
========================================== */

function renderStatus(status) {
    const panel = document.getElementById("status-panel");
    const icon = document.getElementById("status-icon");
    const title = document.getElementById("status-title");
    const description = document.getElementById("status-description");

    const normalizedStatus = String(status || "")
        .trim()
        .toUpperCase();

    panel.classList.remove("revoked");

    if (normalizedStatus === "VALID") {
        icon.textContent = "✓";
        title.textContent = "Sertifikat Valid";

        description.textContent =
            "Dokumen ini terdaftar dalam sistem dan diterbitkan secara resmi oleh BEM FAPET UGM.";

    } else if (normalizedStatus === "DICABUT") {
        panel.classList.add("revoked");

        icon.textContent = "!";
        title.textContent = "Sertifikat Dicabut";

        description.textContent =
            "Sertifikat ini telah dicabut dan tidak lagi dinyatakan berlaku.";

    } else {
        panel.classList.add("revoked");

        icon.textContent = "!";
        title.textContent = "Status Tidak Dikenal";

        description.textContent =
            "Status sertifikat belum dapat dipastikan. Silakan hubungi pengelola BEM Fapet UGM.";
    }
}

/* ==========================================
   8. MENAMPILKAN TABEL PENILAIAN
========================================== */

function renderAssessment(items) {
    const tbody = document.getElementById("assessment-body");
    const emptyMessage = document.getElementById("empty-assessment");

    // Bersihkan tabel sebelumnya
    tbody.replaceChildren();

    if (!Array.isArray(items) || items.length === 0) {
        emptyMessage.hidden = false;
        return;
    }

    emptyMessage.hidden = true;

    items.forEach((item, index) => {
        const row = document.createElement("tr");

        const values = [
            item.nomor || index + 1,
            item.indikator || "-",
            item.nilai ?? "-",
            item.predikat || "-"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");

            // Menghindari penyisipan HTML dari data spreadsheet
            cell.textContent = value;

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}

/* ==========================================
   9. MENJALANKAN SISTEM
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    const token = getCertificateToken();

    if (!token) {
        showError(
            "Token verifikasi tidak ditemukan atau formatnya tidak valid."
        );
        return;
    }

    fetchCertificate(token);

});
