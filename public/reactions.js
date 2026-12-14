// Local coordinates share the same clock and anchors as rune casts.
function gearColor(id) {
  if (id >= 96) return stones[(id - 96) >> 1];
  if (id >= 80)
    return [
      "#ff8345",
      "#89daff",
      "#a8eb67",
      "#c099ff",
      "#a0faff",
      "#ffe193",
      "#ffa48a",
      "#ceaaff",
    ][(id - 80) >> 1];
  if (id >= 64)
    return [
      "#ffcb72",
      "#a7eaff",
      "#ff773a",
      "#ff967f",
      "#91eee4",
      "#ffe7a2",
      "#ffb660",
      "#a2ed68",
      "#bc9aff",
      "#fff1ab",
      "#80dfff",
      "#fff3ad",
      "#ffcc57",
      "#ffae55",
      "#ff6038",
      "#97ffee",
    ][id - 64];
  return [
    "#a7cbff",
    "#afffff",
    "#ffca74",
    "#8cebaa",
    "#ffc474",
    "#9bcaff",
    "#ff9252",
    "#72edfa",
    "#dabcff",
    "#fac586",
    "#f7e7af",
    "#9ae9ff",
    "#a4ffb5",
    "#ffb276",
    "#c3fffb",
    "#e5f2ff",
  ][id - 48];
}
function drawGear({
  id,
  c,
  t,
  p,
  q,
  origin,
  ray,
  light,
  path,
  points,
  ring,
  gem,
  star,
  burst,
  tint,
  white,
}) {
  const { sin, cos, PI } = Math,
    T = 2 * PI,
    A = t * T,
    R = 36 + 10 * q;
  const pair = (fn) => {
    for (const d of [-1, 1]) fn(d);
  };
  function spoke(n, angle, fn) {
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate(angle + (T * i) / n);
      fn(i);
      c.restore();
    }
  }
  function arc(x, y, r, a, s, ratio = 1, width = 2) {
    ray(
      points(18, (u) => [
        x + r * cos(a + s * u),
        y + r * ratio * sin(a + s * u),
      ]),
      width,
    );
  }
  function wings(y, span) {
    pair((d) => {
      for (let j = 0; j < 6; j++)
        gem(
          d * (18 + j * 6),
          y - j * 4 + sin(A) * j,
          d * (-0.26 - j * 0.12),
          span - j * 1.6,
          3.5,
          tint,
          1 - j * 0.07,
        );
    });
  }
  function guard(n) {
    const r = 23 + 20 * p + q * 10;
    spoke(n, 0.3 * sin(A), () => {
      const a = PI / n;
      ray(
        [
          [r * cos(a), -r * sin(a)],
          [r + 5, 0],
          [r * cos(a), r * sin(a)],
        ],
        2,
      );
      gem(r + 5, 0, 0, 7, 2);
    });
  }
  function feather(x, y, a) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    ray(
      [
        [-32, 0],
        [21, 0],
      ],
      1.3,
    );
    pair((d) => {
      for (let j = 0; j < 7; j++)
        gem(-14 + j * 5, d * 5, d * 0.65, 10 - j * 0.6, 2);
    });
    c.restore();
  }
  function crown(y) {
    const z = y - 14 * (1 - p);
    for (let i = -2; i <= 2; i++)
      gem(
        i * 13,
        z + Math.abs(i) * 3,
        1.57 + i * -0.18,
        16 - 3 * Math.abs(i),
        4,
      );
    arc(0, z, 33, 0.1, 2.94, 0.37);
    star(0, z - 14, 10);
  }
  function eye() {
    pair((d) => arc(0, 0, 39, 0, d * PI, 0.35 + 0.13 * sin(A)));
    ring(0, 0, 14);
    gem(0, 0, 1.57, 13, 4);
    light(0, 0, 26, 0.55);
  }
  function dial() {
    ring(0, 0, R);
    spoke(12, 0, (i) => gem(R, 0, 0, i % 3 ? 3 : 6, 1.5));
    ray(
      [
        [0, -19],
        [0, 0],
        [30 * cos(A), 30 * sin(A)],
      ],
      2,
    );
    star(0, 0, 8);
  }
  function torus(n, r, angle, flat = 1) {
    ring(0, 0, r, flat, 0, 0.56);
    for (let i = 0; i < n; i++) {
      const z = angle + (T * i) / n;
      star(r * cos(z), r * sin(z) * flat, 6 + 3 * sin(z));
    }
  }
  function flames(n) {
    for (let i = 0; i < n; i++) {
      const z = (t + i * 0.37) % 1,
        x = sin(i * 9) * 34 + sin(A + i) * 5,
        y = 38 - z * 78;
      light(x, y, 12 * (1 - z) + 4, 0.8);
      gem(x, y, 1.4 + 0.28 * sin(A + i), 10 * (1 - z), 2, tint, 1 - z);
    }
  }
  function heart() {
    ray(
      points(34, (u) => {
        const a = u * T,
          r = 1.25 + 0.55 * sin(PI * p);
        return [
          r * 16 * sin(a) ** 3,
          -r * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)),
        ];
      }),
      2,
    );
  }
  function facets(n, r, angle) {
    path(
      points(n, (j) => [r * cos(angle + T * j), r * sin(angle + T * j)]),
      1.8,
    );
  }
  function sand() {
    for (let i = 0; i < 10; i++)
      light(
        9 * sin(i * 4) * ((t + i * 0.15) % 1),
        ((t + i * 0.15) % 1) * 40 - 17,
        4,
        0.9,
      );
  }
  c.save();
  c.translate(0, 5 - 8 * q);
  c.scale(0.72 + 0.28 * p, 0.72 + 0.28 * p);
  switch (id) {
    case 48:
      arc(0, -10, 33, PI, PI);
      pair((d) =>
        ray([
          [d * 33, -10],
          [d * 29, 15],
          [d * 16, 23],
          [d * 15, 1],
        ]),
      );
      gem(0, -8, 1.57, 26, 4);
      star(0, -36, 12);
      break;
    case 49:
      for (let j = 0; j < 4; j++)
        for (let i = -2; i <= 2; i++)
          ring(
            i * 14 + (j % 2) * 6 - 3,
            j * 14 - 19 + 5 * (1 - p),
            10,
            0.75,
            (i + j) * 1.57,
            0.65 + 0.3 * cos(A + j),
          );
      break;
    case 50:
      pair((d) => {
        for (let i = 0; i < 3; i++)
          ray(
            [
              [d * 22, 20 - i * 11],
              [d * 42, 9 - i * 11 - 12 * p],
              [d * 47, 15 - i * 11 - 12 * p],
            ],
            2,
          );
      });
      break;
    case 51:
      pair((d) => {
        for (let i = 0; i < 3; i++)
          gem(d * 15, 12 + 13 * i - 13 * p, 1.57 + d * 0.21, 15, 7);
        ring(d * 16, 47, 20, 0.24);
      });
      break;
    case 52:
      for (const r of [42, 35, 11]) ring(0, 0, r);
      for (let i = -2; i <= 2; i++) {
        const x = i * 12,
          h = Math.sqrt(35 ** 2 - x * x);
        path(
          [
            [x, -h],
            [x, h],
          ],
          1,
          0.67,
        );
      }
      star(0, 0, 14);
      break;
    case 53:
      pair((d) => {
        for (let j = 0; j < 4; j++)
          ray(
            [
              [0, 32 - j * 14],
              [d * 29, 19 - j * 14],
              [d * 36, 6 - j * 14],
            ],
            2.5,
          );
      });
      gem(0, -8, 1.57, 24, 6);
      break;
    case 54:
      pair((d) => {
        for (let i = 0; i < 4; i++)
          gem(d * (15 + i * 7), -8 + sin(i) * 5, 1.25 * d, 17, 3);
        star(d * 29, 12, 16 * p);
      });
      break;
    case 55:
      for (let j = 0; j < 3; j++) {
        let y = 22 - j * 15 - 26 * p;
        ray([
          [-23, y],
          [0, y - 12],
          [23, y],
        ]);
      }
      ring(0, 37, 35 + 10 * q, 0.26);
      break;
    case 56:
      pair((d) =>
        ray(
          points(25, (j) => [
            d * (14 + 30 * j) + 6 * sin(j * 9 + A),
            -37 + 79 * j,
          ]),
          3,
        ),
      );
      torus(7, 38, A, 0.46);
      break;
    case 57:
      for (let j = -1; j <= 1; j++) {
        let x = origin * (1 - p),
          y = j * (12 + 14 * (1 - p)) - 28 * sin(PI * p);
        ray(
          [
            [x - 46, y - 7],
            [x, y],
          ],
          2,
        );
        gem(x, y, 0.1, 10, 4);
        star(x, y, 10 * q);
      }
      break;
    case 58:
      for (let i = 0; i < 3; i++) ring(0, 18 + i * 4, 44, 0.25, 0.13 * sin(A));
      gem(0, 32, 0.78, 11, 9);
      break;
    case 59:
      wings(-20, 25);
      crown(-21);
      break;
    case 60:
      for (let i = -2; i <= 2; i++)
        pair((d) =>
          path(
            [
              [i * 10 - 18, d * 22],
              [i * 10 + 18, -d * 22],
            ],
            1.4,
            0.7,
          ),
        );
      star(0, 0, 19);
      break;
    case 61:
      pair((d) => {
        arc(d * 29, -9, 21, PI, PI);
        for (let j = 0; j < 3; j++)
          gem(d * (23 + j * 10), -24, -d * (1.22 - j * 0.23), 16, 3);
      });
      break;
    case 62:
      guard(8);
      ring(0, 0, 21);
      burst(6, 13, A);
      break;
    case 63:
      guard(6);
      pair((d) =>
        ray(
          [
            [0, -29],
            [d * 24, -20],
            [d * 20, 12],
            [0, 32],
          ],
          3,
        ),
      );
      gem(0, 0, 1.57, 24, 5);
      break;
    case 64:
      heart();
      burst(13, R, A * 0.23);
      break;
    case 65:
      dial();
      arc(0, 0, 45, -A, PI * 0.8);
      break;
    case 66:
      flames(14);
      pair((d) =>
        ray(
          [
            [0, -36],
            [d * 18, -19],
            [d * 13, 24],
            [0, 29],
          ],
          1.4,
        ),
      );
      break;
    case 67:
      arc(0, -17, 24, 0, PI);
      ray([
        [0, 7],
        [0, 27],
      ]);
      ring(0, 28, 17, 0.18);
      light(0, -10, 22);
      sand();
      break;
    case 68:
      ring(0, 0, 38);
      spoke(4, A * 0.25, () => gem(21, 0, 0, 23, 6));
      star(0, 0, 11);
      break;
    case 69:
      crown(-26);
      for (let j = 0; j < 4; j++)
        light((j - 1.5) * 17, -6, 10, 0.96, colors[j]);
      break;
    case 70:
      for (let i = 0; i < 4; i++)
        arc(-25, 0, 16 + i * 14 + q * 10, -0.78, 1.56, 1, 3 - i * 0.48);
      break;
    case 71:
      for (let i = 0; i < 12; i++)
        ring(sin(i * 31) * 27, 36 - ((t + i * 0.17) % 1) * 81, 3 + (i % 5));
      ring(0, 35, 34, 0.24);
      break;
    case 72:
      wings(3, 19);
      pair((d) => gem(d * 11, -4, -d * 0.33, 9, 4));
      gem(0, 10, 1.57, 15, 5);
      break;
    case 73:
      c.rotate(A * 0.5);
      facets(4, 39, 0.78);
      for (let i = -1; i <= 1; i++)
        for (let d of i ? [1, -1] : [0]) light(14 * i, 14 * d, 8);
      break;
    case 74:
      for (let i = 0; i < 3; i++) ring(14 * i, 0, 25 - i * 5, 0.57, 1.57);
      ray(
        [
          [18, 0],
          [68, 0],
        ],
        2,
      );
      star(57, 0, 10);
      break;
    case 75:
      ray([
        [0, -35],
        [0, 30],
      ]);
      pair((d) => {
        let y = -18 + 9 * d * sin(A);
        ray(
          [
            [0, -18],
            [d * 30, y],
            [d * 42, y + 30],
            [d * 18, y + 30],
            [d * 30, y],
          ],
          1.6,
        );
        arc(d * 30, y + 30, 12, 0, PI, 0.55);
      });
      break;
    case 76:
      for (let i = 0; i < 9; i++) {
        let z = (t + i * 0.16) % 1;
        ring(
          36 * sin(i * 7) * z,
          34 - sin(PI * z) * 72,
          8,
          0.25 + 0.7 * Math.abs(cos(3 * A + i)),
        );
      }
      star(0, 25, 17);
      break;
    case 77:
      spoke(16, -t, (i) => gem(33, 0, 0.28, 9 + 4 * (i % 2), 2));
      ring(0, 0, 21);
      light(0, 0, 26);
      break;
    case 78:
      flames(12);
      pair((d) =>
        ray(
          [
            [0, 22],
            [d * 25, 0],
            [d * 36, -31],
            [d * 9, -10],
            [0, -19],
          ],
          2,
        ),
      );
      break;
    case 79:
      for (let j = 0; j < 3; j++) {
        ring(0, 0, 42, 0.36, (j * PI) / 3 + t);
        light(
          40 * cos((j * T) / 3 + t),
          40 * sin((j * T) / 3 + t),
          12,
          0.9,
          colors[j],
        );
      }
      star(0, 0, 12);
      break;
    case 80:
      flames(10);
      guard(5);
      break;
    case 81:
      crown(-12);
      flames(12);
      burst(8, R, A * 0.35);
      break;
    case 82:
      guard(6);
      spoke(6, t, () => {
        ray(
          [
            [0, 0],
            [36, 0],
          ],
          1.5,
        );
        path([
          [16, 10],
          [25, 0],
          [16, -10],
        ]);
      });
      break;
    case 83:
      heart();
      spoke(9, t, () => gem(38, 0, 0, 14, 4));
      break;
    case 84:
      pair((d) =>
        ray(
          points(40, (j) => [
            37 * cos(T * j),
            37 * sin(T * j) + d * 4 * sin(9 * j * PI + A),
          ]),
          1.5,
        ),
      );
      spoke(11, t, () => gem(38, 0, 0.68, 12, 3));
      break;
    case 85:
      arc(0, 0, 32, A, 5.6);
      gem(32 * cos(A), 32 * sin(A), A + 1.57, 12, 6);
      sand();
      break;
    case 86:
      torus(8, R, A);
      for (let j = 0; j < 4; j++)
        light(25 * cos(t + j * 1.57), 25 * sin(t + j * 1.57), 17, 1, colors[j]);
      break;
    case 87:
      pair((d) =>
        ray(
          [
            [0, 0],
            [-18, d * 27],
            [18, d * 27],
            [0, 0],
          ],
          1.8,
        ),
      );
      sand();
      ring(0, 0, 39);
      break;
    case 88:
      feather(origin * (1 - p), -22 * sin(PI * p), -0.68 + t);
      break;
    case 89:
      pair((d) =>
        ray(
          [
            [0, -39],
            [d * 23, -24],
            [d * 33, 29],
            [d * 11, 16],
          ],
          2.5,
        ),
      );
      eye();
      break;
    case 90:
      torus(14, 44, t);
      star(0, 0, 22);
      ring(0, 0, 15);
      break;
    case 91:
      pair((d) =>
        ray(
          [
            [0, -30],
            [d * 16, -18],
            [d * 20, 10],
            [d * 29, 17],
            [0, 17],
          ],
          2,
        ),
      );
      for (let j = 0; j < 3; j++) ring(0, 19 + 9 * j, 30 + 6 * j, 0.21);
      break;
    case 92:
      eye();
      arc(0, 0, 42, t, PI * 1.3);
      break;
    case 93:
      c.rotate(-t);
      facets(4, 34, 0);
      pair((d) => {
        gem(16 * d, 0, 1.57, 11, 4);
        arc(0, 0, 43, A + (d < 0 ? PI : 0), 2.2);
      });
      break;
    case 94:
      pair((d) => {
        gem(15 * d, 0, -d * 0.37, 11, 4);
        ray(
          [
            [0, 32],
            [d * 24, 8],
            [d * 32, -19],
            [0, -6],
          ],
          2,
        );
      });
      arc(0, -9, 23, PI, PI);
      break;
    case 95:
      pair((d) => {
        ring(d * 19, 0, 34, 0.47, -d * 0.3);
        star(d * 21, 20 - 40 * p, 10);
      });
      break;
  }
  c.restore();
  // Release the silhouette into metal splinters, orbiting sparks or the
  // paired trails of a traveller's seal.
  if (q > 0) {
    const r = 32 + 22 * Math.sqrt(q),
      opacity = 1 - q;
    if (id < 64) {
      for (let j = 0; j < 8; j++) {
        const a = (j * T) / 8 + id;
        gem(
          r * cos(a),
          r * sin(a) + 19 * q * q,
          a,
          6 * opacity,
          1.5,
          white,
          opacity,
        );
      }
    } else if (id < 80) {
      for (let j = 0; j < 6; j++) {
        const a = (j * T) / 6 + A;
        light(r * cos(a), 0.4 * r * sin(a) - 24 * q, 7, opacity);
      }
    } else {
      pair((d) => {
        const a = A + (d < 0 ? PI : 0);
        path(
          points(12, (u) => [r * cos(a - u * 0.96), r * sin(a - u * 0.96)]),
          1.7,
          opacity,
        );
        star(r * cos(a), r * sin(a), 12 * opacity);
      });
    }
  }
}

