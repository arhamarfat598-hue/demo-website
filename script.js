/* =========================
   Travel Demo — script.js
   Mocked demo frontend logic
   ========================= */

/* CONFIG */
const API_BASE = 'http://localhost:4000'; // optional local backend
let bookings = JSON.parse(localStorage.getItem('demo_bookings') || '[]');
let analytics = JSON.parse(localStorage.getItem('demo_analytics') || JSON.stringify({searches:0,bookings:0}));

/* UI helpers */
function acceptConsent(){ document.getElementById('consent').style.display='none'; localStorage.setItem('demo_consent','1'); }
function showSection(id){
  document.querySelectorAll('.section').forEach(s=>s.style.display='none');
  document.getElementById(id).style.display='block';
  if(id==='itinerary') renderTrips();
  window.scrollTo({top:0,behavior:'smooth'});
}
function openAuth(){ document.getElementById('authModal').style.display='flex'; document.getElementById('authModal').setAttribute('aria-hidden','false'); }
function closeAuth(){ document.getElementById('authModal').style.display='none'; document.getElementById('authModal').setAttribute('aria-hidden','true'); }
function switchTo(mode){
  document.getElementById('authMsg').innerText=''; document.getElementById('regMsg').innerText='';
  if(mode==='register'){ document.getElementById('loginForm').style.display='none'; document.getElementById('registerForm').style.display='block'; document.getElementById('authTitle').innerText='Create account'; }
  else{ document.getElementById('loginForm').style.display='block'; document.getElementById('registerForm').style.display='none'; document.getElementById('authTitle').innerText='Login'; }
}

/* Social login (simulated) */
function socialLogin(provider){
  alert('Simulated social login: ' + provider);
  const demoUser = {name: provider+' User', email: provider+'@demo.com'};
  setLoggedUser(demoUser, 'SOCIAL_TOKEN_'+provider.toUpperCase());
}

/* AUTH: login/register (tries backend, falls back to demo) */
async function doLogin(){
  const email = document.getElementById('loginEmail').value || 'demo@example.com';
  const password = document.getElementById('loginPassword').value || 'demo';
  try{
    const res = await fetch(API_BASE + '/api/auth/login', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({email,password})});
    const body = await res.json();
    if(res.ok && body.token){ setLoggedUser(body.user, body.token); document.getElementById('authMsg').innerText='Logged in'; closeAuth(); return; }
    document.getElementById('authMsg').innerText = body.error || 'Login failed';
  }catch(e){
    setLoggedUser({name:'Demo User', email}, 'DEMO_TOKEN');
    document.getElementById('authMsg').innerText = 'Backend unreachable — demo login';
    closeAuth();
  }
}
async function doRegister(){
  const name = document.getElementById('regName').value || 'Demo User';
  const email = document.getElementById('regEmail').value || 'demo@demo.com';
  const password = document.getElementById('regPassword').value || 'demo';
  try{
    const res = await fetch(API_BASE + '/api/auth/register', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({name,email,password})});
    const body = await res.json();
    if(res.ok && body.token){ setLoggedUser(body.user, body.token); document.getElementById('regMsg').innerText='Registered'; closeAuth(); return; }
    document.getElementById('regMsg').innerText = body.error || 'Registration failed';
  }catch(e){
    setLoggedUser({name,email}, 'DEMO_TOKEN');
    document.getElementById('regMsg').innerText='Backend unreachable — demo account created';
    closeAuth();
  }
}
function setLoggedUser(user, token){
  localStorage.setItem('demo_user', JSON.stringify(user));
  localStorage.setItem('demo_token', token);
  document.getElementById('loginBtn').innerText = user.name || user.email;
}

/* Forgot password (demo) */
function forgotPassword(){
  const email = prompt('Enter your email for password reset (demo):');
  if(email) alert('Password reset link (demo) sent to ' + email);
}

/* Tabs & trip type */
function setTab(t){
  document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
  document.querySelector('.tab[data-type="'+t+'"]').classList.add('active');
  document.getElementById('flightsPanel').style.display = (t==='flights') ? 'block' : 'none';
  document.getElementById('hotelsPanel').style.display = (t==='hotels') ? 'block' : 'none';
  document.getElementById('carsPanel').style.display = (t==='cars') ? 'block' : 'none';
}
function onTripTypeChange(){
  const type = document.getElementById('tripType').value;
  if(type==='round'){ document.getElementById('date1').style.display='inline-block'; } else document.getElementById('date1').style.display='none';
  if(type==='multi') alert('Multi-city demo: add more legs manually (this demo keeps it simple).');
}

