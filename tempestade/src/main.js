import { duel, step, burst, dodge, order } from "./arena.js";
import { login } from "./auth.js";
import { catalog, buy, equip, defense } from "./economy.js";
import {
  heroes,
  actors,
  fresh,
  questIndex,
  quests,
  objective,
  visible,
  level,
  maxHp,
  attack,
  advance,
  gather,
  battle,
  intent,
  turn,
  drink,
  validate,
} from "./game.js";
import { openDB, store } from "./storage.js";
import { makeView } from "./view.js";
import { path, walkable } from "./path.js";

const $ = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog");
const keys = new Set();
let s = fresh(),
  saved = null,
  menu = true,
  route = [],
  target = null,
  yaw = 0.6,
  dirty = false,
  working = true,
  view,
  playing = true;
let notice = 0,
  last = 0,
  context;
try {
  view = makeView(document.querySelector("canvas"), go);
} catch (error) {
  $("db").textContent = "Falha gráfica. Recarregue em um navegador atualizado.";
  throw error;
}
function chime(base = 523) {
  if (!playing || !window.AudioContext) return;
  context ??= new AudioContext();
  context.resume();
  for (const [i, m] of [1, 1.5, 2].entries()) {
    const osc = context.createOscillator(),
      gain = context.createGain(),
      t = context.currentTime + i * 0.08;
    osc.frequency.value = base * m;
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    osc.connect(gain).connect(context.destination);
    osc.start(t);
    osc.stop(t + 0.45);
  }
}
function info(msg) {
  $("saved").textContent = msg;
  notice = performance.now() + 2400;
}
let saveRevision = 0,
  slot = null,
  guest = null,
  cloudError = "",
  syncing = false;
function setSlot(active, data) {
  ++saveRevision;
  slot = active;
  cloudError = "";
  syncing = false;
  saved = data;
  s = structuredClone(data ?? fresh());
  $("account").textContent = active ? "Sair da conta" : "Entrar ou criar conta";
  $("db").textContent = active ? "Conectado · " + slot.user.email : "";
  $("continue").hidden = !saved;
  $("new").className = saved ? "" : "primary";
}
function connected(active, data) {
  guest = saved;
  setSlot(active, data);
  if (!data && guest)
    show(
      "Seu progresso",
      "Sua conta ainda não tem um jogo salvo. Copiar a aventura deste dispositivo para a conta? A cópia local será preservada.",
      [["Copiar e continuar", () => enter(guest), "primary"], ["Agora não"]],
    );
}
async function logout() {
  if (syncing) {
    say("Sincronizando", "Aguarde a confirmação da nuvem antes de sair.");
    return;
  }
  $("account").disabled = true;
  try {
    await slot.db.auth.signOut({ scope: "local" });
  } finally {
    setSlot(null, guest);
    $("account").disabled = false;
  }
}
$("account").onclick = () => {
  if (!slot) login(connected, show, close);
  else if (cloudError)
    show(
      "Gravação pendente",
      "Exporte a partida antes de sair. As alterações que não chegaram à nuvem serão perdidas.",
      [["Exportar", download], ["Sair sem sincronizar", logout], ["Voltar"]],
    );
  else logout();
};
window.addEventListener("beforeunload", (e) => {
  if (syncing || cloudError) {
    e.preventDefault();
    e.returnValue = true;
  }
});

