const qs=(s,r=document)=>r.querySelector(s);const qsa=(s,r=document)=>[...r.querySelectorAll(s)];
let tickets=JSON.parse(localStorage.getItem('nacco_mr_tickets')||'[]');let currentId=null;
const TICKET_STATUSES=[
  'Ticket accepted, reaching out to Hospital',
  'DECLINE',
  'Scheduling site visit with hospital (pre-quote)',
  'Contractor working on Quote',
  'NTE - work is within NTE limit, scheduling work',
  'NTE - PO Increase needed',
  'Quote submitted to VCA - Pending Quote Approval',
  'QUOTE APPROVED -Scheduling work',
  'Work in Progress',
  'Complete - pending PO',
  'Complete - pending invoice',
  'Complete - pending invoice - within NTE limit',
  'Complete - pending invoice - above NTE limit',
  'Complete - no cost',
  'Complete - warranty',
  'Cancelled'
];
function populateStatusSelects(){
  let options='<option value="">All ticket statuses</option>'+TICKET_STATUSES.map(x=>`<option>${escapeHtml(x)}</option>`).join('');
  qs('#statusFilter').innerHTML=options;
  qs('#ticketStatusSelect').innerHTML=TICKET_STATUSES.map(x=>`<option>${escapeHtml(x)}</option>`).join('');
}

