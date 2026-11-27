'use strict';

const LIMIT = 283;
const GOAL = LIMIT * (LIMIT + 1) / 2;
const STORAGE_KEY = 'cofrinho-digital-v1';
const THEME_KEY = 'cofrinho-theme-v1';
const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
let deposits = loadDeposits();
let selected = null;
let toastTimer;

function warnStorage() {
  $('storage-warning').hidden = false;
  $('storage-warning').textContent = 'Não foi possível acessar o armazenamento local. Confira as permissões do navegador.';
}

function loadDeposits() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Dados inválidos');
    return Object.fromEntries(Object.entries(raw).filter(([key, item]) => {
      const n = Number(key);
      return String(n) === key && Number.isInteger(n) && n >= 1 && n <= LIMIT && item && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && typeof item.note === 'string';
    }));
  } catch { warnStorage(); return {}; }
}

function persist(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    deposits = next;
    return true;
  } catch { warnStorage(); alert('Não foi possível salvar. Nenhum depósito foi alterado.'); return false; }
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDate(date) { return date.split('-').reverse().join('/'); }

function renderDashboard() {
  const entries = Object.entries(deposits);
  const total = entries.reduce((sum, [key]) => sum + Number(key), 0);
  const percent = total / GOAL * 100;
  $('saved').textContent = money(total);
  $('remaining').textContent = money(GOAL-total);
  $('goal').textContent = `Meta: ${money(GOAL)}`;
  $('count').textContent = `${entries.length} / ${LIMIT}`;
  $('percent').textContent = `${percent.toLocaleString('pt-BR', {maximumFractionDigits:2})}%`;
  $('progress').max = GOAL;
  $('progress').value = total;
  $('encouragement').textContent = entries.length === LIMIT ? 'Parabéns! Você completou o desafio!' : entries.length ? 'Continue assim. Cada depósito conta!' : 'O primeiro passo vale muito!';
  $('history-count').textContent = `${entries.length} registrados`;
  $('empty').hidden = entries.length > 0;
  $('history').replaceChildren();
  entries.sort((a,b) => b[1].date.localeCompare(a[1].date) || (b[1].updatedAt || 0)-(a[1].updatedAt || 0));
  for (const [key, item] of entries.slice(0,5)) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'history-item';
    const details = document.createElement('span');
    const title = document.createElement('b'); title.textContent = `Depósito #${key}`;
    const subtitle = document.createElement('small'); subtitle.textContent = `${formatDate(item.date)}${item.note ? ' · '+item.note : ''}`;
    const value = document.createElement('strong'); value.textContent = money(Number(key));
    details.append(title, subtitle); button.append(details,value); li.append(button);
    button.addEventListener('click', () => openDeposit(Number(key)));
    $('history').append(li);
  }
}

function renderGrid() {
  const filter = $('filter').value;
  const fragment = document.createDocumentFragment();
  for (let n=1; n<=LIMIT; n++) {
    const paid = Object.hasOwn(deposits,n);
    if ((filter==='paid' && !paid) || (filter==='pending' && paid)) continue;
    const cell = document.createElement('button');
    cell.type='button'; cell.className=`deposit-cell${paid?' paid':''}`;
    cell.textContent = paid ? `✓ ${n}` : n;
    cell.setAttribute('aria-label', `${money(n)} — ${paid?'depositado, editar':'pendente, registrar'}`);
    cell.addEventListener('click', () => openDeposit(n));
    fragment.append(cell);
  }
  if (!fragment.childNodes.length) {
    const p=document.createElement('p'); p.className='muted'; p.textContent='Nenhum depósito nesta categoria.'; fragment.append(p);
  }
  $('deposit-grid').replaceChildren(fragment);
  $('grid-summary').textContent = `${Object.keys(deposits).length} de ${LIMIT} depósitos concluídos. Escolha qualquer valor.`;
}

function openDeposit(n) {
  selected=n;
  const item=deposits[n];
  $('deposit-title').textContent=item?'Editar depósito':'Registrar depósito';
  $('deposit-value').textContent=money(n);
  $('date').max=today();
  $('date').value=item?item.date:today();
  $('note').value=item?item.note:'';
  $('save-deposit').textContent=item?'Salvar alterações':'Confirmar depósito';
  $('remove-deposit').hidden=!item;
  $('deposit-dialog').showModal();
}

function refresh() { renderDashboard(); renderGrid(); }
function notify(message) {
  clearTimeout(toastTimer); $('toast').textContent=message; $('toast').hidden=false;
  toastTimer=setTimeout(()=>{$('toast').hidden=true;},2800);
}

$('deposit-form').addEventListener('submit', event => {
  event.preventDefault();
  if (selected===null || !$('deposit-form').reportValidity()) return;
  const next={...deposits,[selected]:{date:$('date').value,note:$('note').value.trim(),updatedAt:Date.now()}};
  if (!persist(next)) return;
  $('deposit-dialog').close(); refresh(); notify('Depósito salvo!');
});

$('remove-deposit').addEventListener('click',()=>{
  if (selected===null || !Object.hasOwn(deposits,selected)) return;
  $('delete-value').textContent=money(selected);
  $('delete-dialog').showModal();
});

$('confirm-delete').addEventListener('click',()=>{
  if (selected===null || !Object.hasOwn(deposits,selected)) return;
  const next={...deposits}; delete next[selected];
  if (!persist(next)) return;
  $('delete-dialog').close();
  $('deposit-dialog').close(); refresh(); notify('Depósito excluído.');
});

$('open-grid').addEventListener('click',()=>{renderGrid(); $('grid-dialog').showModal();});
$('filter').addEventListener('change',renderGrid);
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',() => $(button.dataset.close).close()));
$('deposit-dialog').addEventListener('close',()=>{selected=null;});

function applyTheme(theme) {
  document.documentElement.dataset.theme=theme;
  $('theme').textContent=theme==='dark'?'☀':'☾';
  $('theme').setAttribute('aria-label',theme==='dark'?'Ativar tema claro':'Ativar tema escuro');
}
let theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
try { const saved=localStorage.getItem(THEME_KEY); if (saved==='light'||saved==='dark') theme=saved; } catch { warnStorage(); }
applyTheme(theme);
$('theme').addEventListener('click',()=>{
  theme=theme==='dark'?'light':'dark'; applyTheme(theme);
  try {localStorage.setItem(THEME_KEY,theme);} catch {warnStorage();}
});
refresh();