/* Simple mock autocomplete (UI placeholder) */
function mockAutocomplete(input){ /* placeholder for real Google Places */ }

/* SEARCH FLIGHTS: try backend, else fallback to mock */
async function searchFlights(){
  analytics.searches++;
  saveAnalytics();
  const from = document.getElementById('from0').value || 'DEL';
  const to = document.getElementById('to0').value || 'BOM';
  const date = document.getElementById('date0').value || '2025-12-10';
  const maxPrice = document.getElementById('maxPrice').value;
  const airline = document.getElementById('airlineFilter').value;
  const stops = document.getElementById('stopsFilter').value;

  const resultsEl = document.getElementById('flightResults');
  resultsEl.innerHTML = '<div class="muted">Searching flights…</div>';

  try{
    const params = new URLSearchParams({from,to,journeyDate:date,maxPrice,stops,airline}).toString();
    const res = await fetch(API_BASE + '/api/search/flights?' + params);
    if(!res.ok) throw new Error('API error');
    const body = await res.json();
    const items = body.results || body.data || [];
    if(!items || items.length===0) throw new Error('no results');
    renderFlightResults(items);
  }catch(e){
    // fallback mock
    const mock = [
      { id:'m1', airline:'IndiGo', flightNo:'6E-123', from, to, departure:date+'T06:30', arrival:date+'T08:45', duration:'2h 15m', stops:0, price: 3200 + Math.floor(Math.random()*800), baggage:'15kg', fareRules:'Non-refund, change fee ₹1500' },
      { id:'m2', airline:'Air India', flightNo:'AI-456', from, to, departure:date+'T09:00', arrival:date+'T11:05', duration:'2h 05m', stops:1, price: 4200 + Math.floor(Math.random()*500), baggage:'20kg', fareRules:'Refundable with fee' }
    ];
    renderFlightResults(mock, true);
  }
}

/* Render flight results */
function renderFlightResults(items, isMock=false){
  const resultsEl = document.getElementById('flightResults'); resultsEl.innerHTML = '';
  items.forEach(f=>{
    const div = document.createElement('div'); div.className='flight';
    const dep = (f.departure||'').split('T')[1] || '';
    const arr = (f.arrival||'').split('T')[1] || '';
    const price = (f.price && f.price.total) ? f.price.total : (f.price || (f.fare && f.fare.total) || '—');
    div.innerHTML = `<div>
      <div><strong>${escapeHtml(f.airline || 'Airline')} ${escapeHtml(f.flightNo || '')}</strong></div>
      <div class="muted">${dep} → ${arr} • ${escapeHtml(f.duration||'')} • ${f.stops||0} stop(s)</div>
      <div class="muted">Baggage: ${escapeHtml(f.baggage||'—')}</div>
      <div class="muted">Fare rules: ${escapeHtml(f.fareRules || 'Standard rules apply')}</div>
    </div>
    <div style="text-align:right">
      <div><strong>₹${price}</strong></div>
      <div style="margin-top:8px"><button class="btn" onclick='openBooking(${JSON.stringify({type:'flight',item:f}).replace(/'/g,"\\'")})'>Book</button></div>
    </div>`;
    resultsEl.appendChild(div);
  });
  if(isMock){ const note = document.createElement('div'); note.className='muted'; note.style.marginTop='8px'; note.innerText = 'Mock results (backend not reachable).'; resultsEl.appendChild(note); }
}