function save() {
  const revision = ++saveRevision;
  saved = structuredClone(s);
  dirty = false;
  if (slot) {
    syncing = true;
    info("Sincronizando…");
    slot
      .save(s)
      .then(() => {
        if (revision !== saveRevision) return;
        syncing = false;
        cloudError = "";
        info("✓ Salvo na nuvem");
        $("db").textContent = "Conectado · " + slot.user.email;
      })
      .catch((error) => {
        if (revision !== saveRevision) return;
        syncing = false;
        cloudError =
          error.message === "conflict"
            ? "Outra sessão gravou alterações. Exporte o jogo e entre novamente."
            : "Falha de sincronização. Exporte o jogo pelo menu.";
        $("db").textContent = cloudError;
        info(cloudError);
      });
    return;
  }
  if (!working) {
    info("Sem banco local • exporte no menu");
    return;
  }
  info("Salvando…");
  store(s)
    .then(() => {
      if (revision === saveRevision) info("✓ Salvo neste navegador");
    })
    .catch(() => {
      working = false;
      info("Falha ao salvar • exporte no menu");
    });
}
function update() {
  $("gold").textContent = "✦ " + s.gold + " moedas";
  $("name").textContent = heroes[s.hero].name + " · Nv. " + level(s);
  $("life").textContent = "♥ " + s.hp + "/" + maxHp(s);
  $("hp").max = maxHp(s);
  $("hp").value = s.hp;
  const title = document.createElement("strong");
  title.textContent =
    s.stage === 15 ? "✦ Ilhas restauradas" : "✦ " + quests[questIndex(s)];
  $("goal").replaceChildren(title, objective(s)[1] + " →");
}
function stop() {
  route = [];
  target = null;
  keys.clear();
}
function close() {
  dialog.close();
  keys.clear();
}
function show(title, content, buttons, locked = false) {
  stop();
  dialog.className = "";
  $("title").textContent = title;
  $("content").textContent = content;
  $("actions").replaceChildren();
  for (const [label, callback, cls, disabled, color] of buttons) {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = cls ?? "";
    if (color)
      b.style.setProperty("--c", "#" + color.toString(16).padStart(6, "0"));
    b.disabled = !!disabled;
    b.onclick = () => {
      close();
      callback?.();
    };
    $("actions").append(b);
  }
  dialog.oncancel = (e) => {
    if (locked) e.preventDefault();
  };
  if (!dialog.open) dialog.showModal();
}
function say(title, msg) {
  show(title, msg, [["Continuar", null, "primary"]]);
}
function commit(msg) {
  update();
  save();
  chime();
  if (msg) say("Diário atualizado", msg);
}
function enter(state) {
  s = structuredClone(state);
  menu = false;
  stop();
  $("cover").hidden = true;
  $("hud").hidden = false;
  update();
  if (!slot || JSON.stringify(s) !== JSON.stringify(saved)) save();
  chime(392);
}
function home() {
  stop();
  if (dirty || cloudError) save();
  menu = true;
  $("cover").hidden = false;
  $("hud").hidden = true;
  $("continue").hidden = false;
  $("new").className = "";
}
function choose() {
  show("Escolha seu caminho", "Cada viajante começa com duas poções.", [
    ...heroes.map((h, i) => [
      h.name +
        " · " +
        h.role +
        "\n♥ " +
        h.hp +
        " de vida   /   " +
        h.power +
        " de ataque",
      () => {
        enter(fresh(i));
        say(
          "O último barco",
          "A luz da ilha sumiu. Mira viu o que aconteceu.\n\nToque no nome dela ou no objetivo dourado para ir até lá. Você também pode clicar no chão ou usar WASD e as setas.",
        );
      },
      "hero",
      false,
      h.color,
    ]),
    ["Voltar"],
  ]);
}
$("new").onclick = () =>
  saved
    ? show(
        "Nova aventura",
        "Sua aventura atual será substituída ao escolher o novo personagem. Você pode exportá-la pelo menu do jogo antes de começar.",
        [["Escolher personagem", choose, "primary"], ["Voltar"]],
      )
    : choose();
