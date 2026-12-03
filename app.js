
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// --------------------------------------------------
// 1. FIREBASE CONFIGURATION
// --------------------------------------------------

const firebaseConfig = {
  apiKey: "AIzaSyBlbShyz4ikgWhSDcvgRQoGYzbIJAhfP8Q",
  authDomain: "pooja-boutique-designers.firebaseapp.com",
  projectId: "pooja-boutique-designers",
  storageBucket: "pooja-boutique-designers.firebasestorage.app",
  messagingSenderId: "638606939299",
  appId: "1:638606939299:web:160f6a20e9f0d48f0d5b16",
  measurementId: "G-TY32G92ZLV"
};

const configured =
  firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.startsWith("PASTE_");

let db;
let auth;

if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

// --------------------------------------------------
// 2. CLOUDINARY CONFIGURATION
// --------------------------------------------------

const CLOUDINARY_CLOUD_NAME = "epnku44g";
const CLOUDINARY_UPLOAD_PRESET = "Pooja-Boutique";

// Upload blouse image to Cloudinary
async function uploadBlouseImage(file) {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message || "Image upload failed"
    );
  }

  return result.secure_url;
}

// --------------------------------------------------
// 3. COMMON VARIABLES
// --------------------------------------------------

const $ = id => document.getElementById(id);

const grid = $("designGrid");
const adminList = $("adminDesignList");

let designs = [];
let editing = null;
let currentUser = null;

const placeholder =
  "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80";

const money = n =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(n) || 0);

const escapeHtml = s =>
  String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");

  setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2400);
}

// --------------------------------------------------
// 4. DEMO DESIGNS
// --------------------------------------------------

function demoData() {
  return [
    {
      id: "demo1",
      name: "Classic Floral Embroidery",
      category: "Aari Work",
      price: 1800,
      description:
        "Elegant floral threadwork for festive and family occasions.",
      image: placeholder
    },
    {
      id: "demo2",
      name: "Royal Bridal Maggam",
      category: "Bridal",
      price: 4500,
      description:
        "A richly detailed bridal-inspired blouse design.",
      image:
        "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=700&q=80"
    },
    {
      id: "demo3",
      name: "Elegant Silk Blouse",
      category: "Silk",
      price: 1500,
      description:
        "A timeless design to pair with your favourite silk saree.",
      image:
        "https://images.unsplash.com/photo-1583391733956-6c78276477e7?auto=format&fit=crop&w=700&q=80"
    }
  ];
}

// --------------------------------------------------
// 5. DISPLAY DESIGNS
// --------------------------------------------------

function render() {
  const term = $("searchInput").value.toLowerCase();
  const cat = $("categoryFilter").value;
  const sort = $("sortFilter").value;

  let list = designs.filter(d =>
    (!cat || d.category === cat) &&
    `${d.name} ${d.category} ${d.description || ""}`
      .toLowerCase()
      .includes(term)
  );

  if (sort === "low") {
    list.sort((a, b) => a.price - b.price);
  }

  if (sort === "high") {
    list.sort((a, b) => b.price - a.price);
  }

  if (sort === "new") {
    list.sort(
      (a, b) =>
        (b.createdAt?.seconds || 0) -
        (a.createdAt?.seconds || 0)
    );
  }

  $("designCount").textContent =
    `${designs.length} design${designs.length === 1 ? "" : "s"}`;

  const categories = [
    ...new Set(designs.map(d => d.category).filter(Boolean))
  ].sort();

  const old = $("categoryFilter").value;

  $("categoryFilter").innerHTML =
    '<option value="">All categories</option>' +
    categories
      .map(c => `<option>${escapeHtml(c)}</option>`)
      .join("");

  $("categoryFilter").value =
    categories.includes(old) ? old : "";

  grid.innerHTML = list.map(d => `
    <article class="design-card" data-id="${escapeHtml(d.id)}">
      <img
        src="${escapeHtml(d.image || placeholder)}"
        alt="${escapeHtml(d.name)}"
        loading="lazy"
      >

      <div class="design-info">
        <span class="design-category">
          ${escapeHtml(d.category)}
        </span>

        <h3>${escapeHtml(d.name)}</h3>

        <div class="design-bottom">
          <span class="price">${money(d.price)}</span>
          <span class="view-link">View details ↗</span>
        </div>
      </div>
    </article>
  `).join("");

  $("emptyState").hidden = list.length > 0;

  grid.querySelectorAll(".design-card").forEach(card => {
    card.addEventListener("click", () => {
      showDetail(card.dataset.id);
    });
  });
}