// Non-negative keys are recipe indices. -1 is the traveller's gift and
// negative item IDs are equipment effects. Record every source independently
// of the particle budget, including several simultaneous copies of one recipe.
function reactionName(key) {
  return key >= 0 ? synergies[key][0] : items[key === -1 ? s.unique : -key][0];
}
function startReactions() {
  const active = links(s);
  const bar = $("#bonds");
  bar.querySelectorAll(".bond,small").forEach((el) => el.remove());
  bar.insertAdjacentHTML(
    "beforeend",
    '<button id="chainFeed">Срабатывания связок ↗</button>',
  );
  $("#chainFeed").onclick = () => reviewFight("links");
  $("#guide").onclick = null;
  $("#guide").onkeydown = null;
  $("#guide").removeAttribute("role");
  $("#guide").removeAttribute("tabindex");
  $("#guide").innerHTML = '<button id="gearFeed">Эффекты снаряжения ↗</button>';
  $("#gearFeed").onclick = () => reviewFight("gear");
  $("#gearFeed").innerHTML = '<span class="foeTip"></span>';
  $("#gearFeed .foeTip").textContent =
    (s.hunt != null ? hunts[s.hunt][0] + " · " : "") + traits[b.k];
  b.pending = [];
  b.onTrigger = (key, i, change) => {
    if (key !== -1 && key < 10) b.proc[key] = (b.proc[key] || 0) + 1;
    const link = key >= 0 ? active.find((z) => z.k === key && z.i === i) : null;
    const slots = i < 0 ? [] : [i, ...(link?.others || [])];
    const relic = key >= 0 ? synergies[key][5] : key === -1 ? s.unique : -key;
    const ids = slots.map((j) => s.slots[j].id);
    if (relic != null && !ids.includes(relic)) ids.push(relic);
    const name = reactionName(key);
    const detail = ids
      .filter((id) => items[id][0] !== name)
      .map((id) => items[id][0])
      .join(" + ");
    const label = name + (detail ? " · " + detail : "") + " · " + change;
    const description =
      key >= 0
        ? synergies[key][3]
        : items[relic][1](
            relic >= 64 ? relicLevel(s, relic) || 1 : s.slots[i]?.l || 1,
          );
    const event = {
      key,
      slots,
      ids,
      relic,
      name,
      change,
      description,
      count: b.proc[key],
    };
    b.pending.push(event);
    fightLog.push([b.turn, label, event]);
  };
  const { relic, schools, gear } = b.build;
  if (relic[1])
    b.onTrigger(-65, -1, "первая зарядка −" + sec(relic[1] * 5) + " с");
  if (relic[5] && schools)
    b.onTrigger(-69, -1, "здоровье +" + 5 * relic[5] * schools);
  if (relic[7]) b.onTrigger(-71, -1, "яд +" + 3 * relic[7]);
  if (relic[11] && gear) b.onTrigger(-75, -1, "щит +" + 4 * relic[11] * gear);
  s.slots.slice(0, 4).forEach((x, i) => {
    if (x?.id === 53) b.onTrigger(-53, i, "щит +" + 9 * x.l);
  });
  flushReactions();
}
function flushReactions() {
  const batch = b.pending;
  if (!batch?.length) return;
  const touched = new Set(),
    visuals = new Set();
  for (const { slots, relic, key } of batch) {
    for (const i of slots) touched.add($("#slots").children[i]);
    if (relic === s.unique && s.unique != null) touched.add($("#unique"));
    else if (relic >= 96) touched.add($("#tether"));
    else if (relic >= 64)
      touched.add(
        $("#artifacts").children[s.relics.findIndex((x) => x?.id === relic)],
      );
    if (key < 0 && (relic >= 64 || !b.turn)) visuals.add(relic);
  }
  function feed(selector, group) {
    if (!group.length) return;
    const el = $(selector);
    // Prioritise rarer triggers over permanent bonuses.
    group.sort((a, b) => a.count - b.count);
    const first = group[0],
      icons = first.key >= 0 ? first.ids : [first.relic];
    el.innerHTML =
      '<span class="chainIcons">' +
      icons.slice(0, 4).map(art).join("") +
      '</span><span class="chainTitle">' +
      first.name +
      "<em>" +
      first.change +
      "</em></span><b>×" +
      first.count +
      "</b>" +
      (group.length > 1 ? "<small>+" + (group.length - 1) + "</small>" : "");
    el.ariaLabel =
      group.map((x) => x.name + " · " + x.change).join(", ") +
      ". Открыть журнал";
    touched.add(el);
  }
  feed(
    "#chainFeed",
    batch.filter((x) => x.key >= 0),
  );
  feed(
    "#gearFeed",
    batch.filter((x) => x.key < 0),
  );
  const priority = batch.filter((e) => e.key >= -1);
  if (priority.length) arenaNotice(priority.sort((a, b) => a.count - b.count));
  if (!subtle()) {
    tracePartners(batch);
    for (const el of touched) {
      if (!el) continue;
      el.getAnimations()
        .filter((a) => a.id === "trigger")
        .forEach((a) => a.cancel());
      el.animate(
        [
          { outline: "2px solid #fff4b1", filter: "brightness(1.45)" },
          { outline: "2px solid #f5ca6d00", filter: "brightness(1)" },
        ],
        { duration: 680, id: "trigger" },
      );
    }
    // Keep both slots visible, but never stack duplicate auras from one tick.
    for (const id of visuals) {
      const old = effects.findIndex((e) => e.id === id);
      if (old >= 0) effects.splice(old, 1);
      castFX(id, id >= 80 ? 1 : -1, { element: -1 });
    }
  }
  batch.length = 0;
}