$("continue").onclick = () => enter(saved);
function loadFile() {
  $("file").value = "";
  $("file").click();
}
$("import").onclick = loadFile;
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file) return;
  try {
    if (file.size > 32000) throw Error();
    const next = validate(JSON.parse(await file.text()));
    if (!walkable(next.x, next.z)) throw Error();
    show(
      "Importar aventura",
      heroes[next.hero].name +
        " · Nível " +
        level(next) +
        "\nEste arquivo substituirá o progresso atual.",
      [["Importar e jogar", () => enter(next), "primary"], ["Cancelar"]],
    );
  } catch {
    say(
      "Arquivo inválido",
      "Selecione um arquivo JSON exportado pelo Lúmen. Seu progresso foi preservado.",
    );
  }
};
function download() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  link.download = "lumen-aventura.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function options() {
  show(
    "Menu da ilha",
    "Clique no chão para andar ou use WASD. Toque no nome de um personagem para conversar.\n\nI abre a bolsa. J abre o diário. E segue a missão. A fonte recupera toda a vida.\n\n" +
      (slot
        ? cloudError ||
          (syncing ? "Sincronizando…" : "Progresso salvo no Supabase.")
        : working
          ? "Progresso salvo no banco deste navegador."
          : "Banco indisponível. Exporte antes de sair."),
    [
      ["Voltar ao jogo", null, "primary"],
      [
        playing ? "Desligar sons" : "Ligar sons",
        () => {
          playing = !playing;
          chime();
          options();
        },
      ],
      ["Exportar progresso", download],
      ["Tela inicial", home],
    ],
  );
}
function shop() {
  const list = Object.entries(catalog).map(([id, item]) => {
    const owned = s.owned.includes(id);
    const full = !item.slot && s.potions >= 30;
    const stat = item.attack
      ? "+" + item.attack + " ATQ"
      : item.defense
        ? "+" + item.defense + " DEF"
        : "+" + (s.hero === 3 ? 30 : 20) + " vida";
    return [
      item.name +
        "  ·  " +
        stat +
        "  /  " +
        (owned ? "Na bolsa" : full ? "Limite" : item.price + " ✦"),
      () => {
        if (buy(s, id)) {
          commit();
          info(item.slot ? "Equipado: " + item.name : "Poção adicionada");
        }
        shop();
      },
      "offer",
      owned || full || item.price > s.gold,
    ];
  });
  show(
    "Bazar de Sora",
    "✦ " +
      s.gold +
      " moedas · As compras de armas e armaduras já vêm equipadas.",
    [...list, ["Voltar"]],
  );
}
function wardrobe() {
  const list = s.owned.map((id) => {
    const item = catalog[id];
    return [
      (s[item.slot] === id ? "Retirar" : "Equipar") +
        " · " +
        item.name +
        "  +" +
        (item.attack ?? item.defense) +
        (item.attack ? " ATQ" : " DEF"),
      () => {
        equip(s, id);
        commit();
        wardrobe();
      },
    ];
  });
  show(
    "Equipamentos",
    "Ataque " +
      attack(s) +
      "  ·  Defesa " +
      defense(s) +
      (list.length ? "" : "\nVisite Sora para comprar seu primeiro item."),
    [...list, ["Visitar bazar", shop], ["Voltar", inventory]],
  );
}
function atlas() {
  const here =
    s.x < -12
      ? "Bosque Rubro"
      : s.x > 12
        ? "Geleira de Íris"
        : "Porto de Lúmen";
  show(
    "Mapa das ilhas",
    "Você está em " + here + ". Escolha um destino para seguir pela trilha.",
    [
      ["Bosque Rubro · Olmo", () => go("olmo")],
      ["Porto de Lúmen · Fonte", () => go("well")],
      ["Geleira de Íris · Vera", () => go("vera")],
      ["Seguir missão", () => go(objective(s)[0]), "primary"],
      ["Voltar"],
    ],
  );
  const map = document.createElement("div");
  map.className = "atlas";
  for (const [label, tone, id] of [
    ["Bosque", "coral", "olmo"],
    ["Porto", "leaf", "well"],
    ["Geleira", "frost", "vera"],
  ]) {
    const mark = document.createElement("button");
    mark.className = tone;
    mark.textContent = (here.startsWith(label) ? "★ " : "") + label;
    mark.onclick = () => {
      close();
      go(id);
    };
    map.append(mark);
  }
  $("content").append(map);
}
$("shop").onclick = shop;
$("map").onclick = atlas;
function inventory() {
  const items = [
    "Poção de vida × " +
      s.potions +
      "   (+" +
      (s.hero === 3 ? 30 : 20) +
      " de vida)",
  ];
  if (s.stage === 1) items.push("Flor-lua × " + s.flowers.length);
  if (s.stage >= 2) items.push("Amuleto de Mira");
  if (s.stage === 4) items.push("Prisma bruto");
  if (s.stage >= 5) items.push("Prisma restaurado");
  if (s.stage >= 6) items.push("Chave das marés");
  if (s.stage >= 7) items.push("Coração do farol");
  if (s.stage >= 10) items.push("Semente do sol");
  if (s.stage >= 13) items.push("Selo de gelo");
  for (const id of s.owned)
    items.push(
      catalog[id].name + (s[catalog[id].slot] === id ? " · equipado" : ""),
    );
  show(
    "Bolsa de " + heroes[s.hero].name,
    heroes[s.hero].role +
      " · Ataque " +
      attack(s) +
      " · Vida " +
      s.hp +
      "/" +
      maxHp(s) +
      "\n\n" +
      items.join("\n"),
    [
      ["Equipamentos", wardrobe],
      [
        "Usar poção",
        () => {
          if (drink(s)) commit();
          inventory();
        },
        "primary",
        !s.potions || s.hp === maxHp(s),
      ],
      ["Voltar"],
    ],
  );
}
function journal() {
  show(
    "Diário de missões",
    quests
      .map(
        (q, i) =>
          (s.stage === 15 || i < questIndex(s)
            ? "✓ "
            : i === questIndex(s)
              ? "◆ "
              : "◇ ") + q,
      )
      .join("\n") +
      "\n\n" +
      objective(s)[1],
    [
      ["Seguir objetivo", () => go(objective(s)[0]), "primary"],
      ["Visitar a fonte", () => go("well")],
      ["Voltar"],
    ],
  );
}
$("inventory").onclick = inventory;
$("options").onclick = options;
$("quests").onclick = journal;
$("goal").onclick = () => go(objective(s)[0]);
$("rotate").onclick = view.rotate;
$("zoom").onclick = view.zoom;
let arena = null,
  stick = null;
