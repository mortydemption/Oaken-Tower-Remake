// All geometry lives in a 240-unit-high theatre. Only the two anchors vary
// with screen shape. Sampling at time t also works for previews and fast play.
const selfCasts = new Set([
  5,
  8,
  11,
  21,
  25,
  ...Array.from({ length: 64 }, (_, j) => 48 + j).filter(
    (id) => ![57, 66, 71, 72, 78, 81, 84, 88, 92].includes(id),
  ),
]);
const impactTime = (id) =>
  id >= 32 && id < 48
    ? [
        0.23, 0.38, 0.14, 0.42, 0.23, 0.39, 0.16, 0.28, 0.3, 0.19, 0.29, 0.43,
        0.26, 0.32, 0.39, 0.37,
      ][id - 32]
    : [12, 31].includes(id)
      ? 0.14
      : 0.4;

function castSchool(i, id, number) {
  if (id < 32) return school(id);
  if (!weapon(id)) return -1;
  const near = adjacent(s, i)
    .map((j) => school(s.slots[j].id))
    .filter((k) => k >= 0);
  const options = near.length
    ? [...new Set(near)]
    : b.harmony.flatMap((on, k) => (on ? [k] : []));
  return options.length ? options[(number - 1) % options.length] : -1;
}
function buildFX(fired) {
  fired
    .filter((x) => x.id >= 0 && x.id < 64)
    .sort((a, b) => b.gear.dealt - a.gear.dealt)
    .filter((x, i) => i < (s.speed === 4 ? 2 : 3) || armour(x.id))
    .forEach(({ i, id }, index) => {
      const n = b.totals[i].casts,
        element = castSchool(i, id, n);
      castFX(id, [0, 1, -1][index % 3], {
        element,
        resonant: b.harmony[element],
        echo: s.slots[i].id === 13,
        storm: id === 31 && n % 3 === 0,
      });
    });
}
function drawCast(c, e, t, w, h, start, end) {
  const { id, element: k } = e,
    tau = Math.PI * 2,
    { sin, cos } = Math;
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    impact = e.foe ? foeImpact[e.foe] : impactTime(id);
  const p = clamp(t / impact),
    q = clamp((t - impact) / (1 - impact));
  const unit = Math.min(h / 240, w / 380);
  const self = selfCasts.has(id),
    left = (w * start) / unit;
  if (p === 1) e.land ??= end;
  const x = self ? left : (w * (e.land ?? end)) / unit;
  const y = (h * 0.56) / unit - e.lane * 18;
  const tint = e.foe
      ? foeColors[e.foe]
      : id >= 48
        ? gearColor(id)
        : colors[k] || "#dfedff",
    ink =
      e.foe || id >= 48
        ? tint
        : ["#ff5317", "#26aeff", "#55ce57", "#9956ff"][k] || "#8eacdb";
  const white = "#fff9dd",
    alpha = (e.lane ? 0.73 : 1) * clamp(t * 18) * clamp((1 - t) * 3);
  c.save();
  c.scale(unit, unit);
  c.translate(x, y);
  c.lineCap = "round";
  c.lineJoin = "round";
  const origin = left - x;
  function light(x, y, r, a = 1, color = ink) {
    if (r <= 0 || a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, white);
    g.addColorStop(0.22, color);
    g.addColorStop(1, color + "00");
    c.fillStyle = g;
    c.globalAlpha = alpha * a;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function path(points, size = 1, a = 1, color = tint, fill = false) {
    if (a <= 0 || size <= 0) return;
    c.globalAlpha = alpha * a;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (fill) {
      c.fillStyle = color;
      c.fill();
    } else {
      c.lineWidth = size;
      c.strokeStyle = color;
      c.stroke();
    }
  }
  const points = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n));
  function ray(pts, size = 3, a = 1) {
    path(pts, size * 2.4, a * 0.21, ink);
    path(pts, size, a * 0.78, tint);
    path(pts, size * 0.33, a, white);
  }
  function ring(x, y, r, squash = 1, angle = 0, a = 1, color = tint) {
    if (r <= 0 || a <= 0) return;
    c.beginPath();
    c.ellipse(x, y, r, r * squash, angle, 0, tau);
    c.globalAlpha = a * alpha;
    c.lineWidth = 1.45;
    c.strokeStyle = color;
    c.stroke();
  }
  function gem(x, y, angle, length, width, color = tint, a = 1) {
    const u = cos(angle),
      v = sin(angle);
    const A = [x + u * length, y + v * length],
      B = [x - u * length, y - v * length];
    path([A, [x - v * width, y + u * width], B], 1, a, color, true);
    path([B, [x + v * width, y - u * width], A], 1, a * 0.65, white, true);
  }
  function star(x, y, r, a = 1) {
    light(x, y, r * 1.35, a * 0.65);
    gem(x, y, 0, r, r * 0.09, white, a);
    gem(x, y, 1.57, r * 0.75, r * 0.08, tint, a);
  }
  function burst(n, r, angle = 0) {
    for (let j = 0; j < n; j++) {
      const a = angle + (j * tau) / n,
        d = r * (0.76 + 0.24 * cos(j * 17));
      gem(cos(a) * d, sin(a) * d, a, 3 + r * 0.2, 1.8);
    }
  }
  // A curved edge with a tapered, coloured wake and a moving reflection.
  function sweep(radius, angle, arc, delay = 0, ratio = 0.46, weight = 9) {
    const u = (t - delay) / 0.39;
    if (u <= 0 || u >= 1.8) return;
    const v = clamp(u),
      opacity = clamp(1.8 - u);
    const curve = (f, r = radius) => {
      const a = (f - 0.5) * arc,
        X = r * sin(a),
        Y = ratio * (radius * 0.7 - r * cos(a));
      return [X * cos(angle) - Y * sin(angle), X * sin(angle) + Y * cos(angle)];
    };
    const edge = points(26, (j) => curve(j * v));
    const back = points(26, (j) =>
      curve(j * v, radius - weight * sin(j * Math.PI)),
    ).reverse();
    path(edge.concat(back), 1, 0.64 * opacity, tint, true);
    ray(edge, 2, opacity);
    path(
      points(22, (j) => curve(j * v, radius + 6)),
      1,
      0.62 * opacity,
    );
    star(...curve(v), 16 * opacity, opacity);
  }
  function bolt(a, b, seed, width = 2) {
    const pts = points(16, (j) => [
      a[0] + (b[0] - a[0]) * j + sin(seed + 42 * j) * sin(Math.PI * j) * 7,
      a[1] + (b[1] - a[1]) * j + cos(seed + 82 * j) * sin(Math.PI * j) * 13,
    ]);
    ray(pts, width, 1 - q);
    for (const i of [5, 10]) {
      let [x, y] = pts[i],
        d = i === 5 ? 1 : -1;
      path(
        [
          [x, y],
          [x + 9, y + d * 11],
          [x + 7, y + d * 14],
          [x + 17, y + d * 26],
        ],
        1.1,
        1 - q,
      );
    }
  }
  const flight = (f, arc = 20, wave = 0) => [
    origin * (1 - f),
    e.lane * 18 * (1 - f) -
      arc * sin(Math.PI * f) +
      wave * sin(4 * Math.PI * f),
  ];
  function trail(fn, width = 4) {
    if (q > 0.44) return;
    const pts = points(16, (j) => fn(clamp(p - (1 - j) * 0.58 + q * 1.33)));
    ray(pts, width, (1 - q / 0.44) * 0.78);
    for (let i = 1; i < 16; i += 3) light(...pts[i], width * 1.8, i / 32);
  }
  function thrust(delay, angle, width) {
    const u = (t - delay) * 4;
    if (u < 0 || u > 2) return;
    const d = clamp(2 - u),
      tip = -105 + 145 * clamp(u);
    c.save();
    c.rotate(angle);
    ray(
      [
        [tip - 132, 0],
        [tip, 0],
      ],
      width,
      d,
    );
    gem(tip, 0, 0, 21, width * 1.4, tint, d);
    star(tip, 0, 13 * d);
    c.restore();
  }
  function quake() {
    if (!q) return;
    ring(0, 38, 92 * Math.sqrt(q), 0.19, 0, 1 - q);
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7;
      path(
        points(8, (j) => [
          cos(a) * 90 * j * Math.sqrt(q) + 5 * sin(j * 38),
          38 + sin(a) * 24 * j * Math.sqrt(q) + 3 * sin(i + j * 30),
        ]),
        2,
        1 - q,
      );
      gem(
        cos(a) * 65 * q,
        38 - sin(q * Math.PI) * (22 + i * 6),
        i + 4 * q,
        6,
        3,
      );
    }
  }
  function weaponCast() {
    switch (id) {
      case 32:
        sweep(72, -0.77, 2.8);
        break;
      case 33: {
        const f = (j) => flight(j, 41);
        trail(f);
        if (!q) {
          c.save();
          c.translate(...f(p));
          c.rotate(p * 9);
          ray(
            [
              [-22, 0],
              [21, 0],
            ],
            3,
          );
          path(
            [
              [9, -4],
              [11, 5],
              [4, 14],
              [29, 12],
              [21, 4],
              [21, -6],
            ],
            1,
            0.95,
            tint,
            true,
          );
          ring(0, 0, 26, 1, 0, 0.4);
          c.restore();
        }
        sweep(49, 1.14, 3, 0.23, 0.76, 16);
        break;
      }
      case 34:
        thrust(0, -0.28, 3);
        thrust(0.12, 0.22, 2);
        break;
      case 35:
      case 39: {
        const bow = id === 35,
          f = (j) => flight(j, bow ? 52 : 0);
        trail(f, bow ? 2 : 5);
        if (!bow)
          for (let j = 1; j <= 3; j++)
            if (p >= j / 4)
              ring(...f(j / 4), 11 + 12 * (p - j / 4), 0.3, 1.57, 1 - q);
        if (!q) {
          const [X, Y] = f(p),
            [a, b] = f(p - 0.02);
          c.save();
          c.translate(X, Y);
          c.rotate(Math.atan2(Y - b, X - a));
          ray(
            [
              [-43, 0],
              [0, 0],
            ],
            bow ? 1.7 : 3.6,
          );
          gem(0, 0, 0, 10, bow ? 3 : 6);
          for (let d of [-1, 1])
            path(
              [
                [-32, 0],
                [-44, d * 6],
                [-38, 0],
              ],
              2,
            );
          c.restore();
        }
        break;
      }
      case 36:
        thrust(0.05, -0.07, 6);
        for (let d of [-1, 1])
          ray(
            [
              [origin, d * 5],
              [28 * p, d * 2],
            ],
            1,
            1 - q,
          );
        break;
      case 37: {
        const Y = 35 - 128 * (1 - p * p);
        ray(
          [
            [0, -92],
            [0, Y],
          ],
          10,
          1 - q,
        );
        for (let j = -2; j <= 2; j++)
          gem(j * 10, Y, 1.57, 17 - Math.abs(j) * 3, 6, tint, 1 - q);
        quake();
        break;
      }
      case 38:
        for (let i = 0; i < 3; i++) thrust(i * 0.13, (i - 1) * 0.38, 1.6);
        break;
      case 40:
        ring(0, 0, 54 - 38 * p + q * 48);
        burst(12, 49 - 36 * p + q * 67, t);
        light(0, 0, 26 * p);
        break;
      case 41:
        sweep(67, 0.78, 2.5, 0, 0.3);
        sweep(67, -0.78, -2.5, 0.14, 0.3);
        break;
      case 42:
        sweep(76, -0.18, 4.85, 0, 0.65);
        sweep(58, -0.18, 4.85, 0.09, 0.63, 3);
        break;
      case 43: {
        const f = (j) => flight(j, 25, 18);
        trail(f, 2);
        light(...f(p), 17, 1 - q);
        for (let i = 0; i < 3; i++)
          gem(...f(clamp(p - i * 0.09)), p * 9, 9 - i * 2, 6 - i, tint, 1 - q);
        break;
      }
      case 44:
        sweep(62, 1.1, -4.3, 0, 0.73, 14);
        thrust(0.24, -0.45, 4);
        break;
      case 45:
        sweep(78, 1.27, 2.94, 0.09, 0.7, 20);
        sweep(78, -1.27, -2.94, 0.09, 0.7, 20);
        quake();
        break;
      case 46:
        for (let i = 0; i < 3; i++) {
          const a = (i * tau) / 3 + t * 8;
          const f = (j) => [
            origin * (1 - j) + cos(a + j * 5) * 22 * (1 - j),
            sin(a + j * 5) * 32 * (1 - j),
          ];
          trail(f, 2);
          star(...f(p), 11 * (1 - q));
        }
        ring(origin, 0, 36 * p, 0.42, t);
        if (q) burst(8, q * 58);
        break;
      case 47:
        sweep(92, 1.57, 2.61, 0.12, 0.23, 23);
        for (let d of [-1, 1])
          ray(
            [
              [d * q * 32, -80],
              [0, 0],
              [d * q * 17, 57],
            ],
            5 * p,
            1 - q,
          );
        quake();
        break;
    }
  }
  function runeCast() {
    const f = (j) =>
      flight(j, id === 9 ? 51 : id === 28 ? -28 : 22, id === 24 ? 18 : 0);
    const [X, Y] = f(p),
      a = t * 5;
    switch (id) {
      case 0:
      case 17:
        trail(f, id === 0 ? 9 : 3);
        for (let j = 0; j < 7; j++) {
          const [u, v] = f(clamp(p - j * 0.04));
          light(
            u + sin(j * 17 + a) * 4,
            v - j * (id === 17 ? 5 : 2),
            17 - j,
            1 - q,
            j % 2 ? ink : "#ffbd36",
          );
        }
        if (id === 17) ring(X, Y, 21, 0.34, 0, 1 - q);
        break;
      case 1:
      case 4:
        trail(f, 3);
        for (let j = -1; j <= 1; j++) {
          const ruby = id === 1;
          gem(
            X + j * 10,
            Y + Math.abs(j) * 9,
            j * 0.53 + (ruby ? a : 1.14),
            ruby ? 16 : 25,
            ruby ? 10 : 5,
            ruby ? "#ff353d" : tint,
            1 - q,
          );
        }
        break;
      case 2:
      case 28:
        trail(f);
        for (let d of id === 2 ? [-1, 1] : [1])
          for (let j = 0; j < 10; j++) {
            const z = j / 10,
              flap = sin(t * 17) * 18;
            gem(
              X - j * 4,
              Y + d * (z * (36 + flap) + 9 * sin(z * 3)),
              d * (0.19 + z * 0.84),
              18 - j,
              3,
              tint,
              1 - q,
            );
          }
        break;
      case 3:
      case 16: {
        const h = id === 3 ? -89 * (1 - p) : 0;
        c.save();
        c.translate(0, h);
        burst(id === 3 ? 12 : 7, 17 + p * 12 + q * 37, a * 0.38);
        ring(0, 0, 19 + q * 36);
        light(0, 0, 36);
        if (id === 3)
          ray(
            [
              [0, -85],
              [0, 0],
            ],
            6,
            1 - q,
          );
        else ring(0, 0, 37 + q * 36, 0.45, a);
        c.restore();
        break;
      }
      case 18:
        ring(X, Y, 31, 0.44, -0.26);
        gem(X, Y, 1.57, 16, 5, "#ff4427");
        light(X, Y, 26, 0.65);
        if (q)
          ray(
            [
              [origin, 0],
              [0, 0],
            ],
            8,
            1 - q,
          );
        break;
      case 19:
        ring(0, 35, 53 * p, 0.23);
        for (let j = -3; j <= 3; j++) {
          const z = (j + 4) * 17,
            H = (29 + 19 * cos(z)) * (p + q);
          ray(
            [
              [j * 12, 35],
              [j * 12 + sin(a + z) * 8, 35 - H * 0.57],
              [j * 10, 35 - H],
            ],
            6,
            1 - q,
          );
        }
        break;
      case 5:
      case 25: {
        const n = id === 5 ? 6 : 8,
          r = 52 * p;
        ring(0, 0, r + 5);
        path(
          points(n, (j) => [
            r * cos(j * tau + a * 0.18),
            r * sin(j * tau + a * 0.18),
          ]),
          2,
        );
        if (id === 5)
          ray(
            [
              [-23, -12],
              [0, -22],
              [23, -12],
              [19, 9],
              [0, 29],
              [-19, 9],
              [-23, -12],
            ],
            2,
            p,
          );
        else for (let d of [-1, 1]) ring(d * 15 * p, 0, 26 * p, 0.44, d * 0.46);
        break;
      }
      case 6:
      case 20:
        for (let j = 0; j < 6; j++) {
          c.save();
          c.rotate((tau * j) / 6 + t * 0.6);
          const r = id === 6 ? 64 - 43 * p + q * 42 : 29 * p;
          if (id === 6) {
            ray(
              [
                [0, 0],
                [r, 0],
              ],
              2,
            );
            path(
              [
                [r * 0.52, -9],
                [r * 0.74, 0],
                [r * 0.52, 9],
              ],
              2,
            );
          } else {
            ring(r, 0, r, 0.4, 0.29);
            gem(r, 0, 0.29, r * 0.9, 4, tint, 0.55);
          }
          c.restore();
        }
        break;
      case 7:
      case 29:
        ring(0, 0, 46 * p);
        burst(12, 42 * p, id === 7 ? 0 : -t);
        if (id === 7)
          ray(
            [
              [0, -26],
              [0, 0],
              [18 * cos(a), 18 * sin(a)],
            ],
            3,
            p,
          );
        else
          for (let j = 0; j < 3; j++) {
            const z = a + (j * tau) / 3;
            ring(0, 0, 42, 0.34, z);
            star(42 * cos(z), 42 * sin(z), 8);
          }
        break;
      case 21:
        for (let j = 0; j < 3; j++) {
          const u = clamp(t * 1.5 - j * 0.21);
          ring(0, 34 - u * 70, u * 57, 0.35, 0, 1 - u);
          gem((j - 1) * 24, -u * 32, 1.57, 17 * u, 5);
        }
        break;
      case 22:
        for (let d of [-1, 1]) {
          ring(X, d * 22 * (1 - p), 26, 0.52, d * 0.42);
          ray(
            [
              [origin, 0],
              [X, d * 22 * (1 - p)],
            ],
            2,
            1 - q,
          );
        }
        break;
      case 23:
        ring(X, Y, 29);
        ring(X + 8, Y - 4, 23);
        sweep(48, 0.47, 4, 0.28, 0.95);
        break;
      case 8:
      case 11:
        for (let j = 0; j < (id === 8 ? 7 : 4); j++) {
          const z = id === 8 ? j * 2.4 + a : j * 1.57 + 0.78,
            r = id === 8 ? 32 : 20 * p;
          const u = cos(z) * r,
            v = id === 8 ? 50 - j * 7 - t * 70 : sin(z) * r;
          if (id === 11) ring(u, v, 15 * p);
          gem(u, v, z, 14, 6, tint, 0.84);
          light(u, v, 14, 0.5);
        }
        break;
      case 9:
        trail(f, 3);
        light(X, Y, 23, 1 - q);
        for (let i = 1; i <= 9; i++)
          ring(
            X + sin(i * 51) * 38 * q,
            Y - 72 * q * (i / 9),
            3 + i * 0.6,
            1,
            0,
            0.84,
          );
        break;
      case 10:
      case 24: {
        const vine = (j) => (id === 24 ? f(j) : flight(j, -18, 8));
        ray(
          points(42, (j) => vine(j * p)),
          id === 24 ? 6 : 3,
          1 - q,
        );
        for (let j = 1; j < 13; j++) {
          const [u, v] = vine((p * j) / 13),
            d = j % 2 ? 1 : -1;
          gem(
            u,
            v + d * 6,
            id === 24 ? -0.5 : d * 1.15,
            id === 24 ? 6 : 11,
            3,
            tint,
            1 - q,
          );
        }
        if (id === 24) gem(X, Y, 0, 13, 8);
        break;
      }
      case 26:
      case 27:
        for (let d of [-1, 1]) {
          if (id === 26) {
            ring(X + d * 8, Y, 17, 0.81, d * 0.6);
            gem(X + d * 7, Y - 18, d * -0.64, 10, 5);
          } else {
            gem(d * 14 * p, -3, d * -0.45, 12, 4);
            ray(
              [
                [d * 9, 26],
                [d * 30, 2],
                [d * 25, -23],
                [d * 39, -48],
              ],
              3,
              p,
            );
            path(
              [
                [d * 25, -23],
                [d * 11, -39],
              ],
              2,
            );
          }
        }
        break;
      case 12:
      case 31: {
        const seed = Math.floor(t * 14) + e.angle;
        if (id === 12) bolt([origin, 0], [0, 0], seed, 3);
        else {
          ring(0, -49, 44, 0.32);
          ring(0, 25, 41, 0.29);
          for (let j = -1; j <= 1; j++)
            bolt([j * 28, -58], [j * 15, 22], seed + j * 7, e.storm ? 4 : 1.5);
          if (e.storm) burst(16, 36 + q * 47, a);
        }
        break;
      }
      case 13:
        for (let i = 0; i < 4; i++)
          ring(...f(clamp(p - i * 0.12)), 22 - i * 3, 0.46, 0.2);
        break;
      case 14:
      case 30:
        ring(X, Y, 31, 0.8, a);
        if (id === 14) {
          path(
            points(5, (j) => [
              27 * cos(j * tau * 2 + a),
              27 * sin(j * tau * 2 + a),
            ]),
            2,
          );
          burst(5, 45 * p, -a);
        } else {
          ring(X - 10, Y, 11);
          ray(
            [
              [X, Y],
              [X + 27, Y],
              [X + 27, Y + 10],
              [X + 18, Y + 10],
              [X + 18, Y],
            ],
            3,
          );
          if (q) burst(8, q * 64);
        }
        break;
      case 15: {
        const stars = points(6, (j) => flight(j, 35, 17));
        path(stars, 1.5, p);
        stars.forEach(([u, v], i) =>
          star(u, v, clamp(p * 7 - i) * (i === 6 ? 31 : 10)),
        );
        break;
      }
    }
  }
  // Infusions leave a secondary path between the two actors, even for a
  // close-range sweep. Its geometry belongs to the school of the next cast.
  function infusion() {
    if (k < 0 || q > 0.62) return;
    const strength = clamp(1 - q / 0.62),
      span = Math.min(1, p * 1.26);
    const trace = (j) => flight(j, 12 + e.lane * 16, k === 2 ? 10 : 0);
    const head = trace(span);
    if (k === 3) {
      bolt([origin, 0], head, Math.floor(t * 12), 1.45 * strength);
      for (let i = 0; i < 3; i++)
        star(...trace(((i + 1) * span) / 4), 7 * strength);
    } else if (k === 2) {
      ray(
        points(36, (j) => trace(j * span)),
        2,
        strength,
      );
      for (let j = 1; j < 10; j++) {
        const [u, v] = trace((j * span) / 10),
          d = j % 2 ? 1 : -1;
        gem(u, v + 6 * d, d * 0.82, 9, 3, tint, strength);
      }
    } else if (k === 1) {
      for (let j = 1; j < 9; j++) {
        const [u, v] = trace((j * span) / 9);
        gem(
          u,
          v + sin(j * 4) * 8,
          j % 2 ? 0.22 : -0.25,
          13,
          2 + (j % 3),
          tint,
          strength,
        );
      }
      ring(...head, 24, 0.32, 0.96, strength);
    } else {
      for (let j = 0; j <= 14; j++) {
        const [u, v] = trace((j * span) / 14);
        const y = v - 10 * sin((Math.PI * j) / 14) * sin(j * 14 + t * 13);
        light(
          u,
          y,
          7 + j * 0.65,
          strength * 0.63,
          j % 2 ? "#ff4012" : "#ff9a23",
        );
        gem(u, y - 6, 0.92, 5, 1, "#ffa350", strength);
      }
    }
  }
  if (e.foe) {
    enemyArt({
      e,
      c,
      t,
      p,
      q,
      origin,
      ray,
      path,
      points,
      ring,
      gem,
      light,
      star,
      burst,
      bolt,
      sweep,
      clamp,
      tint,
      white,
    });
    c.restore();
    return;
  }
  if (id >= 96) {
    sealFX(c, id, t, p, q, ring, star, gem, tint);
    c.restore();
    return;
  }
  if (id >= 48) {
    drawGear({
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
    });
    c.restore();
    return;
  }
  if (id < 32) runeCast();
  else {
    infusion();
    weaponCast();
  }
  if (e.echo) {
    for (let j = 0; j < 3; j++)
      ring(...flight(clamp(p - j * 0.14)), 28, 0.4, -0.19, 1 - q, colors[3]);
  }
  if (e.resonant) {
    ring(0, 0, 49 + 22 * t, 0.92, t, 0.52);
    for (let j = 0; j < 3; j++)
      star(
        52 * cos(t * 3 + (j * tau) / 3),
        52 * sin(t * 3 + (j * tau) / 3),
        10,
      );
  }
  if (q > 0) {
    light(0, 0, (e.storm ? 73 : 45) * (1 - q), 0.84);
    const n = e.resonant ? 16 : 10;
    for (let j = 0; j < n; j++) {
      const z = e.angle + (j * tau) / n,
        d = (32 + 29 * sin(j * 23) ** 2) * Math.sqrt(q);
      const u = d * cos(z),
        v = d * sin(z);
      if (k === 0) {
        light(u, v - q * 37, 11 * (1 - q), 0.87);
        gem(u, v - q * 37, 1.57 + 0.5 * sin(z), 7, 1.4, tint, 1 - q);
      } else if (k === 1)
        gem(u, v + q * q * 19, z, 13 * (1 - q), 3, tint, 1 - q);
      else if (k === 2) {
        gem(u, v - q * 18, z + q * 5, 8, 4, tint, 1 - q);
        if (j % 2) ring(u, v - q * 18, 4, 1, 0, 1 - q);
      } else if (k === 3) {
        star(u, v, 9 * (1 - q));
        if (j % 2)
          path(
            [
              [u, v],
              [u * 0.38 + 8, v * 0.62],
              [0, 0],
            ],
            1,
            1 - q,
          );
      } else gem(u, v + q * q * 27, z, 9, 1.3, white, 1 - q);
    }
  }
  c.restore();
}