// --------------------------------------------------
// 6. DESIGN DETAILS
// --------------------------------------------------

function showDetail(id) {
  const d = designs.find(x => x.id === id);

  if (!d) return;

  $("detailContent").innerHTML = `
    <div class="detail-layout">
      <img
        src="${escapeHtml(d.image || placeholder)}"
        alt="${escapeHtml(d.name)}"
      >

      <div>
        <span class="design-category">
          ${escapeHtml(d.category)}
        </span>

        <h2>${escapeHtml(d.name)}</h2>

        <div class="price">${money(d.price)}</div>

        <p>
          ${escapeHtml(
            d.description ||
            "Please contact the boutique for more details."
          )}
        </p>
      </div>
    </div>
  `;

  $("detailDialog").showModal();
}

// --------------------------------------------------
// 7. LOAD DESIGNS FROM FIRESTORE
// --------------------------------------------------

async function loadDesigns() {
  if (!configured) {
    designs = demoData();
    render();
    return;
  }

  try {
    const snap = await getDocs(
      query(
        collection(db, "designs"),
        orderBy("createdAt", "desc")
      )
    );

    designs = snap.docs.map(x => ({
      id: x.id,
      ...x.data()
    }));

    render();
    renderAdminList();

  } catch (e) {
    console.error("Load error:", e);

    toast(
      "Could not load designs. Check Firebase setup and rules."
    );
  }
}

// --------------------------------------------------
// 8. ADMIN DESIGN LIST
// --------------------------------------------------

function renderAdminList() {
  adminList.innerHTML = designs.length
    ? designs.map(d => `
      <div class="admin-row">

        <img
          src="${escapeHtml(d.image || placeholder)}"
          alt=""
        >

        <div class="row-copy">
          <strong>${escapeHtml(d.name)}</strong>

          <small>
            ${money(d.price)} · ${escapeHtml(d.category)}
          </small>
        </div>

        <button
          class="outline-btn"
          data-edit="${escapeHtml(d.id)}"
        >
          Edit
        </button>

        <button
          class="outline-btn"
          data-delete="${escapeHtml(d.id)}"
        >
          Delete
        </button>

      </div>
    `).join("")
    : '<p class="muted">No designs added yet.</p>';

  adminList.querySelectorAll("[data-edit]").forEach(b => {
    b.onclick = () => startEdit(b.dataset.edit);
  });

  adminList.querySelectorAll("[data-delete]").forEach(b => {
    b.onclick = () => removeDesign(b.dataset.delete);
  });
}

// --------------------------------------------------
// 9. EDIT DESIGN
// --------------------------------------------------