const screen = document.querySelector("canvas");
function begin(id, perks = null) {
  stop();
  stick = null;
  arena = duel(id, s, perks);
  $("cover").hidden = $("hud").hidden = $("labels").hidden = true;
  $("ring").hidden = false;
  $("foe").textContent =
    (perks ? arena.rank + 1 + "/5 · " : "") + actors[id].name;
  chime(290);
}
function exitArena() {
  arena = null;
  stick = null;
  stop();
  $("ring").hidden = true;
  $("labels").hidden = false;
  $("cover").hidden = !menu;
  $("hud").hidden = menu;
}
function pauseArena() {
  if (!arena || dialog.open) return;
  stop();
  stick = null;
  show(
    "Pausa",
    "O ataque é automático. Esquive dos disparos e saia dos círculos vermelhos. Pegue os cristais para curar e recarregar a onda.",
    [
      ["Continuar", null, "primary"],
      ["Sair da arena", exitArena],
    ],
    true,
  );
}
$("rush").onclick = () =>
  show(
    "Prova dos cinco",
    "Vença cinco guardiões com Lia. Cada vitória libera um poder para a próxima luta. Sua campanha fica intacta.\n\nMova com WASD, setas ou arraste na tela. O ataque é automático. Use Espaço para esquivar e Q para destruir os projéteis. Recolha cristais turquesa para curar e recarregar.",
    [
      [
        "Enfrentar Bruma",
        () => begin("mist", { power: 0, heal: 0, wind: 0 }),
        "primary",
      ],
      ["Voltar"],
    ],
  );
