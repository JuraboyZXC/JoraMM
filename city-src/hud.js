// Панель поверх города: цифры смены, кнопки мест, карточки
import * as THREE from 'three';
const NUM = n => Math.round(n || 0).toLocaleString('ru-RU');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `#makonCity{position:fixed;inset:0;z-index:99990;background:#05060f;font-family:Inter,-apple-system,"Segoe UI",Arial,sans-serif;color:#eaf1ff;overflow:hidden;-webkit-user-select:none;user-select:none}
#makonCity canvas{display:block;width:100%;height:100%;touch-action:none;outline:none}
#makonCity .ct{position:absolute;left:calc(16px + env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top));display:flex;gap:9px;align-items:stretch;flex-wrap:wrap;max-width:calc(100% - 210px);pointer-events:none}
#makonCity .cp{background:rgba(8,11,30,.66);border:1px solid rgba(120,170,255,.24);border-radius:14px;padding:9px 14px;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
#makonCity .cp small{display:block;font-size:11.5px;color:#9fb2df;font-weight:600;margin-bottom:2px}#makonCity .cp b{font-size:19px;font-weight:800;white-space:nowrap}
#makonCity button{font-family:inherit;cursor:pointer;color:#eaf1ff}
#makonCity .cx{position:absolute;right:calc(16px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));width:46px;height:46px;border-radius:14px;background:rgba(8,11,30,.72);border:1px solid rgba(255,43,189,.55);font-size:19px;font-weight:700}
#makonCity .cd{position:absolute;right:calc(72px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(8,11,30,.72)}#makonCity .cd button{width:38px;height:38px;border:0;border-radius:11px;background:transparent;font-size:18px}#makonCity .cd button.on{background:rgba(255,255,255,.22)}
@media(max-width:640px){#makonCity .cd{flex-direction:column;right:calc(16px + env(safe-area-inset-right));top:calc(68px + env(safe-area-inset-top))}}
#makonCity .cb{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;gap:8px;overflow-x:auto;padding:0 16px;scrollbar-width:none;justify-content:safe center}
#makonCity .cb::-webkit-scrollbar{display:none}
#makonCity .cb button{flex:0 0 auto;background:rgba(8,11,30,.74);border:1px solid rgba(120,170,255,.26);border-radius:13px;padding:11px 14px;font-size:14px;font-weight:700;white-space:nowrap}
#makonCity .cb button.on{border-color:var(--k,#19dfff);box-shadow:0 0 16px -3px var(--k,#19dfff);background:rgba(16,22,56,.92)}
#makonCity .cc{position:absolute;right:calc(16px + env(safe-area-inset-right));top:calc(74px + env(safe-area-inset-top));width:300px;background:rgba(8,11,30,.84);border:1px solid var(--k);box-shadow:0 0 34px -10px var(--k);border-radius:18px;padding:16px 18px;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);display:none;max-height:calc(100% - 170px);overflow:auto}
#makonCity .cc.on{display:block}#makonCity .cc h3{margin:0 0 5px;font-size:18px;font-weight:800;color:#fff}#makonCity .cc p{margin:0 0 10px;font-size:13.5px;line-height:1.45;color:#a9badf}
#makonCity .cr{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid rgba(140,170,255,.15);font-size:14.5px}#makonCity .cr b{white-space:nowrap}
#makonCity .cc button{width:100%;margin-top:11px;padding:11px;border-radius:12px;background:var(--k);border:0;color:#05060f;font-weight:800;font-size:14.5px}
#makonCity .cn{position:absolute;left:50%;top:20%;transform:translateX(-50%);padding:13px 24px;border-radius:16px;background:rgba(8,11,30,.86);border:1px solid #2dff9a;box-shadow:0 0 44px -8px #2dff9a;font-size:20px;font-weight:800;opacity:0;transition:opacity .35s;pointer-events:none;white-space:nowrap}#makonCity .cn.on{opacity:1}
@media(max-width:640px){#makonCity .ct{max-width:calc(100% - 80px)}#makonCity .cp{padding:7px 11px}#makonCity .cp b{font-size:16px}#makonCity .cc{left:12px;right:12px;top:auto;bottom:calc(74px + env(safe-area-inset-bottom));width:auto;max-height:42%}#makonCity .cb{justify-content:flex-start;padding:0 12px}}`;