function saveAll(){localStorage.setItem('nacco_mr_tickets',JSON.stringify(tickets));renderTickets();}
function ticketSummary(t){return `${t.mrNumber||'No MR #'} ${t.locationName||''} ${t.city||''} ${t.ticketStatus||''} ${t.internalStatus||''} ${t.subName||''}`.toLowerCase()}
function renderTickets(){
  let f=qs('#globalSearch').value.toLowerCase(), st=qs('#statusFilter').value;
  let list=qs('#ticketList');
  tickets.forEach(t=>{ if(!t.ticketStatus) t.ticketStatus=t.internalStatus||'Ticket accepted, reaching out to Hospital'; });
  let shown=tickets.filter(t=>(!f||ticketSummary(t).includes(f))&&(!st||t.ticketStatus===st));
  qs('#ticketCount').textContent=`${shown.length} ticket${shown.length!==1?'s':''}`;
  if(!shown.length){list.innerHTML='<p class="muted">No tickets yet. Click + New MR Ticket.</p>';return;}
  let groups=TICKET_STATUSES.map(status=>({status,items:shown.filter(t=>t.ticketStatus===status)})).filter(g=>g.items.length);
  list.innerHTML=groups.map(g=>`<section class="statusColumn"><div class="statusColumnHead"><strong>${escapeHtml(g.status)}</strong><span>${g.items.length}</span></div><div class="statusCards">${g.items.map(t=>`<div class="ticketCard" data-id="${t.id}"><div><span class="pill">${escapeHtml(t.mrNumber||'MR Needed')}</span><div class="muted">${escapeHtml(t.naccoWo||'No NACCO WO')}</div></div><div><strong>${escapeHtml(t.locationName||'Hospital not selected')}</strong><div class="muted">${escapeHtml([t.city,t.state].filter(Boolean).join(', '))} ${escapeHtml(t.description||'')}</div></div><div><span class="pill">${escapeHtml(t.ticketStatus||'No Status')}</span><div class="muted">${escapeHtml(t.scheduledDate||'Not scheduled')}</div></div></div>`).join('')}</div></section>`).join('');
  qsa('.ticketCard').forEach(el=>el.onclick=()=>openTicket(el.dataset.id));
}
function escapeHtml(s){return String(s||'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));}
function formData(){let d={};new FormData(qs('#ticketForm')).forEach((v,k)=>{if(k!=='files')d[k]=v});return d}
function fillForm(t={}){qsa('#ticketForm [name]').forEach(el=>{if(el.type!=='file')el.value=t[el.name]||''});qs('#floatTitle').textContent=t.mrNumber?`MR Ticket | ${t.mrNumber}`:'New MR Ticket';}
function openTicket(id){currentId=id;let t=tickets.find(x=>x.id===id)||{};fillForm(t);qs('#floatingTicket').classList.remove('hidden');}
function hospitalCard(h, small=false){return `<div class="hospitalItem" data-hn="${h.hospitalNumber}"><strong>${escapeHtml(h.operatingName)}</strong><div class="muted">#${escapeHtml(h.hospitalNumber)} • ${escapeHtml(h.shortName)} • ${escapeHtml(h.city)}, ${escapeHtml(h.state)} • HM: ${escapeHtml(h.hm||'')}</div></div>`}
function searchHospitals(term){term=(term||'').toLowerCase();return HOSPITALS.filter(h=>JSON.stringify(h).toLowerCase().includes(term)).slice(0,25)}
function renderHospitalSearch(){let arr=searchHospitals(qs('#hospitalSearch').value);qs('#hospitalResults').innerHTML=arr.map(hospitalCard).join('');qsa('#hospitalResults .hospitalItem').forEach(el=>el.onclick=()=>{let h=HOSPITALS.find(x=>x.hospitalNumber===el.dataset.hn);openHospitalTicket(h);});}
function fillHospital(h){let map={hospitalNumber:h.hospitalNumber,shortName:h.shortName,locationName:h.operatingName,address:h.address,city:h.city,state:h.state,zip:h.postalCode,hm:h.hm,phone:h.phone};Object.entries(map).forEach(([k,v])=>{let el=qs(`[name="${k}"]`); if(el)el.value=v||'';});}
function openHospitalTicket(h){qs('#newTicketBtn').click();fillHospital(h)}
function renderTicketHospitalMatches(){let input=qs('#ticketHospitalSearch');let arr=searchHospitals(input.value);qs('#ticketHospitalMatches').innerHTML=input.value?arr.slice(0,8).map(hospitalCard).join(''):'';qsa('#ticketHospitalMatches .hospitalItem').forEach(el=>el.onclick=()=>{let h=HOSPITALS.find(x=>x.hospitalNumber===el.dataset.hn);fillHospital(h);qs('#ticketHospitalMatches').innerHTML='';input.value='';});}
qs('#newTicketBtn').onclick=()=>{currentId=null;fillForm({ticketStatus:'Ticket accepted, reaching out to Hospital',internalStatus:'New',clientStatus:'Not Updated',financeStatus:'Sub Billing Needed',attachmentStatus:'Missing'});qs('#floatingTicket').classList.remove('hidden');};
qs('#closeBtn').onclick=()=>qs('#floatingTicket').classList.add('hidden');qs('#minBtn').onclick=()=>qs('#ticketForm').classList.toggle('hidden');
qs('#ticketForm').onsubmit=e=>{e.preventDefault();let d=formData();if(currentId){Object.assign(tickets.find(t=>t.id===currentId),d);}else{d.id=crypto.randomUUID();tickets.unshift(d);currentId=d.id;}saveAll();fillForm(tickets.find(t=>t.id===currentId));alert('Ticket saved.');};
qs('#deleteTicket').onclick=()=>{if(!currentId)return; if(confirm('Delete this ticket?')){tickets=tickets.filter(t=>t.id!==currentId);currentId=null;saveAll();qs('#floatingTicket').classList.add('hidden');}};
qs('#exportBtn').onclick=()=>{let blob=new Blob([JSON.stringify(tickets,null,2)],{type:'application/json'});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nacco-mr-tickets.json';a.click();};
qs('#globalSearch').oninput=renderTickets;qs('#statusFilter').onchange=renderTickets;qs('#hospitalSearch').oninput=renderHospitalSearch;qs('#ticketHospitalSearch').oninput=renderTicketHospitalMatches;
(function drag(){let box=qs('#floatingTicket'), handle=qs('#dragHandle');let offX=0,offY=0,down=false;handle.addEventListener('mousedown',e=>{down=true;offX=e.clientX-box.offsetLeft;offY=e.clientY-box.offsetTop;document.body.style.userSelect='none'});document.addEventListener('mousemove',e=>{if(!down)return;box.style.left=Math.max(0,e.clientX-offX)+'px';box.style.top=Math.max(0,e.clientY-offY)+'px'});document.addEventListener('mouseup',()=>{down=false;document.body.style.userSelect=''});})();
populateStatusSelects();renderTickets();renderHospitalSearch();