const stampNames = ["✦", "◈", "⟡", "❖"];
const stamp = (k) =>
  '<span class="stamp seal' + k + '">' + stampNames[k] + "</span>";
function renderGuild() {
  const n = earned(s),
    free = n - (s.marks || []).filter((k) => k != null).length;
  const hunt = s.hunt != null;
  $("#guild").innerHTML =
    btn(
      "hunt",
      hunt ? hunts[s.hunt][0] : availableHunts(s).length ? "Охота" : "Охота ✓",
      hunt ? "picked" : "",
    ) +
    btn(
      "forge",
      "Кузница" + (free ? " · +" + free : ""),
      free ? "available" : "",
    ) +
    btn("practice", "Полигон");
  $("#hunt").onclick = showHunts;
  $("#forge").onclick = () => forge();
  $("#practice").onclick = rangeTest;
  hint(
    $("#hunt"),
    hunt
      ? hunts[s.hunt][1]
      : "Усильте врага ради печати для кузницы и двух дополнительных монет.",
  );
  hint(
    $("#forge"),
    "Печати усиливают ячейки снаряжения. Можно переносить бесплатно.",
  );
  hint(
    $("#practice"),
    "Проверьте сборку за 15 секунд боя и сравните с предыдущей.",
  );
  s.marks?.forEach((k, i) => {
    if (k != null)
      $("#slots").children[i].insertAdjacentHTML("beforeend", stamp(k));
  });
}
function showHunts() {
  const list = availableHunts(s);
  modal(
    "Охота",
    `<section class="view act${chapterNo(s.round)}"><small>Глава ${roman[chapterNo(s.round) + 1]} · Раунд ${s.round}</small><strong>${foes[b.k]}</strong></section>` +
      (list.length
        ? "<p>На охоте у врага +20% здоровья и одно условие на выбор. За победу получите печать и ещё 2 монеты. При поражении потеряете одну жизнь, как обычно. За главу можно выполнить один заказ.</p>"
        : "<p>" +
          (s.round === 12
            ? "На финальном поединке заказов нет."
            : "Вы уже добыли печать этой главы.") +
          "</p>") +
      list
        .map(
          (k) =>
            `<button data-hunt="${k}" class="offer ${s.hunt === k ? "chosen" : ""}">${art(hunts[k][2])}<span><strong>${hunts[k][0]}</strong><small>${hunts[k][1]}</small></span></button>`,
        )
        .join("") +
      '<button data-hunt="-1">Обычный бой</button>',
  );
  for (const el of dialog.querySelectorAll("[data-hunt]"))
    el.onclick = () => {
      dialog.close();
      const id = +el.dataset.hunt;
      if (id < 0) delete s.hunt;
      else s.hunt = id;
      undo = null;
      draw();
    };
}
function forge(slot = s.slots.findIndex(Boolean)) {
  if (slot < 0) slot = 0;
  const n = earned(s),
    assigned = s.marks || [],
    left = n - assigned.filter((k) => k != null).length;
  modal(
    "Кузница",
    `<p>Печатей · ${n} из 3. ${n ? "Выберите ячейку и печать для неё. Перенос бесплатный." : "Победите на охоте, чтобы открыть первую печать."}</p>
 <div class="anvil">${s.slots.map((x, i) => `<button data-place="${i}" class="${i === slot ? "chosen" : ""}" aria-label="Ячейка ${i + 1}">${x ? art(x.id) : "+"}${assigned[i] != null ? stamp(assigned[i]) : ""}</button>`).join("")}</div>
 <p>Ячейка ${slot + 1} · ${s.slots[slot] ? items[s.slots[slot].id][0] : "свободна"}</p>
 ${seals
   .map(([title, text], k) => {
     const pos = assigned.indexOf(k);
     const status =
       pos === slot
         ? "Снять"
         : pos >= 0
           ? "Из ячейки " + (pos + 1)
           : left || assigned[slot] != null
             ? "Нанести"
             : "Нет печати";
     return `<button data-seal="${k}" class="offer ${pos === slot ? "chosen" : ""}" ${pos < 0 && !left && assigned[slot] == null ? "disabled" : ""}>${stamp(k)}<span><strong>${title}</strong><small>${text}</small></span><b>${status}</b></button>`;
   })
   .join("")}
 ${n ? '<button id="finishForge" class="gold">Готово</button>' : '<button id="findHunt" class="gold">К охоте</button>'}`,
  );
  for (const el of dialog.querySelectorAll("[data-place]"))
    el.onclick = () => forge(+el.dataset.place);
  for (const el of dialog.querySelectorAll("[data-seal]"))
    el.onclick = () => {
      const k = +el.dataset.seal;
      if (setSeal(s, slot, assigned[slot] === k ? -1 : k)) {
        undo = null;
        fx(850);
        draw();
        forge(slot);
      }
    };
  if (n) $("#finishForge").onclick = () => dialog.close();
  else $("#findHunt").onclick = showHunts;
}
let comparison;
function rangeTest() {
  const now = practice(s),
    was = comparison;
  const max = Math.max(1, now.total, was?.total || 0);
  function curve(data, color) {
    const pts = [0, ...data.points]
      .map((v, i) => [12 + i * 21, 104 - (v * 94) / max].join(","))
      .join(" ");
    return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="2.6"/>`;
  }
  function diff(a, b) {
    if (!was) return "";
    const n = a - (b || 0);
    return (
      '<small class="' +
      (n < 0 ? "minus" : "plus") +
      '">' +
      (n > 0 ? "+" : "") +
      n +
      "</small>"
    );
  }
  const chart = `<svg class="training" viewBox="0 0 340 125" aria-label="Суммарный урон по секундам"><path d="M12 10V104H327 M12 57H327 M117 10V104 M222 10V104" stroke="#ffffff22" fill="none"/>${was ? curve(was, "#8fb2d6") : ""}${curve(now, "#ffcb74")}<g fill="#ccd4d7" font-size="11"><text x="12" y="119">0</text><text x="114" y="119">5</text><text x="216" y="119">10</text><text x="309" y="119">15 с</text></g></svg>`;
  const metrics = [
    ["Урон", "total"],
    ["Огонь и яд", "dot"],
    ["Щит", "guard"],
    ["Блок", "absorbed"],
  ];
  const ids = new Set([...now.damage, ...(was?.damage || [])].map((x) => x.id));
  const value = (build, id) =>
    build?.damage.find((x) => x.id === id)?.value || 0;
  modal(
    "Полигон",
    `<p>15 секунд против манекена. У героя 120 здоровья. Манекен бьёт на 25 каждые 3,2 с. Жизни и золото не расходуются.</p>
 <div class="curves">Сейчас · ${now.total} ${was ? "<span>Эталон · " + was.total + "</span>" : ""}</div>${chart}
 <div class="metrics">${metrics.map(([label, key]) => "<div>" + label + "<strong>" + now[key] + "</strong>" + diff(now[key], was?.[key]) + "</div>").join("")}</div>
 <div class="sources"><small>Прямой урон</small>${[...ids]
   .sort((a, b) => value(now, b) - value(now, a))
   .map(
     (id) =>
       "<div>" +
       art(id) +
       items[id][0] +
       "<b>" +
       value(now, id) +
       "</b>" +
       diff(value(now, id), value(was, id)) +
       "</div>",
   )
   .join("")}</div>
 <button id="pin" class="gold">${was ? "Обновить эталон" : "Запомнить сборку"}</button><p>Смените предметы и откройте полигон снова. Сравнение действует до перезагрузки страницы.</p>`,
  );
  $("#pin").onclick = () => {
    comparison = now;
    dialog.close();
    toast("Сборка сохранена для сравнения");
  };
}