function previewButton(id, pos = -1) {
  const element = pos < 0 ? school(id) : castSchool(pos, id, 1);
  return (
    '<button type="button" data-preview="' +
    id +
    '" data-school="' +
    element +
    '" aria-expanded="false">▷ Посмотреть эффект</button>'
  );
}
// A single preview can play inside the active dialog. No timers, sound or
// random draws from the run are used by the viewer.
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-preview]");
  if (!button) return;
  const old = dialog.querySelector(".theatre");
  if (old) {
    const previous = old.previousElementSibling;
    previous.setAttribute("aria-expanded", "false");
    previous.textContent = "▷ Посмотреть эффект";
    old.remove();
    if (previous === button) return;
  }
  const id = Number(button.dataset.preview);
  let element = Number(button.dataset.school);
  const box = document.createElement("div");
  box.className = "theatre";
  box.innerHTML =
    '<div class="stageView act0"><canvas width="512" height="418"></canvas><canvas width="512" height="418"></canvas><canvas width="800" height="400"></canvas></div>' +
    (weapon(id)
      ? '<div class="palette">' +
        ["База", ...schools]
          .map(
            (name, i) =>
              '<button data-element="' +
              (i - 1) +
              '" style="--t:' +
              (colors[i - 1] || "#ffd59b") +
              '">' +
              name +
              "</button>",
          )
          .join("") +
        "</div><small>Соседние школы сменяют друг друга при каждом ударе. Без соседей вид оружия задаёт резонанс. Это только визуальный эффект.</small>"
      : "") +
    '<button class="resonanceToggle" aria-pressed="false">Резонанс школы</button>' +
    '<div class="scrub"><button aria-label="Пауза просмотра"></button><input type="range" min="0" max="1000" aria-label="Кадр эффекта"></div>';
  button.setAttribute("aria-expanded", "true");
  button.textContent = "Скрыть эффект";
  button.after(box);
  const [caster, foe, fx] = box.querySelectorAll("canvas"),
    c = fx.getContext("2d");
  const slider = box.querySelector("input"),
    play = box.querySelector(".scrub button");
  const resonance = box.querySelector(".resonanceToggle");
  if (id >= 48) resonance.hidden = true;
  resonance.onclick = () => {
    resonance.setAttribute(
      "aria-pressed",
      resonance.getAttribute("aria-pressed") !== "true",
    );
    paint();
  };
  const hero = heroes[s.hero ?? 0].atlas;
  let playing = !subtle(),
    time = playing ? 0 : 440,
    then = performance.now(),
    raf = 0;
  const details = button.closest("details");
  function paint() {
    resonance.disabled = element < 0;
    const resonant =
      element >= 0 && resonance.getAttribute("aria-pressed") === "true";
    const u = (time - 220) / 660;
    frame(
      caster,
      hero,
      u < 0 ? Math.floor(time / 30) : Math.min(11, 8 + Math.floor(u * 6)),
      false,
    );
    frame(
      foe,
      "foe1",
      u >= impactTime(id) && u < impactTime(id) + 0.24 && !selfCasts.has(id)
        ? 3
        : 0,
      false,
    );
    c.clearRect(0, 0, 800, 400);
    c.globalCompositeOperation = "lighter";
    if (u >= 0 && u < 1)
      drawCast(
        c,
        { id, element, resonant, lane: 0, angle: 1.17 },
        u,
        800,
        400,
        selfCasts.has(id) || id >= 48 ? 0.2 : 0.3,
        0.77,
      );
    slider.value = time;
    if (play.dataset.state !== String(playing)) {
      play.dataset.state = playing;
      play.textContent = playing ? "Ⅱ" : "▷";
      play.ariaLabel = playing ? "Пауза просмотра" : "Воспроизвести";
    }
    box.querySelectorAll("[data-element]").forEach((el) => {
      const on = String(Number(el.dataset.element) === element);
      if (el.getAttribute("aria-pressed") !== on)
        el.setAttribute("aria-pressed", on);
    });
  }
  function loop(now) {
    if (!box.isConnected || !dialog.open || (details && !details.open)) {
      raf = 0;
      return;
    }
    const bounds = fx.getBoundingClientRect();
    if (
      bounds.bottom < 0 ||
      bounds.top > innerHeight ||
      now - then < 1000 / 45
    ) {
      raf = requestAnimationFrame(loop);
      return;
    }
    time = (time + Math.min(50, now - then) * 0.56) % 1000;
    then = now;
    paint();
    raf = requestAnimationFrame(loop);
  }
  function toggle(on) {
    playing = on;
    then = performance.now();
    cancelAnimationFrame(raf);
    paint();
    if (on) raf = requestAnimationFrame(loop);
  }
  play.onclick = () => toggle(!playing);
  slider.oninput = () => {
    time = Number(slider.value);
    toggle(false);
  };
  box.querySelectorAll("[data-element]").forEach(
    (el) =>
      (el.onclick = () => {
        element = Number(el.dataset.element);
        if (playing) time = 180;
        paint();
      }),
  );
  if (details)
    details.ontoggle = () => {
      if (details.open && playing && box.isConnected) toggle(true);
    };
  toggle(playing);
  Promise.all([atlas(hero).decode(), atlas("foe1").decode()])
    .then(paint)
    .catch(() => {});
  box.scrollIntoView({ block: "nearest" });
});