/* HOTELS */
async function searchHotels(){
  const dest = document.getElementById('hotelDest').value || 'Mumbai';
  const from = document.getElementById('hotelFrom').value;
  const to = document.getElementById('hotelTo').value;
  const stars = document.getElementById('hotelStars').value;
  const resultsEl = document.getElementById('hotelResults'); resultsEl.innerHTML = '<div class="muted">Searching hotels…</div>';
  try{
    const res = await fetch(API_BASE + '/api/search/hotels?destination='+encodeURIComponent(dest));
    if(!res.ok) throw new Error('api error');
    const body = await res.json();
    const items = body.results || [];
    if(!items.length) throw new Error('no results');
    renderHotels(items);
  }catch(e){
    const mock = [
      {id:'h1',name:'Demo Hotel Mumbai',stars:4,price:4800,amenities:['Breakfast','Wifi'],images:[]},
      {id:'h2',name:'Budget Stay',stars:3,price:2500,amenities:['Wifi'],images:[]}
    ];
    renderHotels(mock,true);
  }
}
function renderHotels(items, isMock=false){
  const el = document.getElementById('hotelResults'); el.innerHTML='';
  items.forEach(h=>{
    const d = document.createElement('div'); d.className='hotel';
    d.innerHTML = `<div>
      <div style="font-weight:600">${escapeHtml(h.name)} <span class="muted">${h.stars||''}★</span></div>
      <div class="muted">Amenities: ${ (h.amenities||[]).join(', ') }</div>
      <div class="muted">Price: ₹${h.price||'—'}</div>
      <div style="margin-top:8px"><button class="btn" onclick='openBooking(${JSON.stringify({type:'hotel',item:h}).replace(/'/g,"\\'")})'>Book</button></div>
    </div><div><img src="" alt="hotel image" style="width:100%;height:70px;background:#f1f5f9;border-radius:6px"></div>`;
    el.appendChild(d);
  });
  if(isMock){ const note=document.createElement('div');note.className='muted';note.innerText='Mock hotels';el.appendChild(note); }
}

/* CARS */
async function searchCars(){
  const city = document.getElementById('carCity').value || 'Mumbai';
  const resultsEl=document.getElementById('carResults'); resultsEl.innerHTML='<div class="muted">Searching cars…</div>';
  try{
    const res = await fetch(API_BASE + '/api/search/cars?city='+encodeURIComponent(city));
    if(!res.ok) throw new Error('api error');
    const body = await res.json();
    const items = body.results || [];
    renderCars(items);
  }catch(e){
    const mock = [{id:'c1',company:'ZoomCar',model:'Sedan',pricePerDay:1500,seats:4},{id:'c2',company:'Hertz',model:'SUV',pricePerDay:3200,seats:5}];
    renderCars(mock,true);
  }
}
function renderCars(items, isMock=false){
  const el=document.getElementById('carResults'); el.innerHTML='';
  items.forEach(c=>{
    const div=document.createElement('div'); div.className='flight';
    div.innerHTML=`<div><strong>${escapeHtml(c.company)} ${escapeHtml(c.model)}</strong><div class="muted">Seats: ${c.seats||4}</div></div>
    <div style="text-align:right"><div>₹${c.pricePerDay||c.price||'—'}</div><div style="margin-top:8px"><button class="btn" onclick='openBooking(${JSON.stringify({type:'car',item:c}).replace(/'/g,"\\'")})'>Book</button></div></div>`;
    el.appendChild(div);
  });
  if(isMock){ const note=document.createElement('div');note.className='muted';note.innerText='Mock cars';el.appendChild(note); }
}

/* BOOKING flow */
let currentBooking = null;
function openBooking(obj){ currentBooking = obj; document.getElementById('bookingDetails').innerText = JSON.stringify(obj,null,2); document.getElementById('bookingMsg').innerText=''; document.getElementById('bookingModal').style.display='flex'; }
function closeBooking(){ document.getElementById('bookingModal').style.display='none'; }

async function confirmBooking(){
  const promo = document.getElementById('promoCode').value || '';
  // determine price
  let price = (currentBooking.item && (currentBooking.item.price || currentBooking.item.pricePerDay)) || currentBooking.price || 3500;
  if(promo === 'TRY10'){ price = Math.round(price * 0.9); }
  // attempt backend booking
  try{
    const token = localStorage.getItem('demo_token') || '';
    const res = await fetch(API_BASE + '/api/booking/create', { method:'POST', headers:{'content-type':'application/json','authorization': token}, body: JSON.stringify({ type: currentBooking.type || 'flight', details: currentBooking.item || currentBooking, payment:{method:'mock',amount:price} })});
    const body = await res.json();
    if(res.ok && body.booking){ bookings.unshift(body.booking); localStorage.setItem('demo_bookings', JSON.stringify(bookings)); document.getElementById('bookingMsg').innerText='Booking confirmed: ' + body.booking.pnr; analytics.bookings++; saveAnalytics(); closeBooking(); return; }
  }catch(e){
    // fallback mock booking
  }
  const pnr = 'PNR' + Math.random().toString(36).substring(2,8).toUpperCase();
  const booking = { id: 'bk_'+Date.now(), pnr, type: currentBooking.type || 'flight', details: currentBooking.item || currentBooking, payment:{method:'mock',amount:price}, status:'CONFIRMED', createdAt: new Date().toISOString() };
  bookings.unshift(booking); localStorage.setItem('demo_bookings', JSON.stringify(bookings));
  document.getElementById('bookingMsg').innerText = 'Booking confirmed (demo): ' + pnr + ' — invoice ready.';
  analytics.bookings++; saveAnalytics();
  setTimeout(()=>{ closeBooking(); renderTrips(); }, 900);
}