$("pauseArena").onclick = pauseArena;
$("dodge").onclick = () => {
  if (arena && !arena.cool) {
    dodge(arena);
    chime(220);
  }
};
$("burst").onclick = () => {
  if (arena?.charge) {
    burst(arena);
    chime(660);
  }
};
screen.onpointerdown = (e) => {
  if (!arena) return;
  screen.setPointerCapture(e.pointerId);
  stick = { x: e.clientX, y: e.clientY, dx: 0, dz: 0 };
};
screen.onpointermove = (e) => {
  if (!stick) return;
  stick.dx = e.clientX - stick.x;
  stick.dz = e.clientY - stick.y;
  if (Math.hypot(stick.dx, stick.dz) < 6) stick.dx = stick.dz = 0;
};
screen.onlostpointercapture = () => (stick = null);
window.addEventListener("blur", pauseArena);
function playArena(dt) {
  const a = arena,
    { perks, id, rank, foe } = a;
  const down = (k, b) => Number(keys.has(k) || keys.has(b));
  const x = stick ? stick.dx : down("d", "arrowright") - down("a", "arrowleft");
  const z = stick ? stick.dz : down("s", "arrowdown") - down("w", "arrowup");
  const health = a.hp,
    energy = a.collect;
  let result;
  while (dt > 0 && !result) {
    const slice = Math.min(1 / 90, dt);
    result = step(a, slice, x, z);
    dt -= slice;
  }
  if (health > a.hp) chime(98);
  if (!energy && a.collect) chime(785);
  $("enemyHp").value = Math.max(0, foe.hp / foe.total);
  $("myHp").textContent = "♥ " + Math.max(0, a.hp) + " / " + a.max;
  $("dodge").textContent = a.cool
    ? "Esquiva · " + a.cool.toFixed(1)
    : "Esquiva · Espaço";
  $("burst").textContent = a.charge ? "Onda · Q" : "Pegue o cristal";
  $("hint").textContent = a.traps.length
    ? "Saia do círculo vermelho!"
    : a.t < 4
      ? "WASD ou arraste para mover"
      : "Cristais curam e recarregam a onda";
  view.arena(a);
  if (!result) return;
  exitArena();
  if (result === "loss") {
    show(
      "A maré virou",
      "O guardião resistiu. Atravesse os disparos com a esquiva e solte a onda perto de uma nova rajada.",
      [["Tentar de novo", () => begin(id, perks), "primary"], ["Voltar"]],
    );
    return;
  }
  chime(554);
  if (!perks) {
    s.hp = a.hp;
    advance(s, id);
    commit(
      "Vitória sobre " +
        actors[id].name +
        "! +45 moedas. " +
        objective(s)[1] +
        ".",
    );
    return;
  }
  if (rank === 4) {
    say(
      "Mestre das marés",
      "Os cinco guardiões caíram. Lia libertou o arquipélago!",
    );
    return;
  }
  const upgrade = (k) => () => {
    perks[k]++;
    begin(order[rank + 1], perks);
  };
  show(
    "Escolha uma bênção",
    "Próximo duelo contra " +
      actors[order[rank + 1]].name +
      ". A vida será restaurada.",
    [
      ["Sol · +2 de ataque", upgrade("power"), "primary"],
      ["Lua · +7 de vida", upgrade("heal")],
      ["Vento · esquiva mais rápida", upgrade("wind")],
      ["Encerrar prova"],
    ],
  );
}
function runeChest(
  sequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 3)),
) {
  const names = ["☀ Sol", "☾ Lua", "✦ Estrela"];
  const attempt = (i) =>
    show(
      "Fechadura astral",
      "Repita a sequência · " + i + "/4",
      names.map((name, j) => [
        name,
        () => {
          if (sequence[i] !== j) {
            show("O selo se fechou", "A ordem das runas importa.", [
              ["Rever sequência", () => runeChest(sequence)],
              ["Sair"],
            ]);
            return;
          }
          chime(400 + j * 155);
          if (i < 3) attempt(i + 1);
          else if (gather(s, "chest"))
            commit("Baú aberto! +30 moedas e três poções.");
        },
      ]),
    );
  show(
    "O cofre de Teo",
    "Memorize as quatro runas antes de abrir o selo.\n\n" +
      sequence.map((i) => names[i]).join("  ·  "),
    [["Abrir selo", () => attempt(0), "primary"], ["Voltar"]],
  );
}