// Draw connections above the inventory without capturing touches or taking
// a place in the CSS grid. End each stroke at the item that fired.
function tracePartners(batch) {
  const edges = new Map(),
    rack = $(".rack");
  for (const { key, slots, relic } of batch) {
    if (key < 0) continue;
    const dest = $("#slots").children[slots[0]];
    const from = slots.slice(1).map((j) => $("#slots").children[j]);
    if (relic)
      from.push(
        $("#artifacts").children[s.relics.findIndex((x) => x?.id === relic)],
      );
    for (const el of from)
      if (el) edges.set(el.ariaLabel + ":" + slots[0], [el, dest]);
  }
  if (!edges.size) return;
  const bounds = rack.getBoundingClientRect();
  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return [
      r.left - bounds.left + r.width / 2,
      r.top - bounds.top + r.height / 2,
    ];
  };
  const layer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  layer.setAttribute("class", "chainTrace");
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = Array.from(edges.values(), ([a, b]) => {
    const [x, y] = centre(a),
      [u, v] = centre(b);
    return (
      '<path pathLength="1" d="M' + x + " " + y + " L" + u + " " + v + '"/>'
    );
  }).join("");
  rack.append(layer);
  for (const path of layer.children)
    path.animate(
      [
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, offset: 0.62 },
        { strokeDashoffset: 0 },
      ],
      { duration: 480, id: "trigger" },
    );
  layer.animate([{ opacity: 0.45 }, { opacity: 1 }, { opacity: 0 }], {
    duration: 480,
    id: "trigger",
  }).onfinish = () => layer.remove();
}

function arenaNotice(batch) {
  const strip = $("#reactionStrip");
  const labels = [...new Set(batch.map((e) => e.name))];
  strip.hidden = false;
  strip.textContent =
    labels.slice(0, 2).join("  ·  ") +
    (labels.length > 2 ? "  +" + (labels.length - 2) : "");
  const at = b.turn;
  strip.onclick = () => reviewFight("all", at);
  strip.getAnimations().forEach((a) => a.cancel());
  if (!subtle())
    strip.animate(
      [
        { opacity: 0.85, translate: "0 2px" },
        { opacity: 1, translate: "0 0", offset: 0.12 },
        { opacity: 1, offset: 0.81 },
        { opacity: 0 },
      ],
      { duration: 1850, fill: "forwards" },
    ).onfinish = () => (strip.hidden = true);
}