function startEdit(id) {
  const d = designs.find(x => x.id === id);

  if (!d) return;

  editing = d;

  $("editId").value = id;
  $("designName").value = d.name;
  $("designCategory").value = d.category;
  $("designPrice").value = d.price;
  $("designDescription").value = d.description || "";

  $("formTitle").textContent = "Edit design";
  $("saveBtn").textContent = "Update design";
  $("cancelEdit").hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// --------------------------------------------------
// 10. RESET FORM
// --------------------------------------------------

function resetForm() {
  $("designForm").reset();

  editing = null;

  $("editId").value = "";
  $("formTitle").textContent = "Add a design";
  $("saveBtn").textContent = "Save design";
  $("cancelEdit").hidden = true;
  $("formMessage").textContent = "";
}

// --------------------------------------------------
// 11. ADD OR UPDATE DESIGN
// --------------------------------------------------

async function saveDesign(e) {
  e.preventDefault();

  if (!currentUser) {
    $("formMessage").textContent =
      "Please log in as admin first.";
    return;
  }

  const file = $("designImage").files[0];

  if (file) {
    if (!file.type.startsWith("image/")) {
      $("formMessage").textContent =
        "Please select a valid image file.";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      $("formMessage").textContent =
        "Image must be 5 MB or smaller.";
      return;
    }
  }

  const data = {
    name: $("designName").value.trim(),
    category: $("designCategory").value.trim(),
    price: Number($("designPrice").value),
    description: $("designDescription").value.trim()
  };

  if (!data.name || !data.category || !Number.isFinite(data.price)) {
    $("formMessage").textContent =
      "Please enter valid design details.";
    return;
  }

  $("saveBtn").disabled = true;
  $("formMessage").textContent = "Saving design...";

  try {
    // Upload image to Cloudinary if a new image is selected.
    // If editing without a new image, keep the existing image URL.
    if (file) {
      data.image = await uploadBlouseImage(file);
    }

    if (editing) {
      await updateDoc(
        doc(db, "designs", editing.id),
        data
      );

      toast("Design updated successfully");

    } else {
      data.createdAt = serverTimestamp();

      await addDoc(
        collection(db, "designs"),
        data
      );

      toast("Design added successfully");
    }

    resetForm();
    await loadDesigns();

  } catch (err) {
    console.error("Save error:", err);

    $("formMessage").textContent =
      err.message || "Could not save design. Check Firebase rules.";

  } finally {
    $("saveBtn").disabled = false;
  }
}

// --------------------------------------------------
// 12. DELETE DESIGN
// --------------------------------------------------

async function removeDesign(id) {
  const d = designs.find(x => x.id === id);

  if (!d) return;

  if (!confirm(`Delete "${d.name}"?`)) return;

  try {
    await deleteDoc(doc(db, "designs", id));

    toast("Design deleted successfully");

    await loadDesigns();

  } catch (e) {
    console.error("Delete error:", e);

    toast("Delete failed. Check admin permissions.");
  }
}

// --------------------------------------------------
// 13. SEARCH, FILTER AND SORT
// --------------------------------------------------

$("searchInput").addEventListener("input", render);

$("categoryFilter").addEventListener("change", render);

$("sortFilter").addEventListener("change", render);

// --------------------------------------------------
// 14. ADMIN PANEL
// --------------------------------------------------

$("adminOpen").onclick = () => {
  $("adminDialog").showModal();

  $("loginMessage").textContent = "";

  if (!configured) {
    $("loginMessage").textContent =
      "Setup required: add Firebase configuration in app.js.";
  }
};

// --------------------------------------------------
// 15. ADMIN LOGIN
// --------------------------------------------------

$("loginBtn").onclick = async () => {
  if (!configured) return;

  $("loginMessage").textContent = "";

  try {
    await signInWithEmailAndPassword(
      auth,
      $("adminEmail").value,
      $("adminPassword").value
    );

  } catch (e) {
    console.error("Login error:", e);

    $("loginMessage").textContent =
      "Sign-in failed. Check email and password.";
  }
};

// --------------------------------------------------
// 16. ADMIN LOGOUT
// --------------------------------------------------

$("logoutBtn").onclick = async () => {
  try {
    await signOut(auth);
    resetForm();

  } catch (e) {
    console.error("Logout error:", e);
    toast("Logout failed.");
  }
};

// --------------------------------------------------
// 17. FIREBASE AUTHENTICATION STATE
// --------------------------------------------------

if (configured) {
  onAuthStateChanged(auth, user => {
    currentUser = user;

    $("loginPanel").hidden = !!user;
    $("dashboard").hidden = !user;

    if (user) {
      $("adminIdentity").textContent = user.email;
      loadDesigns();
    }
  });
}

// --------------------------------------------------
// 18. CLOSE BUTTONS
// --------------------------------------------------

$("detailClose").onclick = () => {
  $("detailDialog").close();
};

$("cancelEdit").onclick = resetForm;

$("designForm").onsubmit = saveDesign;

// --------------------------------------------------
// 19. FOOTER YEAR
// --------------------------------------------------

$("year").textContent = new Date().getFullYear();

// --------------------------------------------------
// 20. SERVICE WORKER
// --------------------------------------------------

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .catch(console.warn);
  });
}

// --------------------------------------------------
// 21. INITIAL LOAD
// --------------------------------------------------

loadDesigns();