function fight(b, log = "") {
  const enemy = actors[b.id];
  const action = (a) => {
    const d = Math.max(1, intent(b) - defense(s)),
      before = b.hp;
    const result = turn(s, b, a);
    update();
    if (result === "win") {
      commit(
        "Vitória! " +
          "+45 moedas. " +
          (b.id === "mist"
            ? "Você recuperou o prisma. Leve-o a Teo."
            : b.id === "warden"
              ? "Você recebeu o coração do farol e chegou ao nível 4."
              : objective(s)[1] + "."),
      );
      return;
    }
    if (result === "loss") {
      save();
      say(
        "De volta à fonte",
        "A corrente trouxe você de volta com a vida restaurada. Defenda-se antes do golpe pesado e contra-ataque.",
      );
      return;
    }
    chime(a === "guard" ? 260 : 165);
    fight(
      b,
      a === "guard"
        ? "Defesa! −1 de vida. Próximo ataque em dobro."
        : (a === "heal"
            ? "Poção usada."
            : "Você causou " + (before - b.hp) + " de dano.") +
            " Sofreu " +
            d +
            ".",
    );
  };
  show(
    enemy.name,
    (log ? log + "\n" : "") +
      (intent(b) >= 24 ? "Golpe pesado: " : "Próximo golpe inimigo: ") +
      Math.max(1, intent(b) - defense(s)) +
      " de dano.\nDefender reduz o dano para 1 e dobra o próximo ataque.",
    [
      [
        "Atacar · " + attack(s) * (b.charged ? 2 : 1) + " de dano",
        () => action("attack"),
        "primary",
      ],
      ["Defender", () => action("guard")],
      [
        "Poção +" + (s.hero === 3 ? 30 : 20) + " · " + s.potions,
        () => action("heal"),
        "",
        !s.potions || s.hp === maxHp(s),
      ],
      [
        "Recuar",
        () => {
          save();
          info("Combate encerrado");
        },
      ],
    ],
    true,
  );
  dialog.className = "duel";
  const panel = document.createElement("div");
  panel.className = "meters";
  for (const [name, hp, max] of [
    [enemy.name, b.hp, enemy.enemy],
    [heroes[s.hero].name, s.hp, maxHp(s)],
  ]) {
    const row = document.createElement("div");
    row.textContent = name + " · " + hp + " / " + max;
    const bar = document.createElement("progress");
    bar.max = max;
    bar.value = hp;
    bar.setAttribute("aria-label", name);
    row.append(bar);
    panel.append(row);
  }
  $("content").prepend(panel);
}
function interact(id) {
  if (!visible(s, id)) return;
  if (id === "sora") {
    shop();
    return;
  }
  if (id === "chest") return runeChest();
  if (gather(s, id)) {
    commit();
    info(
      id === "chest"
        ? "Baú aberto · +30 moedas e poções"
        : "Flor-lua • " + s.flowers.length + "/3",
    );
    return;
  }
  if (id === "well") {
    s.hp = maxHp(s);
    commit();
    say(
      "Fonte das marés",
      s.stage === 15
        ? "O porto voltou a brilhar. Todos chegaram em segurança."
        : "Vida restaurada. A água guarda o reflexo de um farol aceso.",
    );
    return;
  }
  if (id !== objective(s)[0] || s.stage === 15) {
    say(
      actors[id].name,
      {
        olmo: "O vento carrega pétalas do bosque até o porto.",
        vera: "A geleira guarda o último portal do arquipélago.",
        gate:
          s.stage === 15
            ? "O portal adormeceu."
            : "Uma força antiga protege este portal.",
        mira: "A água da fonte cura qualquer ferida.",
        teo: "Deixei suprimentos num baú atrás da minha antiga casa de telhado vermelho.",
        nara: "O mar devolve o que a ilha esquece.",
        light: "O farol segue iluminando o porto.",
      }[id],
    );
    return;
  }
  if (actors[id].enemy) {
    show(
      actors[id].name,
      "Ataque automático. Mova com WASD ou arraste. Espaço esquiva, Q dispara uma onda. Colete cristais para curar e recarregar.",
      [
        ["Entrar na arena", () => begin(id), "primary"],
        ["Combate por turnos", () => fight(battle(id))],
        ["Recuar"],
      ],
    );
    return;
  }
  const next = () => {
    advance(s, id);
    commit();
  };
  if (id === "gate") {
    next();
    say(
      "O arquipélago renasce",
      "O selo de gelo toca o portal. As raízes do bosque voltam a crescer e três sinos respondem ao farol.\n\n✦ 8 de 8 missões concluídas · Nível 7 ✦\nVocê pode continuar explorando as três ilhas.",
    );
    return;
  }
  if (id === "nara") {
    const wrong = () =>
      say(
        "Nara",
        "Pense no que a lua atrai e afasta da praia. Fale comigo para tentar de novo.",
      );
    show(
      "Nara",
      "A chave desperta com a resposta certa.\n\n“Sem pés, avanço na areia. Obedeço à lua e volto para o mar. Quem sou?”",
      [
        ["A sombra", wrong],
        [
          "A maré",
          () => {
            next();
            say(
              "Chave das marés",
              "O Guardião despertou. Defenda-se quando ele preparar um golpe de 24 pontos.",
            );
          },
        ],
        ["O vento", wrong],
        ["Voltar"],
      ],
    );
    return;
  }
  if (id === "light") {
    next();
    say(
      "O farol vive!",
      "Um facho dourado corta a névoa. Ao longe, os barcos respondem com três toques de sino. A frota está em casa.\n\n✦ Capítulo I concluído ✦\nUma mensagem chega do Bosque Rubro. Olmo precisa de você.",
    );
    return;
  }
  const lines = {
    8: [
      "O farol revelou uma sombra presa às raízes. Procure a semente do sol entre as árvores rosadas e leve-a até Espinheira.",
      "Investigar o bosque",
    ],
    9: [
      "A semente está quente. No reflexo da casca, você vê uma criatura enraizada no coração do bosque. Prepare seu equipamento no bazar.",
      "Recolher semente",
    ],
    11: [
      "A semente abriu uma fenda entre as ilhas. A Garra de gelo guarda o selo que mantém Eclipse preso. Recupere-o e feche o portal.",
      "Buscar o selo",
    ],
    0: [
      "A névoa engoliu nossa luz. Preciso de três flores-lua para preparar um amuleto. Elas crescem perto da costa.",
      "Aceitar missão",
    ],
    1: [
      "Seu amuleto está pronto. Leve estas duas poções e procure Teo no moinho. Ele sabe como consertar a lente.",
      "Entregar flores · Nível 2",
    ],
    2: [
      "Bruma roubou o prisma e fugiu para a costa leste. Recupere-o. Se precisar, há poções atrás da casa de telhado vermelho.",
      "Procurar Bruma",
    ],
    4: [
      "O prisma voltou a refletir a luz! Nara guarda a chave que abre o farol. Leve estas poções para a viagem.",
      "Restaurar prisma · Nível 3",
    ],
  };
  const [text, label] = lines[s.stage];
  show(actors[id].name, text, [[label, next, "primary"], ["Agora não"]]);
}
function go(id) {
  if (menu || dialog.open || !visible(s, id)) return;
  stop();
  target = id;
  route = path(s, actors[id], 1.65);
}
document.querySelector("canvas").onclick = (e) => {
  if (arena || menu || dialog.open) return;
  const at = view.ground(e);
  if (!at) return;
  for (const [id, a] of Object.entries(actors)) {
    if (visible(s, id) && Math.hypot(a.x - at.x, a.z - at.z) < 0.92) {
      go(id);
      return;
    }
  }
  stop();
  route = path(s, at);
};
window.addEventListener("keydown", (e) => {
  if (arena && !dialog.open) {
    e.preventDefault();
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "escape") pauseArena();
    else if (k === " ") $("dodge").click();
    else if (k === "q") $("burst").click();
    else keys.add(k);
    return;
  }
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || dialog.open || menu)
    return;
  const key = e.key.toLowerCase();
  if (
    [
      "w",
      "s",
      "a",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
    ].includes(key)
  ) {
    e.preventDefault();
    route = [];
    target = null;
    keys.add(key);
  } else
    ({
      m: atlas,
      e: () => go(objective(s)[0]),
      i: inventory,
      j: journal,
      escape: options,
    })[key]?.();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => {
  stop();
  if (dirty) save();
});
function move(dt) {
  let dx = 0,
    dz = 0;
  const pressed = (a, b) => Number(keys.has(a) || keys.has(b));
  if (keys.size) {
    const u = pressed("d", "arrowright") - pressed("a", "arrowleft"),
      v = pressed("s", "arrowdown") - pressed("w", "arrowup"),
      a = view.angle();
    dx = u * Math.cos(a) + v * Math.sin(a);
    dz = -u * Math.sin(a) + v * Math.cos(a);
  } else if (route.length) {
    // Spend the frame's entire movement budget, even across grid boundaries.
    let remaining = 7 * dt;
    while (route.length && remaining > 0) {
      const p = route[0],
        x = p.x - s.x,
        z = p.z - s.z;
      const distance = Math.hypot(x, z);
      if (distance > 0) yaw = Math.atan2(x, z);
      const fraction = distance === 0 ? 1 : Math.min(1, remaining / distance);
      const nextX = s.x + x * fraction,
        nextZ = s.z + z * fraction;
      if (!walkable(nextX, nextZ)) {
        stop();
        info("Caminho bloqueado");
        break;
      }
      s.x = nextX;
      s.z = nextZ;
      dirty = true;
      remaining -= distance;
      if (fraction === 1) route.shift();
    }
    return true;
  } else if (target) {
    const id = target;
    target = null;
    if (Math.hypot(s.x - actors[id].x, s.z - actors[id].z) < 2) interact(id);
    else info("Aproxime-se por outro lado");
  }
  const len = Math.hypot(dx, dz);
  if (!len) {
    if (dirty) save();
    return false;
  }
  yaw = Math.atan2(dx, dz);
  const step = Math.min(7 * dt, len) / len;
  const x = s.x + dx * step,
    z = s.z + dz * step;
  if (walkable(x, z)) {
    s.x = x;
    s.z = z;
  } else if (keys.size) {
    if (walkable(x, s.z)) s.x = x;
    else if (walkable(s.x, z)) s.z = z;
  } else {
    stop();
    info("Caminho bloqueado");
    return false;
  }
  dirty = true;
  return true;
}
function frame(now) {
  const dt = Math.min((now - last) / 1000, route.length ? 0.16 : 0.05);
  last = now;
  if (arena) {
    if (!dialog.open) playArena(dt);
    requestAnimationFrame(frame);
    return;
  }
  const walking = !menu && !dialog.open && move(dt);
  if (now > notice && !syncing)
    $("saved").textContent = cloudError ? "⚠ Nuvem pendente · veja Menu" : "";
  if (!dialog.open) view.frame(s, menu, now / 1000, walking, yaw);
  requestAnimationFrame(frame);
}
$("account").disabled = $("new").disabled = $("import").disabled = true;
requestAnimationFrame(frame);
openDB()
  .then((data) => {
    saved = data;
    if (data) {
      s = structuredClone(data);
      $("continue").hidden = false;
      $("new").className = "";
    }
  })
  .catch(() => {
    working = false;
    $("db").textContent =
      "Armazenamento indisponível. Exporte sua aventura pelo menu.";
  })
  .finally(() => {
    $("account").disabled = $("new").disabled = $("import").disabled = false;
  });
