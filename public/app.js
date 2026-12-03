const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let token = localStorage.getItem("ecoToken") || "";
let currentUser = JSON.parse(localStorage.getItem("ecoUser") || "null");
let authMode = "login";
let dashTab = "overview";

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
function toast(msg) { const el=$("#toast"); el.textContent=msg; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2800); }
function openModal(id) { $("#"+id).classList.remove("hidden"); }
function closeModal(id) { $("#"+id).classList.add("hidden"); }
$$("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
["authModal","appModal"].forEach(id=>$("#"+id).addEventListener("click",e=>{if(e.target.id===id)closeModal(id)}));

function showAuth(mode) {
  authMode=mode; $("#authTitle").textContent=mode==="login"?"Welcome back":"Create your account";
  $("#authSub").textContent=mode==="login"?"Log in to manage your recycling journey.":"Join the circular movement. It starts with one device.";
  $("#nameWrap").classList.toggle("hidden",mode==="login");
  $("#authSubmit").textContent=mode==="login"?"Log in →":"Create account →";
  $("#authSwitch").innerHTML=mode==="login"?'New here? <button id="switchMode">Create an account</button>':'Already a member? <button id="switchMode">Log in</button>';
  $("#switchMode").onclick=()=>showAuth(mode==="login"?"register":"login");
  $("#authMessage").textContent=""; $("#authForm").reset(); openModal("authModal");
}
$("#loginOpen").onclick=()=>showAuth("login");
$("#signupOpen").onclick=()=>showAuth("register");
$("#heroBook").onclick=$("#ctaBook").onclick=()=>currentUser?openDashboard("new"):showAuth("register");
$("#authForm").addEventListener("submit",async e=>{
  e.preventDefault(); const fd=new FormData(e.target); const body=Object.fromEntries(fd.entries());
  try {
    const data=await api(`/auth/${authMode}`,{method:"POST",body:JSON.stringify(body)});
    token=data.token; currentUser=data.user; localStorage.setItem("ecoToken",token); localStorage.setItem("ecoUser",JSON.stringify(currentUser));
    closeModal("authModal"); updateNav(); toast("Welcome to EcoCycle, "+currentUser.name.split(" ")[0]+"!"); openDashboard(currentUser.role==="admin"?"overview":"overview");
  } catch(err){$("#authMessage").textContent=err.message;}
});
function updateNav(){ $("#loginOpen").textContent=currentUser?"Dashboard":"Log in"; $("#loginOpen").onclick=()=>currentUser?openDashboard():showAuth("login"); $("#signupOpen").textContent=currentUser?"Log out":"Get started"; $("#signupOpen").onclick=()=>currentUser?logout():showAuth("register"); }
function logout(){token="";currentUser=null;localStorage.removeItem("ecoToken");localStorage.removeItem("ecoUser");updateNav();closeModal("appModal");toast("You have been logged out");}
$("#menuBtn").onclick=()=> $("nav").style.display=$("nav").style.display==="flex"?"none":"flex";

async function openDashboard(tab="overview"){
  if(!currentUser){showAuth("login");return;} dashTab=tab; openModal("appModal"); await renderDashboard();
}
async function renderDashboard(){
  const host=$("#appContent");
  host.innerHTML=`<div class="eyebrow">YOUR ECOCYCLE SPACE</div><div class="dash-head"><div><h2>Hello, ${escapeHtml(currentUser.name.split(" ")[0])} 👋</h2><p class="form-intro">${currentUser.role==="admin"?"Manage collection requests and recycling operations.":"Keep your recycling journey moving."}</p></div><div class="dash-actions"><button class="btn btn-ghost" id="dashLogout">Log out</button>${currentUser.role==="user"?'<button class="btn btn-primary" id="newRequestBtn">+ New request</button>':""}</div></div><div id="dashBody"><div class="empty">Loading your dashboard…</div></div>`;
  $("#dashLogout").onclick=logout;
  if($("#newRequestBtn"))$("#newRequestBtn").onclick=()=>renderNewRequest();
  try{ if(currentUser.role==="admin") await renderAdmin(); else await renderUser(); }
  catch(e){$("#dashBody").innerHTML=`<div class="empty">${escapeHtml(e.message)}</div>`;}
}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function statusBadge(s){return `<span class="status ${s.replaceAll(" ","")}">${escapeHtml(s)}</span>`;}
async function renderUser(){
  const {requests}=await api("/requests/mine");
  const count=s=>requests.filter(r=>r.status===s).length;
  $("#dashBody").innerHTML=`<div class="mini-stats"><div class="mini-stat"><span>Total requests</span><b>${requests.length}</b></div><div class="mini-stat"><span>Pending</span><b>${count("Pending")}</b></div><div class="mini-stat"><span>Collected</span><b>${count("Collected")}</b></div><div class="mini-stat"><span>Recycled</span><b>${count("Recycled")}</b></div></div><div class="dash-tabs"><button class="active">My requests</button><button id="trackTab">Track a request</button></div><div id="userTable">${requests.length?`<div class="table-wrap"><table><thead><tr><th>Tracking ID</th><th>Device</th><th>Pickup date</th><th>Status</th></tr></thead><tbody>${requests.map(r=>`<tr><td><b>${escapeHtml(r.tracking_code)}</b></td><td>${escapeHtml(r.device_name)}</td><td>${escapeHtml(r.pickup_date)}</td><td>${statusBadge(r.status)}</td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No collection requests yet. Start by scheduling your first pickup.</div>'}</div>`;
  $("#trackTab").onclick=()=>{ $("#userTable").innerHTML=`<form id="trackForm"><label>Enter your tracking ID<input name="code" required placeholder="ECO-..."></label><button class="btn btn-primary full">Track request</button></form><div id="trackResult"></div>`; $("#trackForm").onsubmit=async e=>{e.preventDefault();try{const d=await api("/requests/track/"+encodeURIComponent(new FormData(e.target).get("code")));$("#trackResult").innerHTML=`<p>${escapeHtml(d.request.device_name)} · ${statusBadge(d.request.status)}</p><p class="form-intro">Pickup date: ${escapeHtml(d.request.pickup_date)}<br>${escapeHtml(d.request.admin_note||"No administrator update yet.")}</p>`;}catch(err){$("#trackResult").textContent=err.message;}};};
}
function renderNewRequest(){
  $("#dashBody").innerHTML=`<div class="dash-head"><div><h2>Schedule a collection</h2><p class="form-intro">Tell us about your e-waste and where it can be collected.</p></div><button class="btn btn-ghost" id="backDash">← Back</button></div><form id="requestForm"><div class="form-grid">
  <label>Category<select name="category" required><option value="">Select category</option><option>Mobile Phones</option><option>Computers & Laptops</option><option>Batteries</option><option>Cables & Chargers</option><option>Home Appliances</option><option>Other Electronics</option></select></label>
  <label>Device name<input name="device_name" required placeholder="e.g. Samsung phone"></label>
  <label>Quantity<input name="quantity" type="number" min="1" max="500" value="1" required></label>
  <label>Device condition<select name="condition" required><option value="">Choose condition</option><option>Working</option><option>Damaged</option><option>Not working</option><option>Unknown</option></select></label>
  <label class="wide">Pickup address<textarea name="address" rows="2" required placeholder="House / street / area"></textarea></label>
  <label>City<input name="city" required placeholder="Your city"></label><label>PIN code<input name="postal_code" pattern="[0-9]{6}" required placeholder="6-digit PIN code"></label>
  <label>Preferred pickup date<input name="pickup_date" type="date" min="${new Date().toISOString().slice(0,10)}" required></label>
  <label>Additional notes<input name="notes" placeholder="Optional details"></label></div><button class="btn btn-primary full">Submit collection request ↗</button></form>`;
  $("#backDash").onclick=renderUser;
  $("#requestForm").onsubmit=async e=>{e.preventDefault();const body=Object.fromEntries(new FormData(e.target).entries());body.quantity=Number(body.quantity);try{const d=await api("/requests",{method:"POST",body:JSON.stringify(body)});toast("Request submitted! ID: "+d.request.tracking_code);await renderUser();}catch(err){toast(err.message);}};
}
async function renderAdmin(){
  const [statsData,listData]=await Promise.all([api("/admin/stats"),api("/admin/requests")]);
  const s=statsData.stats;
  $("#dashBody").innerHTML=`<div class="mini-stats"><div class="mini-stat"><span>Total requests</span><b>${s.total}</b></div><div class="mini-stat"><span>Pending review</span><b>${s.pending}</b></div><div class="mini-stat"><span>Devices collected</span><b>${s.devices}</b></div><div class="mini-stat"><span>Recycled requests</span><b>${s.recycled}</b></div></div><div class="dash-head"><div><h2>Collection operations</h2><p class="form-intro">Review requests and update their journey.</p></div></div><div class="form-grid"><label>Search<input id="adminSearch" placeholder="Tracking ID, customer, device"></label><label>Filter by status<select id="statusFilter"><option>All</option>${["Pending","Approved","Pickup Scheduled","Collected","Recycled","Rejected"].map(x=>`<option>${x}</option>`).join("")}</select></label></div><div id="adminTable" class="table-wrap" style="margin-top:15px">${adminRows(listData.requests)}</div><div class="eyebrow" style="margin-top:25px">REQUESTS BY CATEGORY</div><div class="learn-grid" style="margin-top:12px">${statsData.byCategory.length?statsData.byCategory.map(c=>`<article><h3>${escapeHtml(c.category)}</h3><p>${c.count} request(s)</p></article>`).join(""):'<p class="form-intro">No category data yet.</p>'}</div>`;
  const reload=async()=>{const q=encodeURIComponent($("#adminSearch").value);const st=encodeURIComponent($("#statusFilter").value);const d=await api(`/admin/requests?q=${q}&status=${st}`);$("#adminTable").innerHTML=adminRows(d.requests);wireAdminActions();};
  $("#adminSearch").oninput=reload;$("#statusFilter").onchange=reload;wireAdminActions();
}
function adminRows(rows){if(!rows.length)return '<div class="empty">No matching requests found.</div>';return `<table><thead><tr><th>Tracking ID / Customer</th><th>Device</th><th>Pickup</th><th>Status</th><th>Update</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${escapeHtml(r.tracking_code)}</b><br><span class="admin-note">${escapeHtml(r.customer_name)} · ${escapeHtml(r.customer_email)}</span></td><td>${escapeHtml(r.device_name)} × ${r.quantity}</td><td>${escapeHtml(r.pickup_date)}<br>${escapeHtml(r.city)}</td><td>${statusBadge(r.status)}</td><td><select class="row-status" data-id="${r.id}">${["Pending","Approved","Pickup Scheduled","Collected","Recycled","Rejected"].map(s=>`<option ${r.status===s?"selected":""}>${s}</option>`).join("")}</select><input class="row-note" data-id="${r.id}" placeholder="Admin note" value="${escapeHtml(r.admin_note||"")}" style="margin-top:5px;min-width:110px"><button class="btn btn-primary save-status" data-id="${r.id}" style="padding:7px 9px;margin-top:5px">Save</button></td></tr>`).join("")}</tbody></table>`;}
function wireAdminActions(){$$(".save-status").forEach(b=>b.onclick=async()=>{const id=b.dataset.id;try{await api(`/admin/requests/${id}`,{method:"PATCH",body:JSON.stringify({status:$(`.row-status[data-id="${id}"]`).value,admin_note:$(`.row-note[data-id="${id}"]`).value})});toast("Request updated");await renderAdmin();}catch(e){toast(e.message);}});}
async function loadPublicStats(){try{const r=await fetch("/api/public/stats");if(!r.ok)return;const s=await r.json();$("#publicRequests").textContent=s.requests.toLocaleString();$("#publicDevices").textContent=s.devices.toLocaleString();$("#publicRecycled").textContent=s.recycled.toLocaleString();}catch{}}
updateNav();loadPublicStats();
