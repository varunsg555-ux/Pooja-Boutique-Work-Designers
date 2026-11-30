// 1) Create a Firebase project and paste its web config below.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBlbShyz4ikgWhSDcvgRQoGYzbIJAhfP8Q",
  authDomain: "pooja-boutique-designers.firebaseapp.com",
  projectId: "pooja-boutique-designers",
  storageBucket: "pooja-boutique-designers.firebasestorage.app",
  messagingSenderId: "638606939299",
  appId: "1:638606939299:web:160f6a20e9f0d48f0d5b16",
  measurementId: "G-TY32G92ZLV"
};
const configured = !firebaseConfig.apiKey.startsWith("PASTE_");
let db, auth, storage;
if (configured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app); db = getFirestore(app); storage = getStorage(app);
}

const $ = id => document.getElementById(id);
const grid = $("designGrid"), adminList = $("adminDesignList");
let designs = [], editing = null, currentUser = null;
const placeholder = "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80";
const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(n)||0);
const escapeHtml = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2400)}
function demoData(){return [
 {id:"demo1",name:"Classic Floral Embroidery",category:"Aari Work",price:1800,description:"Elegant floral threadwork for festive and family occasions.",image:placeholder},
 {id:"demo2",name:"Royal Bridal Maggam",category:"Bridal",price:4500,description:"A richly detailed bridal-inspired blouse design.",image:"https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=700&q=80"},
 {id:"demo3",name:"Elegant Silk Blouse",category:"Silk",price:1500,description:"A timeless design to pair with your favourite silk saree.",image:"https://images.unsplash.com/photo-1583391733956-6c78276477e7?auto=format&fit=crop&w=700&q=80"}
]}
function render(){
 const term=$("searchInput").value.toLowerCase(), cat=$("categoryFilter").value, sort=$("sortFilter").value;
 let list=designs.filter(d=>(!cat||d.category===cat)&&(`${d.name} ${d.category} ${d.description||""}`).toLowerCase().includes(term));
 if(sort==="low")list.sort((a,b)=>a.price-b.price); if(sort==="high")list.sort((a,b)=>b.price-a.price); if(sort==="new")list.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
 $("designCount").textContent=`${designs.length} design${designs.length===1?"":"s"}`;
 const categories=[...new Set(designs.map(d=>d.category).filter(Boolean))].sort();
 const old=$("categoryFilter").value;
 $("categoryFilter").innerHTML='<option value="">All categories</option>'+categories.map(c=>`<option>${escapeHtml(c)}</option>`).join("");
 $("categoryFilter").value=categories.includes(old)?old:"";
 grid.innerHTML=list.map(d=>`<article class="design-card" data-id="${escapeHtml(d.id)}"><img src="${escapeHtml(d.image||placeholder)}" alt="${escapeHtml(d.name)}" loading="lazy"><div class="design-info"><span class="design-category">${escapeHtml(d.category)}</span><h3>${escapeHtml(d.name)}</h3><div class="design-bottom"><span class="price">${money(d.price)}</span><span class="view-link">View details ↗</span></div></div></article>`).join("");
 $("emptyState").hidden=list.length>0;
 grid.querySelectorAll(".design-card").forEach(card=>card.addEventListener("click",()=>showDetail(card.dataset.id)));
}
function showDetail(id){const d=designs.find(x=>x.id===id);if(!d)return;$("detailContent").innerHTML=`<div class="detail-layout"><img src="${escapeHtml(d.image||placeholder)}" alt="${escapeHtml(d.name)}"><div><span class="design-category">${escapeHtml(d.category)}</span><h2>${escapeHtml(d.name)}</h2><div class="price">${money(d.price)}</div><p>${escapeHtml(d.description||"Please contact the boutique for more details.")}</p></div></div>`;$("detailDialog").showModal()}
async function loadDesigns(){
 if(!configured){designs=demoData();render();return}
 try{const snap=await getDocs(query(collection(db,"designs"),orderBy("createdAt","desc")));designs=snap.docs.map(x=>({id:x.id,...x.data()}));render();renderAdminList()}
 catch(e){console.error(e);toast("Could not load designs. Check Firebase setup and rules.");}
}
function renderAdminList(){adminList.innerHTML=designs.length?designs.map(d=>`<div class="admin-row"><img src="${escapeHtml(d.image||placeholder)}" alt=""><div class="row-copy"><strong>${escapeHtml(d.name)}</strong><small>${money(d.price)} · ${escapeHtml(d.category)}</small></div><button class="outline-btn" data-edit="${escapeHtml(d.id)}">Edit</button><button class="outline-btn" data-delete="${escapeHtml(d.id)}">Delete</button></div>`).join(""):'<p class="muted">No designs added yet.</p>';
 adminList.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>startEdit(b.dataset.edit));
 adminList.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removeDesign(b.dataset.delete));
}
function startEdit(id){const d=designs.find(x=>x.id===id);if(!d)return;editing=d;$("editId").value=id;$("designName").value=d.name;$("designCategory").value=d.category;$("designPrice").value=d.price;$("designDescription").value=d.description||"";$("formTitle").textContent="Edit design";$("saveBtn").textContent="Update design";$("cancelEdit").hidden=false;window.scrollTo({top:0,behavior:"smooth"})}
function resetForm(){$("designForm").reset();editing=null;$("editId").value="";$("formTitle").textContent="Add a design";$("saveBtn").textContent="Save design";$("cancelEdit").hidden=true;$("formMessage").textContent=""}
async function saveDesign(e){e.preventDefault();if(!currentUser)return;const file=$("designImage").files[0];if(file&&file.size>5*1024*1024){$("formMessage").textContent="Image must be 5 MB or smaller.";return}const data={name:$("designName").value.trim(),category:$("designCategory").value.trim(),price:Number($("designPrice").value),description:$("designDescription").value.trim()};
 try{if(file){const path=`designs/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const imageRef=ref(storage,path);await uploadBytes(imageRef,file);data.image=await getDownloadURL(imageRef);data.imagePath=path}
 if(editing){await updateDoc(doc(db,"designs",editing.id),data);toast("Design updated")}else{data.createdAt=serverTimestamp();await addDoc(collection(db,"designs"),data);toast("Design added")}
 resetForm();await loadDesigns();
 }catch(err){console.error(err);$("formMessage").textContent=err.message||"Could not save. Check Firebase configuration and rules."}}
async function removeDesign(id){const d=designs.find(x=>x.id===id);if(!d||!confirm(`Delete "${d.name}"?`))return;try{await deleteDoc(doc(db,"designs",id));if(d.imagePath){try{await deleteObject(ref(storage,d.imagePath))}catch(_){}}toast("Design deleted");await loadDesigns()}catch(e){console.error(e);toast("Delete failed. Check admin permissions.")}}
$("searchInput").addEventListener("input",render);$("categoryFilter").addEventListener("change",render);$("sortFilter").addEventListener("change",render);
$("adminOpen").onclick=()=>{$("adminDialog").showModal();$("loginMessage").textContent="";if(!configured)$("loginMessage").textContent="Setup required: add your Firebase web configuration in app.js first."};
$("detailClose").onclick=()=>$("detailDialog").close();$("cancelEdit").onclick=resetForm;$("designForm").onsubmit=saveDesign;
$("loginBtn").onclick=async()=>{if(!configured)return;$("loginMessage").textContent="";try{await signInWithEmailAndPassword(auth,$("adminEmail").value,$("adminPassword").value)}catch(e){$("loginMessage").textContent="Sign-in failed. Check email and password."}};
$("logoutBtn").onclick=()=>signOut(auth);
if(configured){onAuthStateChanged(auth,user=>{currentUser=user;$("loginPanel").hidden=!!user;$("dashboard").hidden=!user;if(user){$("adminIdentity").textContent=user.email;loadDesigns()}})}
$("year").textContent=new Date().getFullYear();
loadDesigns();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(console.warn));