export function hud(w, onClose, onStore) {
  const st = document.createElement('style'); st.textContent = CSS; w.root.appendChild(st);
  const el = (c, h) => { const d = document.createElement(c[0] === 'b' && c.startsWith('btn') ? 'button' : 'div'); d.className = c.replace('btn ', ''); if (h) d.innerHTML = h; w.root.appendChild(d); return d; };
  const top = el('ct'), x = el('btn cx', '✕'), bar = el('cb'), card = el('cc'), note = el('cn'); x.setAttribute('aria-label', 'Закрыть город'); x.onclick = onClose;
  let open = null;
  const order = ['server', 'hub', 'office', 'vault', 'laptops', 'service', 'tower', 'park'].concat(Object.keys(w.places).filter(k => k.startsWith('shop')));
  const all = document.createElement('button'); all.textContent = '🌆 Весь город'; all.onclick = () => { open = null; paint(); w.home(); }; bar.appendChild(all);
  const btn = {}; order.forEach(id => { const p = w.places[id], b = document.createElement('button'); b.textContent = p.icon + ' ' + p.name; b.style.setProperty('--k', '#' + p.color.toString(16).padStart(6, '0')); b.onclick = () => show(id); bar.appendChild(b); btn[id] = b; });
  const rows = L => L.map(r => '<div class="cr"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>').join('');
  const info = id => {
    const d = w.data, p = w.places[id];
    if (p.shop) { const s = (d.stores || []).find(q => q.name === p.shop) || { n: 0, r: 0, p: 0 }; return ['Каждую продажу робот-курьер относит на пункт отправки.', [['Продажи', s.n + ' шт'], ['Расход', NUM(s.r) + '$'], ['Приход', NUM(s.p) + '$'], ['Итог', NUM(s.r - s.p) + '$']]]; }
    return { server: ['Стоит за рекой. Фургоны привозят сюда продажи, отсюда они уходят в облако.', [['Продаж за смену', d.sales + ' шт'], ['На сумму', NUM(d.sum) + '$'], ['Облако', d.cloud ? 'подключено' : 'нет связи']]],
      office: ['Сотрудники следят за сменой на больших экранах.', (d.sellers || []).map(s => [s.name, s.n + ' шт']).concat((d.sellers || []).length ? [] : [['Продаж', 'пока нет']])],
      vault: ['Деньги смены под охраной роботов и лазеров.', [['Расход', NUM(d.r) + '$'], ['Приход', NUM(d.p) + '$'], ['Итог', NUM(d.total) + '$']]],
      laptops: ['Роботы собирают и отгружают ноутбуки.', [['Продано за смену', (d.laptops || 0) + ' шт']]],
      service: ['Здесь принимают и чинят телефоны.', [['Принято телефонов', (d.recv || 0) + ' шт'], ['Ремонт', (d.repair || 0) + ' шт']]],
      hub: ['Курьеры сдают сюда продажи, грузчик носит коробки в фургон, и фургон везёт их через мост на сервер.', [['Отправлено за смену', d.sales + ' шт']]],
      park: ['Место отдыха: пруд, лавочки и прогулки.', [['Ёлка, пруд и лавочки', 'открыто']]],
      tower: ['Связь с облаком и каналами оплаты.', (d.channels || []).map(c => [c.name, c.n + ' шт · ' + NUM(c.sum) + '$'])] }[id];
  };
  function paint() {
    Object.keys(btn).forEach(k => btn[k].classList.toggle('on', k === open)); card.classList.toggle('on', !!open); if (!open) return;
    const p = w.places[open], i = info(open), k = '#' + p.color.toString(16).padStart(6, '0'); card.style.setProperty('--k', k);
    card.innerHTML = '<h3>' + p.icon + ' ' + esc(p.name) + '</h3><p>' + i[0] + '</p>' + rows(i[1]) + (p.shop && onStore ? '<button type="button">Открыть накладную</button>' : '');
    const b = card.querySelector('button'); if (b) b.onclick = () => onStore(p.shop);
  }
  function show(id) { open = id; const p = w.places[id], c = new THREE.Vector3(...p.cam), l = new THREE.Vector3(...p.look); if (w.cam.aspect < 1) { c.sub(l).multiplyScalar(1.45).add(l); l.y -= 1.5; } paint(); btn[id].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); w.flyTo(c, l); }
  const refresh = () => { const d = w.data; top.innerHTML = [['Продажи', d.sales + ' шт'], ['Сумма', NUM(d.sum) + '$'], ['Итог', NUM(d.total) + '$']].map(q => '<div class="cp"><small>' + q[0] + '</small><b>' + q[1] + '</b></div>').join(''); if (open) paint(); };
  let nt = 0; w.newSale = n => { note.textContent = n > 1 ? '🎉 Новых продаж: ' + n : '🎉 Новая продажа!'; note.classList.add('on'); clearTimeout(nt); nt = setTimeout(() => note.classList.remove('on'), 3500); if (w.salute) w.salute(); };
  const tb = el('cd'), tm = { day: '☀️', dusk: '🌇', night: '🌙' }, nm = { day: 'День', dusk: 'Закат', night: 'Ночь' };
  const tp = () => { tb.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === w.time)); };
  Object.keys(tm).forEach(k => { const b = document.createElement('button'); b.textContent = tm[k]; b.dataset.k = k; b.title = nm[k]; b.setAttribute('aria-label', nm[k]); b.onclick = () => { w.setTime(k); tp(); }; tb.appendChild(b); }); tp();
  const sb = document.createElement('button'); sb.textContent = w.winter ? '🌿' : '❄️'; sb.title = w.winter ? 'Лето' : 'Зима'; sb.setAttribute('aria-label', sb.title); sb.onclick = w.season; tb.appendChild(sb);
  refresh(); return { show, refresh };
}
