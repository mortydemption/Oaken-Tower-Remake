// A full save supersedes earlier queued snapshots. rvSync contains the local
// cursor, never copied into a backup, share code or network request.
const cloudState = () => storage("rvSync", null);
const cloudBytes = (s) => new TextEncoder().encode(s);
const cloudHash = async (s) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", cloudBytes(s))),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
function cloud64(data) {
  let out = "";
  for (let i = 0; i < data.length; i += 8192)
    out += String.fromCharCode(...data.subarray(i, i + 8192));
  return btoa(out);
}
const cloudSecret = () =>
  cloud64(crypto.getRandomValues(new Uint8Array(32)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .slice(0, 43);
async function cloudCipher(key, rev, profile, box) {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(
      atob(key.replaceAll("-", "+").replaceAll("_", "/") + "="),
      (c) => c.charCodeAt(0),
    ),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const data = box ? Uint8Array.from(atob(box), (c) => c.charCodeAt(0)) : null;
  const iv = data
    ? data.slice(0, 12)
    : crypto.getRandomValues(new Uint8Array(12));
  const opts = {
    name: "AES-GCM",
    iv,
    additionalData: cloudBytes("rv1/" + rev),
  };
  if (data)
    return validateProfile(
      JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(opts, cryptoKey, data.slice(12)),
        ),
      ),
    );
  const bytes = new Uint8Array(
    await crypto.subtle.encrypt(
      opts,
      cryptoKey,
      cloudBytes(JSON.stringify(profile)),
    ),
  );
  const packed = new Uint8Array(bytes.length + 12);
  packed.set(iv);
  packed.set(bytes, 12);
  return cloud64(packed);
}
async function cloudRequest(account, op, p) {
  const { key, tag } = account,
    rev = (account.rev || 0) + 1;
  const payload = { op, tag };
  if (p) {
    payload.rev = rev;
    payload.box = await cloudCipher(key, rev, p);
    if (payload.box.length > 512000) throw Error("size");
  }
  const auth = await cloudHash("rv/auth/" + key);
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch("/api/profile", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
      signal: controller.signal,
      headers: {
        Authorization: "Bearer " + auth,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw Error(String(res.status));
    const r = await res.json();
    if (op === "read") r.profile = await cloudCipher(key, r.rev, null, r.box);
    if (op !== "delete" && (!r.tag || !Number.isSafeInteger(r.rev)))
      throw Error("format");
    return r;
  } finally {
    clearTimeout(timer);
  }
}
let cloudTimer,
  cloudBusy = false;
const cloudData = (p) => JSON.stringify(p.data);
function cloudQueue() {
  try {
    const a = cloudState();
    if (!a) return;
    a.changed = Date.now();
    localStorage.rvSync = JSON.stringify(a);
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => cloudRun(), 3000);
  } catch {}
}
function cloudPanel(msg = "") {
  const a = cloudState();
  modal(
    "Облачный профиль",
    '<section class="lab cloud"><p id="syncNote" role="status"></p>' +
      (a
        ? "<p>Ревизия " +
          a.rev +
          " · " +
          new Date(a.time).toLocaleString("ru") +
          '</p><div class="duo">' +
          btn("syncCheck", "Сверить сейчас", "gold") +
          btn("syncKey", "Показать ключ") +
          '</div><p>Ключ даёт полный доступ. Храните его отдельно. Восстановить потерянный ключ невозможно.</p><div class="duo">' +
          btn("syncOff", "Отключить здесь") +
          btn("syncDelete", "Удалить из облака") +
          "</div>"
        : "<p>По желанию сохраняйте профиль между устройствами. Зашифрованная копия хранится в Vercel Blob до удаления. Без сети игра сохраняет изменения здесь и отправит последнюю версию при подключении.</p>" +
          btn("syncCreate", "Создать облачную копию", "gold") +
          '<p>Есть ключ с другого устройства? Вставьте его для сверки. Тот, у кого есть ключ, может изменить или удалить копию.</p><input id="pairKey" type="password" placeholder="Секретный ключ" autocomplete="off" maxlength="60">' +
          btn("syncJoin", "Сверить по ключу")) +
      "<p>Ключ остаётся в этом браузере. Отключение сохраняет местный прогресс и оставляет облако на месте. Файл профиля не содержит ключ.</p>" +
      btn("syncBackup", "Локальные копии") +
      "</section>",
  );
  $("#syncNote").textContent =
    msg ||
    (a?.conflict
      ? "Версии разошлись. Сверьте их перед продолжением."
      : a?.changed
        ? "Есть изменения для сверки."
        : "");
  $("#syncBackup").onclick = vault;
  if (!a) {
    $("#syncCreate").onclick = () => cloudRun("create");
    $("#syncJoin").onclick = () => cloudRun("join", $("#pairKey").value.trim());
    return;
  }
  $("#syncCheck").onclick = () => cloudRun("manual");
  $("#syncKey").onclick = () => {
    if ($("#pairKey")) return;
    $("#syncKey").insertAdjacentHTML(
      "afterend",
      '<input readonly id="pairKey" aria-label="Секретный ключ">' +
        btn("keyCopy", "Скопировать ключ"),
    );
    const field = $("#pairKey");
    field.value = a.key;
    field.onclick = () => field.select();
    $("#keyCopy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(a.key);
        toast("Ключ скопирован");
      } catch {
        field.select();
      }
    };
  };
  $("#syncOff").onclick = () => {
    if (!cloudBusy) {
      localStorage.removeItem("rvSync");
      cloudPanel("Отключено на этом устройстве.");
    }
  };
  $("#syncDelete").onclick = () =>
    modal(
      "Удалить копию?",
      "<p>Из облака будет удалена ревизия " +
        a.rev +
        ". Локальные сохранения останутся на устройствах.</p>",
      {
        "Удалить навсегда": () => cloudRun("delete", a),
        Отмена: () => cloudPanel(),
      },
    );
}
function cloudCompare(a, remote, local) {
  modal(
    "Выберите версию",
    '<section class="lab cloud"><p>Вторая версия останется в локальных копиях. Город, покупки и валюта переходят целиком из выбранной версии.</p><div class="outcome"><b>На устройстве</b><p id="here"></p>' +
      btn("useHere", "Отправить эту версию") +
      '</div><div class="outcome"><b>Облако · ' +
      remote.rev +
      '</b><p id="there"></p>' +
      btn("useThere", "Загрузить на устройство", "gold") +
      "</div>" +
      btn("syncLater", "Решить позже") +
      "</section>",
  );
  $("#here").textContent = profileTitle(local);
  $("#there").textContent = profileTitle(remote.profile);
  $("#syncLater").onclick = () => dialog.close();
  for (const [id, op] of [
    ["#useHere", "local"],
    ["#useThere", "remote"],
  ])
    $(id).onclick = () => cloudRun(op, { a, remote, local });
}
async function cloudRun(action = "auto", input) {
  const auto = action === "auto";
  if (cloudBusy || running) {
    if (auto) cloudTimer = setTimeout(() => cloudRun(), 5000);
    else toast("Дождитесь завершения текущей операции");
    return;
  }
  const old = cloudState();
  if (auto && (!old || !navigator.onLine || old.conflict)) return;
  cloudBusy = true;
  const show = (msg) => {
    if (!auto) cloudPanel(msg);
    else if ($("#syncNote")) $("#syncNote").textContent = msg;
  };
  const stable = () => {
    const now = cloudState();
    if (old?.key !== now?.key || old?.tag !== now?.tag) throw Error("changed");
  };
  try {
    if (!auto)
      modal(
        "Облачный профиль",
        '<p role="status">Сверяем сохранения…</p>',
        {},
        false,
      );
    const local = validateProfile(profileRead());
    local.time = old?.changed || old?.time || local.time;
    const hash = await cloudHash(cloudData(local));
    function commit(key, r, stamp) {
      stable();
      const changed =
        cloudData(profileRead()) !== cloudData(local) ? Date.now() : 0;
      localStorage.rvSync = JSON.stringify({
        key,
        tag: r.tag,
        rev: r.rev,
        time: stamp,
        hash,
        changed,
      });
      if (changed) cloudQueue();
      show("Сохранение сверено.");
    }
    if (action === "create" && !old) {
      const key = cloudSecret(),
        r = await cloudRequest({ key }, "create", local);
      commit(key, r, local.time);
      return cloudPanel(
        "Копия создана. Откройте ключ и сохраните его для входа на другом устройстве.",
      );
    }
    if (action === "delete" && input.tag === old?.tag) {
      await cloudRequest(old, "delete");
      stable();
      localStorage.removeItem("rvSync");
      return show("Облачная копия удалена.");
    }
    if (action === "local" || action === "remote") {
      const { a, remote } = input;
      if (
        cloudData(local) !== cloudData(input.local) ||
        running ||
        (old && old.key !== a.key)
      )
        throw Error("changed");
      const latest = await cloudRequest(a, "read");
      stable();
      if (
        latest.tag !== remote.tag ||
        cloudData(profileRead()) !== cloudData(local)
      )
        throw Error("changed");
      if (action === "local") {
        localStorage.rvRollback = JSON.stringify(remote.profile);
        local.time = Date.now();
        return commit(
          a.key,
          await cloudRequest(
            { ...a, tag: remote.tag, rev: remote.rev },
            "write",
            local,
          ),
          local.time,
        );
      }
      const next = {
        key: a.key,
        tag: remote.tag,
        rev: remote.rev,
        time: remote.profile.time,
        hash: await cloudHash(cloudData(remote.profile)),
      };
      stable();
      if (cloudData(profileRead()) !== cloudData(local)) throw Error("changed");
      replaceProfile(remote.profile);
      localStorage.rvSync = JSON.stringify(next);
      sessionStorage.removeItem("mode");
      location.reload();
      return;
    }
    const a = action === "join" && !old ? { key: input } : old;
    if (!a || !/^[\w-]{43}$/.test(a.key)) throw Error("key");
    if (auto && hash === a.hash && a.changed && !input) {
      stable();
      if (cloudData(profileRead()) !== cloudData(local)) return cloudQueue();
      delete a.changed;
      localStorage.rvSync = JSON.stringify(a);
      return;
    }
    if (auto && hash !== a.hash) {
      try {
        return commit(a.key, await cloudRequest(a, "write", local), local.time);
      } catch (e) {
        if (e.message !== "409") throw e;
      }
    }
    const r = await cloudRequest(a, "read");
    stable();
    if (hash === (await cloudHash(cloudData(r.profile))))
      return commit(a.key, r, r.profile.time);
    if (old && r.tag === a.tag && hash !== a.hash)
      return commit(a.key, await cloudRequest(a, "write", local), local.time);
    if (old) {
      const now = cloudState();
      now.conflict = true;
      localStorage.rvSync = JSON.stringify(now);
    }
    if (auto) {
      toast("Есть другая версия · Летопись → Облако");
      return show("Сверьте версии перед продолжением.");
    }
    cloudCompare(a, r, local);
  } catch (e) {
    const msg =
      {
        404: "Копия не найдена. Проверьте ключ или отключите удалённую копию.",
        409: "Облако изменилось. Сверьте версии ещё раз.",
        changed: "Сохранение изменилось. Повторите сверку.",
        key: "Проверьте ключ из 43 символов.",
        size: "Профиль слишком большой. Скачайте файл.",
      }[e.message] ||
      "Сверка не удалась. Проверьте сеть и сохранение. Местная игра доступна.";
    show(msg);
    if (auto && old?.changed && navigator.onLine && !input)
      cloudTimer = setTimeout(() => cloudRun("auto", true), 60000);
  } finally {
    cloudBusy = false;
  }
}
window.addEventListener("online", () => cloudRun("auto", true));
window.addEventListener("load", () => {
  if (cloudState()) {
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => cloudRun("auto", true), 1200);
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && cloudState()) cloudRun("auto", true);
});
