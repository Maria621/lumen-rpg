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
let saveRevision = 0;
function save() {
  const revision = ++saveRevision;
  saved = structuredClone(s);
  dirty = false;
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
  $("name").textContent = heroes[s.hero].name + " · Nv. " + level(s);
  $("life").textContent = "♥ " + s.hp + "/" + maxHp(s);
  $("hp").max = maxHp(s);
  $("hp").value = s.hp;
  const title = document.createElement("strong");
  title.textContent =
    s.stage === 8 ? "✦ Ilha restaurada" : "✦ " + quests[questIndex(s)];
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
  save();
  chime(392);
}
function home() {
  stop();
  save();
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
      (working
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
function inventory() {
  const items = ["Poção de vida × " + s.potions + "   (+20 de vida)"];
  if (s.stage === 1) items.push("Flor-lua × " + s.flowers.length);
  if (s.stage >= 2) items.push("Amuleto de Mira");
  if (s.stage === 4) items.push("Prisma bruto");
  if (s.stage >= 5) items.push("Prisma restaurado");
  if (s.stage >= 6) items.push("Chave das marés");
  if (s.stage >= 7) items.push("Coração do farol");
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
          (s.stage === 8 || i < questIndex(s)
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
function fight(b, log = "") {
  const enemy = actors[b.id];
  const action = (a) => {
    const d = intent(b),
      before = b.hp;
    const result = turn(s, b, a);
    update();
    if (result === "win") {
      commit(
        "Vitória! " +
          (b.id === "mist"
            ? "Você recuperou o prisma. Leve-o a Teo."
            : "Você recebeu o coração do farol e chegou ao nível 4."),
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
    "Inimigo · " +
      b.hp +
      " / " +
      enemy.enemy +
      " ♥\n" +
      heroes[s.hero].name +
      " · " +
      s.hp +
      " / " +
      maxHp(s) +
      " ♥\n\n" +
      (log ? log + "\n" : "") +
      "Próximo golpe inimigo: " +
      intent(b) +
      " de dano.\nDefender reduz o dano para 1 e dobra o próximo ataque.",
    [
      [
        "Atacar · " + attack(s) * (b.charged ? 2 : 1) + " de dano",
        () => action("attack"),
        "primary",
      ],
      ["Defender", () => action("guard")],
      [
        "Poção +20 · " + s.potions,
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
}
function interact(id) {
  if (!visible(s, id)) return;
  if (gather(s, id)) {
    commit();
    info(
      id === "chest" ? "+3 poções" : "Flor-lua • " + s.flowers.length + "/3",
    );
    return;
  }
  if (id === "well") {
    s.hp = maxHp(s);
    commit();
    say(
      "Fonte das marés",
      s.stage === 8
        ? "O porto voltou a brilhar. Todos chegaram em segurança."
        : "Vida restaurada. A água guarda o reflexo de um farol aceso.",
    );
    return;
  }
  if (id !== objective(s)[0] || s.stage === 8) {
    say(
      actors[id].name,
      {
        mira: "A água da fonte cura qualquer ferida.",
        teo: "Deixei suprimentos num baú atrás da minha antiga casa de telhado vermelho.",
        nara: "O mar devolve o que a ilha esquece.",
        light: "O farol segue iluminando o porto.",
      }[id],
    );
    return;
  }
  if (actors[id].enemy) {
    fight(battle(id));
    return;
  }
  const next = () => {
    advance(s, id);
    commit();
  };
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
      "Um facho dourado corta a névoa. Ao longe, os barcos respondem com três toques de sino. A frota está em casa.\n\n✦ 4 de 4 missões concluídas ✦\nA ilha continua aberta para explorar.",
    );
    return;
  }
  const lines = {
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
  if (menu || dialog.open) return;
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
    dx = route[0].x - s.x;
    dz = route[0].z - s.z;
    if (Math.hypot(dx, dz) < 0.045) {
      s.x = route[0].x;
      s.z = route[0].z;
      route.shift();
      return true;
    }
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
  const step = Math.min(4.8 * dt, len) / len;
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
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const walking = !menu && !dialog.open && move(dt);
  if (now > notice) $("saved").textContent = "";
  if (!dialog.open) view.frame(s, menu, now / 1000, walking, yaw);
  requestAnimationFrame(frame);
}
$("new").disabled = $("import").disabled = true;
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
    $("new").disabled = $("import").disabled = false;
  });