/* Itinerary & Invoice */
function renderTrips(){
  const el = document.getElementById('myTrips'); el.innerHTML='';
  if(!bookings || bookings.length===0){ el.innerHTML='<div class="muted">No trips yet</div>'; return; }
  bookings.forEach(b=>{
    const d = document.createElement('div'); d.className='card';
    d.innerHTML = `<div style="display:flex;justify-content:space-between;"><div><strong>${escapeHtml(b.type||'TRIP')}</strong> • ${escapeHtml(b.pnr)}</div><div>${new Date(b.createdAt).toLocaleString()}</div></div>
    <div class="muted" style="margin-top:8px">Details: ${escapeHtml(JSON.stringify(b.details).slice(0,120))}...</div>
    <div style="margin-top:8px"><button class="btn" onclick='downloadInvoice("${b.pnr}")'>Download Invoice</button></div>`;
    el.appendChild(d);
  });
}
function downloadInvoice(pnr){
  const booking = bookings.find(b=>b.pnr===pnr);
  if(!booking) return alert('Booking not found');
  const content = `Invoice\nPNR: ${booking.pnr}\nType: ${booking.type}\nAmount: ₹${booking.payment.amount}\nDate: ${new Date(booking.createdAt).toLocaleString()}\n\nThank you for using Travel Demo.`;
  const blob = new Blob([content], {type:'text/plain'}); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `invoice-${pnr}.txt`; a.click(); URL.revokeObjectURL(url);
}

/* CHAT: simple auto-reply */
function sendChat(){
  const q = document.getElementById('chatInput').value; if(!q) return;
  const log = document.getElementById('chatLog'); const userMsg = document.createElement('div'); userMsg.innerHTML=`<div style="font-weight:600">You:</div><div class="muted">${escapeHtml(q)}</div>`; log.appendChild(userMsg);
  setTimeout(()=>{ const bot = document.createElement('div'); bot.innerHTML=`<div style="font-weight:600">Support:</div><div class="muted">${escapeHtml(autoReply(q))}</div>`; log.appendChild(bot); log.scrollTop = log.scrollHeight; document.getElementById('chatInput').value=''; },600);
}
function autoReply(q){
  q = q.toLowerCase();
  if(q.includes('refund')) return 'Refunds: demo policy — please contact support@demo.com';
  if(q.includes('pnr') || q.includes('booking')) return 'Share your PNR and we will check (demo).';
  if(q.includes('cancel')) return 'Cancellation: demo policy — refunds subject to fare rules.';
  return 'Thanks — support will contact you shortly (demo).';
}

/* Analytics & storage */
function saveAnalytics(){ localStorage.setItem('demo_analytics', JSON.stringify(analytics)); }
function escapeHtml(str){ if(typeof str !== 'string') return str; return str.replace(/[&<>"']/g, function(m){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]); }); }

/* INITIALIZE (on load) */
(function init(){
  if(localStorage.getItem('demo_consent')) document.getElementById('consent').style.display='none';
  showSection('search');
  bookings = JSON.parse(localStorage.getItem('demo_bookings') || '[]');
  analytics = JSON.parse(localStorage.getItem('demo_analytics') || JSON.stringify({searches:0,bookings:0}));
  if(localStorage.getItem('demo_user')){ const u = JSON.parse(localStorage.getItem('demo_user')); document.getElementById('loginBtn').innerText = u.name || u.email; }
})();
