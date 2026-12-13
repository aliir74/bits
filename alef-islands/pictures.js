// Original 24-pixel illustrations. Signs, word cards and quiz answers share
// one visual vocabulary, including on devices without color emoji fonts.
const pictures = new Map();
function picture(id) {
  if (!pictures.has(id)) pictures.set(id, paintPicture(id));
  const copy = surface(26);
  copy.drawImage(pictures.get(id), 0, 0);
  copy.canvas.className = "picture";
  copy.canvas.setAttribute("aria-hidden", "true");
  return copy.canvas;
}
function paintPicture(id) {
  const g = surface(26);
  g.translate(1, 1);
  const ink = "#282338",
    brown = "#86432b",
    tan = "#ce8047",
    cream = "#ffdf9e",
    gold = "#ffad24",
    yellow = "#ffe557",
    white = "#fff9e7",
    ice = "#c2eeff",
    sky = "#54ccff",
    sea = "#2078cd",
    navy = "#37477b",
    teal = "#1b988e",
    green = "#68c844",
    leaf = "#2b8746",
    red = "#dc3449",
    pink = "#ff9398",
    orange = "#ff7b2a",
    purple = "#9153d7",
    lilac = "#cc9df1",
    ash = "#94a3ba";
  function rect(c, x, y, w = 1, h = 1) {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function line(c, x, y, a, b, w = 1) {
    let d = Math.max(1, Math.abs(a - x), Math.abs(b - y));
    for (let i = 0; i <= d; i++) rect(c, x + ((a - x) * i) / d, y + ((b - y) * i) / d, w, w);
  }
  function oval(c, x, y, w, h = w) {
    for (let j = 0; j < h; j++) {
      const edge = Math.round((w * (1 - Math.sqrt(1 - (((j + 0.5) / h) * 2 - 1) ** 2))) / 2);
      rect(c, x + edge, y + j, Math.max(1, w - edge * 2));
    }
  }
  function tri(c, x, y, w, h) {
    for (let k = 0; k < h; k++) {
      let r = Math.round((w * k) / (h - 1));
      rect(c, x - r, y + k, 1 + 2 * r);
    }
  }
  const eye = (x, y) => {
    rect(ink, x, y, 2, 3);
    rect(white, x, y);
  };
  const shine = (x, y) => {
    rect(white, x, y, 2, 2);
    rect(white, x + 2, y - 1, 2);
  };
  const sprout = (x, y) => {
    rect(brown, x, y - 2, 2, 6);
    oval(leaf, x + 2, y - 3, 6, 4);
    line(green, x + 2, y, x + 6, y - 2);
  };
  const fruit = (c, c2) => {
    oval(c2, 3, 6, 18, 16);
    oval(c, 3, 5, 16, 15);
    sprout(11, 4);
    shine(6, 9);
  };
  const cloud = () => {
    oval(ash, 2, 8, 20, 7);
    oval(white, 2, 7, 20, 6);
    oval(white, 6, 3, 11, 8);
    rect(ice, 4, 12, 15, 2);
  };
  const waves = (y) => {
    for (let x = 1; x < 22; x += 7) {
      line(sky, x, y, x + 3, y - 2, 2);
      line(sky, x + 3, y - 2, x + 5, y, 2);
      rect(ice, x + 2, y - 2, 3);
    }
  };
  const stem = () => {
    rect(leaf, 11, 11, 2, 11);
    oval(green, 4, 15, 7, 4);
    oval(leaf, 13, 14, 7, 4);
  };
  const face = (c, ear = c) => {
    for (const x of [3, 14]) {
      tri(ear, x + 3, 2, 3, 7);
      tri(pink, x + 3, 5, 1, 3);
    }
    oval(c, 3, 6, 18, 15);
    oval(cream, 7, 14, 10, 6);
    eye(7, 10);
    eye(15, 10);
    rect(ink, 10, 14, 4, 2);
    rect(ink, 11, 16, 2);
  };
  const rays = (c, x, y, r) => {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      line(
        c,
        x + Math.round(Math.cos(a) * (r - 1)),
        y + Math.round(Math.sin(a) * (r - 1)),
        x + Math.round(Math.cos(a) * r),
        y + Math.round(Math.sin(a) * r),
        2,
      );
    }
  };
  const flake = (x, y) => {
    rect(ice, x, y - 1, 1, 3);
    rect(white, x - 1, y, 3);
  };
  const pane = (x, y) => {
    rect(sea, x, y, 6, 6);
    rect(sky, x, y, 6, 5);
    line(ice, x, y + 3, x + 3, y);
    rect(white, x + 2, y + 3);
  };
  switch (id) {
    case "water":
      tri(sea, 12, 1, 8, 13);
      oval(sea, 4, 9, 17, 14);
      tri(sky, 12, 2, 7, 12);
      oval(sky, 5, 9, 14, 11);
      rect(ice, 7, 11, 2, 5);
      shine(8, 10);
      rect(ice, 10, 18, 5);
      break;
    case "apple":
      fruit("#ff4547", "#c01e3d");
      oval("#ff4547", 3, 5, 9, 7);
      oval("#ef2940", 13, 5, 8, 8);
      rect(brown, 11, 2, 2, 6);
      oval(green, 13, 1, 6, 4);
      shine(6, 9);
      break;
    case "ball":
      oval(ash, 2, 2, 20);
      oval(white, 2, 2, 18);
      for (const [x, y] of [
        [3, 7],
        [12, 2],
        [19, 8],
        [16, 18],
        [7, 18],
      ]) {
        line(ash, 11, 11, x, y);
        rect(ink, x - 1, y, 4, 2);
        rect(ink, x, y - 1, 2, 4);
      }
      oval(ink, 8, 8, 7, 7);
      rect(ink, 9, 9, 5, 5);
      break;
    case "flower":
      stem();
      for (const [x, y] of [
        [8, 1],
        [3, 5],
        [13, 5],
        [5, 10],
        [11, 10],
      ]) {
        oval(red, x, y, 7, 6);
        oval(pink, x + 1, y, 5, 3);
      }
      oval(gold, 8, 6, 7, 6);
      rect(yellow, 9, 7, 4, 3);
      break;
    case "bread":
      oval(brown, 2, 6, 20, 14);
      rect(tan, 2, 11, 20, 6);
      oval(gold, 2, 5, 20, 11);
      rect(cream, 5, 14, 14);
      for (const x of [6, 11, 16]) line(cream, x, 7, x - 2, 10, 2);
      break;
    case "sun":
      rays(gold, 11, 11, 10);
      oval(orange, 5, 5, 14);
      oval(yellow, 5, 5, 13, 12);
      shine(8, 8);
      break;
    case "dog":
      face(tan);
      oval(brown, 1, 5, 5, 10);
      oval(brown, 18, 5, 5, 10);
      rect(pink, 11, 17, 2, 4);
      break;
    case "cat":
      face(gold);
      for (let x of [9, 12, 15]) rect(tan, x, 6, 1, 3);
      for (let x of [1, 17]) {
        rect(ink, x, 14, 6);
        rect(ink, x, 16, 6);
      }
      rect(pink, 11, 14, 2);
      break;
    case "horse":
      rect(brown, 7, 4, 10, 5);
      rect(brown, 5, 7, 6, 14);
      tri(tan, 13, 1, 2, 6);
      tri(tan, 7, 2, 2, 6);
      rect(tan, 8, 7, 10, 14);
      oval(tan, 10, 5, 9, 10);
      oval(cream, 12, 12, 10, 7);
      rect(brown, 19, 14, 2, 2);
      eye(14, 8);
      rect(white, 11, 6, 2, 5);
      break;
    case "rabbit":
      for (let x of [5, 14]) {
        oval(white, x, 1, 5, 12);
        rect(pink, x + 2, 2, 2, 7);
      }
      oval(white, 4, 9, 16, 13);
      eye(7, 13);
      eye(15, 13);
      rect(pink, 10, 16, 4, 2);
      rect(ash, 11, 18, 1, 2);
      break;
    case "fox":
      face(orange, ink);
      for (let d = 0; d < 5; d++) {
        rect(white, 3 + d, 13 + d, 4, 2);
        rect(white, 17 - d, 13 + d, 4, 2);
      }
      oval(ink, 10, 17, 4, 3);
      rect(orange, 11, 14, 2, 3);
      break;
    case "parrot":
    case "bird": {
      const exotic = id === "parrot",
        c = exotic ? green : sky;
      line(exotic ? red : navy, 8, 14, 2, 20, 3);
      rect(gold, 12, 17, 2, 4);
      rect(gold, 8, 17, 2, 4);
      oval(c, 5, 6, 13, 13);
      oval(exotic ? gold : cream, 12, 10, 6, 8);
      oval(c, 9, 2, 11, 11);
      oval(exotic ? red : sea, 4, 10, 9, 6);
      rect(exotic ? yellow : ice, 6, 12, 5);
      rect(exotic ? red : orange, 18, 7, 5, 3);
      eye(15, 5);
      if (exotic) {
        rect(orange, 20, 10, 2, 2);
        rect(green, 11, 1, 2, 3);
      }
      break;
    }
    case "fish":
      for (let k = 0; k < 5; k++) rect(orange, 1 + k, 7 + k, 1, 11 - 2 * k);
      oval(orange, 5, 6, 17, 12);
      tri(gold, 12, 3, 4, 5);
      rect(white, 10, 7, 3, 10);
      eye(17, 9);
      rect(gold, 6, 10, 2, 6);
      oval(red, 11, 13, 5, 3);
      break;
    case "sea":
      oval(gold, 11, 3, 10);
      rect(sea, 1, 11, 22, 9);
      waves(11);
      waves(16);
      rect(sky, 3, 20, 18, 2);
      break;
    case "boat":
      rect(brown, 11, 2, 2, 14);
      for (let i = 1; i <= 9; i++) {
        rect(white, 11 - i, 4 + i, i);
        rect(red, 13, 4 + i, i);
      }
      rect(cream, 2, 15, 20, 2);
      rect(brown, 4, 17, 16, 3);
      rect(tan, 6, 18, 11);
      waves(21);
      break;
    case "shell":
      for (let k = 0; k < 7; k++) {
        line("#f87e85", 10, 17, 2 + k * 3, 6 + Math.abs(3 - k), 3);
        oval(pink, 1 + k * 3, 3 + Math.abs(3 - k), 4, 6);
      }
      for (let i = 0; i < 6; i++) line(cream, 11, 18, 4 + i * 3, 8, 1);
      rect(pink, 7, 18, 10, 4);
      oval(white, 9, 13, 6, 6);
      break;
    case "whale":
      oval(sea, 1, 7, 17, 13);
      oval(sky, 1, 7, 16, 11);
      oval(ice, 2, 14, 14, 5);
      line(sea, 14, 17, 20, 11, 3);
      oval(sea, 16, 9, 4, 5);
      rect(sky, 20, 8, 3, 5);
      eye(5, 11);
      rect(sea, 11, 15, 4, 2);
      line(sky, 10, 5, 8, 2, 2);
      line(sky, 11, 5, 13, 2, 2);
      break;
    case "crab":
      for (const x of [2, 18]) {
        for (let y = 12; y < 20; y += 3) rect(red, x, y, 5, 2);
        rect(orange, x, 6, 4, 4);
        rect(orange, x - 1, 3, 2, 5);
        rect(red, x + 3, 3, 2, 5);
      }
      oval(red, 5, 9, 14, 10);
      rect(orange, 7, 10, 10, 3);
      eye(8, 7);
      eye(14, 7);
      rect(white, 10, 14, 4);
      break;
    case "banana":
      for (let i = 0; i < 3; i++) {
        const c = [orange, gold, yellow][i];
        line(c, 15, 5, 14 - i * 2, 11, 5);
        line(c, 14 - i * 2, 11, 8 - i * 2, 15, 5);
        rect(c, 3, 15, 7, 4);
      }
      rect(brown, 16, 2, 3, 4);
      rect(tan, 2, 14, 2, 3);
      rect(white, 6, 16, 4);
      break;
    case "pomegranate":
      fruit(red, "#b12b4e");
      rect(red, 8, 2, 8, 5);
      for (let x = 8; x < 16; x += 3) rect(red, x, 1, 2, 3);
      oval(cream, 9, 9, 12);
      for (let x = 11; x <= 17; x += 3)
        for (let y = 11; y <= 17; y += 3) oval("#c80d42", x, y, 2);
      break;
    case "grapes":
      sprout(11, 4);
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4 - j; i++) {
          const x = 2 + j * 2 + i * 5,
            y = 4 + j * 4;
          oval(navy, x, y, 6);
          oval(purple, x, y, 5);
          rect(lilac, x + 1, y + 1, 2);
        }
      break;
    case "peach":
      fruit(pink, "#f67951");
      oval("#ffb262", 3, 6, 10, 13);
      line("#f37762", 13, 8, 12, 17);
      shine(6, 9);
      break;
    case "orange":
      fruit(gold, orange);
      for (let x = 12; x < 18; x += 3) rect(orange, x, 15 + (x % 2), 2);
      break;
    case "carrot":
      for (let i = 0; i < 11; i++)
        line(
          i % 4 ? orange : gold,
          3 + i,
          20 - i,
          3 + Math.floor(i * 0.65),
          20 - i - Math.floor(i * 0.42),
          3,
        );
      line(orange, 5, 19, 15, 9, 4);
      line(green, 15, 7, 16, 2, 3);
      line(leaf, 16, 8, 21, 6, 2);
      line(green, 17, 6, 20, 2, 2);
      rect(cream, 10, 11, 3);
      break;
    case "tea":
      rect(white, 17, 10, 5, 2);
      rect(ice, 20, 11, 2, 5);
      rect(ice, 16, 15, 5, 2);
      rect(ice, 3, 9, 15, 9);
      rect(white, 4, 10, 10, 6);
      oval(tan, 3, 7, 15, 5);
      oval(brown, 5, 8, 11, 3);
      for (let x of [7, 12]) {
        rect(ice, x, 2, 2, 3);
        rect(white, x - 1, 4, 2, 2);
      }
      rect(white, 2, 19, 19, 2);
      rect(ash, 5, 21, 13);
      break;
    case "milk":
      rect(ice, 5, 6, 14, 16);
      rect(white, 6, 7, 10, 14);
      rect(sea, 8, 2, 10, 3);
      line(sky, 5, 7, 8, 4, 2);
      rect(sky, 5, 10, 14, 7);
      rect(sea, 15, 10, 4, 7);
      tri(white, 11, 11, 2, 4);
      rect(white, 10, 15, 3);
      break;
    case "honey":
      rect(tan, 6, 4, 12, 6);
      oval(orange, 3, 6, 18, 16);
      rect(gold, 4, 9, 14, 10);
      rect(cream, 4, 11, 16, 6);
      oval(brown, 9, 12, 6, 4);
      rect(yellow, 11, 12, 2, 4);
      rect(tan, 5, 2, 14, 4);
      rect(cream, 6, 3, 9);
      rect(yellow, 15, 6, 2, 5);
      break;
    case "cheese":
      for (let i = 0; i < 13; i++)
        rect(yellow, 3 + i, 12 - Math.round(i * 0.6), 1, 6 + Math.round(i * 0.6));
      rect(gold, 3, 12, 18, 7);
      rect(orange, 18, 10, 3, 9);
      rect(yellow, 15, 5, 3, 7);
      oval(orange, 6, 13, 4, 4);
      oval(orange, 12, 15, 3);
      oval(gold, 12, 8, 4, 2);
      break;
    case "dish":
      oval(sea, 1, 4, 22, 16);
      oval(white, 1, 4, 22, 14);
      oval(sky, 4, 6, 16, 10);
      oval(ice, 5, 7, 14, 8);
      rect(white, 7, 9, 6);
      rect(sea, 7, 19, 10, 2);
      break;
    case "icecream":
      for (let k = 0; k < 12; k++)
        rect(k % 3 ? tan : gold, 6 + (k >> 1), 11 + k, 12 - 2 * (k >> 1));
      oval(pink, 5, 2, 14, 12);
      oval(white, 4, 8, 16, 6);
      rect(cream, 6, 12, 12, 2);
      oval(red, 10, 1, 5, 4);
      rect(pink, 8, 11, 2, 5);
      break;

    case "door":
      rect(brown, 4, 1, 16, 22);
      rect(tan, 6, 3, 12, 20);
      rect(cream, 8, 5, 8, 7);
      rect(brown, 8, 14, 8, 6);
      rect(gold, 14, 12, 3, 3);
      break;
    case "house":
      rect(tan, 15, 3, 4, 7);
      rect(cream, 4, 10, 16, 12);
      tri(brown, 12, 2, 11, 10);
      tri(red, 12, 1, 10, 10);
      rect(orange, 11, 5, 2, 2);
      pane(6, 13);
      rect(brown, 14, 13, 4, 9);
      rect(gold, 15, 17);
      break;
    case "lamp":
      rect(tan, 11, 10, 2, 11);
      rect(brown, 6, 20, 12, 2);
      rect(gold, 8, 19, 8);
      for (let k = 0; k < 10; k++)
        rect(
          k === 9 ? orange : yellow,
          7 - Math.floor(k / 2),
          3 + k,
          10 + 2 * Math.floor(k / 2),
        );
      rect(white, 9, 5, 2, 5);
      rect(tan, 18, 12, 1, 4);
      rect(red, 17, 16, 3, 2);
      break;
    case "clock":
      oval(brown, 2, 2, 20);
      oval(gold, 2, 1, 20);
      oval(white, 4, 3, 16);
      for (const [x, y] of [
        [5, 10],
        [11, 4],
        [17, 10],
        [11, 16],
      ])
        rect(tan, x, y, 2, 2);
      rect(ink, 11, 6, 2, 6);
      line(ink, 11, 11, 15, 13, 2);
      rect(red, 11, 10, 2, 2);
      break;
    case "chair":
      rect(brown, 4, 2, 3, 20);
      rect(brown, 17, 2, 3, 20);
      rect(tan, 5, 3, 14, 6);
      rect(cream, 6, 4, 10);
      rect(red, 3, 12, 18, 5);
      rect(orange, 3, 12, 18, 2);
      break;
    case "window":
      rect(brown, 3, 2, 18, 19);
      for (const x of [5, 13]) for (const y of [4, 12]) pane(x, y);
      rect(tan, 1, 20, 22, 2);
      rect(cream, 2, 20, 19);
      break;
    case "moon":
      oval(gold, 2, 2, 19, 20);
      oval(yellow, 2, 2, 17, 18);
      g.save();
      g.globalCompositeOperation = "destination-out";
      oval(white, 9, 0, 15, 15);
      g.restore();
      flake(17, 7);
      flake(21, 2);
      break;
    case "cloud":
      cloud();
      oval(white, 4, 11, 16, 6);
      rect(ice, 6, 16, 12, 2);
      break;
    case "snow":
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * k) / 4;
        line(
          k % 2 ? sky : ice,
          11,
          11,
          11 + Math.round(10 * Math.cos(a)),
          11 + Math.round(10 * Math.sin(a)),
          2,
        );
        for (let t of [-1, 1])
          line(
            white,
            11 + Math.round(6 * Math.cos(a)),
            11 + Math.round(6 * Math.sin(a)),
            11 + Math.round(9 * Math.cos(a + 0.37 * t)),
            11 + Math.round(9 * Math.sin(a + 0.37 * t)),
            1,
          );
      }
      oval(white, 9, 9, 6);
      break;
    case "star":
      for (let j = 0; j < 10; j++) {
        const a = ((j - 2.5) * Math.PI) / 5,
          r = j % 2 ? 5 : 10;
        line(
          gold,
          10,
          10,
          Math.round(10 + Math.cos(a) * r),
          Math.round(10 + Math.sin(a) * r),
          3,
        );
      }
      tri(yellow, 12, 1, 6, 16);
      line(yellow, 3, 9, 17, 9, 4);
      line(gold, 10, 12, 4, 19, 3);
      line(gold, 11, 12, 17, 19, 3);
      shine(9, 10);
      break;
    case "rain":
      cloud();
      for (let x of [5, 11, 17]) line(sea, x, 16, x - 2, 20, 2);
      break;
    case "astronaut":
      rect(ash, 5, 10, 14, 10);
      rect(white, 7, 11, 10, 9);
      rect(ice, 3, 11, 3, 6);
      rect(ice, 18, 11, 3, 6);
      rect(white, 6, 18, 4, 5);
      rect(white, 14, 18, 4, 5);
      oval(white, 4, 1, 16, 13);
      oval(navy, 6, 3, 12, 9);
      shine(8, 6);
      rect(orange, 10, 15, 4, 3);
      rect(sky, 15, 6, 2, 3);
      break;
    case "bag":
      rect(navy, 8, 1, 8, 4);
      rect(orange, 4, 5, 16, 16);
      oval(red, 3, 3, 18, 13);
      rect(red, 4, 10, 16, 12);
      rect(gold, 6, 13, 12, 7);
      rect(cream, 6, 14, 12, 2);
      rect(sky, 9, 6, 6, 4);
      rect(cream, 11, 6, 2, 4);
      rect(navy, 2, 11, 2, 8);
      rect(navy, 20, 11, 2, 8);
      break;
    case "book":
      rect(navy, 3, 2, 17, 20);
      rect(teal, 4, 2, 16, 16);
      rect(gold, 6, 2, 2, 16);
      rect(white, 5, 18, 15, 3);
      rect(cream, 10, 6, 8, 5);
      rect(tan, 11, 8, 6);
      rect(red, 13, 18, 3, 5);
      break;
    case "pencil":
      line(orange, 4, 15, 16, 3, 5);
      line(yellow, 4, 15, 16, 3, 3);
      line(cream, 3, 19, 6, 16, 3);
      rect(ink, 2, 20, 2, 2);
      line(ash, 14, 5, 18, 9, 2);
      line(pink, 17, 2, 21, 6, 2);
      line(red, 18, 1, 22, 5, 1);
      break;
    case "paper":
      rect(white, 4, 2, 13, 20);
      rect(ice, 17, 6, 3, 16);
      rect(ash, 14, 2, 3, 5);
      line(ice, 14, 2, 18, 6, 2);
      for (let i = 0; i < 4; i++) rect(i === 0 ? red : sky, 6, 8 + i * 3, i === 3 ? 7 : 10);
      break;
    case "scissors":
      line(ice, 4, 2, 15, 15, 3);
      line(ash, 18, 2, 7, 15, 3);
      rect(tan, 11, 10, 2, 2);
      for (let x of [3, 13]) {
        oval(red, x, 14, 8);
        oval(white, x + 2, 16, 4);
      }
      break;
    case "triangle":
      tri(orange, 12, 2, 10, 19);
      tri(yellow, 12, 3, 8, 16);
      tri(white, 12, 9, 4, 8);
      break;
    case "tiger":
      oval(tan, 2, 2, 8);
      oval(tan, 14, 2, 8);
      face(orange);
      for (let x of [8, 11, 14]) rect(ink, x, 6, 2, 3);
      for (let y of [11, 14]) {
        rect(ink, 3, y, 3);
        rect(ink, 18, y, 3);
      }
      break;
    case "snake":
      oval(leaf, 2, 14, 20, 8);
      oval(green, 4, 13, 14, 6);
      rect(leaf, 8, 15, 6, 2);
      line(green, 15, 14, 12, 6, 4);
      oval(green, 6, 2, 12, 9);
      eye(8, 5);
      rect(red, 3, 9, 6);
      rect(yellow, 14, 9, 2, 3);
      break;
    case "elephant":
      for (const x of [1, 14]) {
        oval(ash, x, 4, 9, 13);
        oval(pink, x + 2, 6, 5, 9);
      }
      oval(ice, 5, 3, 14);
      eye(7, 9);
      eye(15, 9);
      rect(ash, 10, 12, 4, 10);
      rect(ice, 13, 19, 5, 3);
      rect(ice, 16, 16, 3, 4);
      rect(white, 7, 14, 2, 5);
      rect(white, 15, 14, 2, 3);
      break;
    case "giraffe":
      for (const x of [8, 14]) {
        rect(tan, x, 1, 2, 7);
        rect(brown, x - 1, 1, 4, 3);
      }
      oval(gold, 2, 5, 20, 5);
      rect(gold, 8, 8, 8, 15);
      oval(gold, 6, 5, 12, 12);
      oval(cream, 6, 12, 12, 6);
      eye(8, 9);
      eye(14, 9);
      rect(brown, 8, 18, 3, 3);
      rect(tan, 13, 20, 3, 3);
      rect(tan, 11, 6, 3, 3);
      break;
    case "snail":
      oval(green, 2, 16, 21, 5);
      rect(green, 16, 9, 5, 10);
      rect(leaf, 16, 4, 1, 6);
      rect(leaf, 21, 4, 1, 7);
      eye(15, 3);
      eye(20, 3);
      oval(tan, 1, 6, 15, 13);
      oval(gold, 2, 6, 13, 12);
      oval(brown, 4, 8, 9, 8);
      oval(cream, 5, 9, 6, 5);
      rect(tan, 7, 11, 4, 2);
      break;
    case "crown":
      rect(gold, 4, 12, 16, 8);
      for (const x of [3, 11, 19]) {
        line(yellow, x, 5, x === 3 ? 6 : x === 11 ? 11 : 16, 14, 3);
        rect(gold, x, 3, 3, 3);
      }
      tri(gold, 12, 5, 7, 10);
      rect(yellow, 4, 17, 16, 3);
      rect(red, 10, 12, 4, 4);
      rect(sky, 5, 13, 2, 2);
      rect(sky, 17, 13, 2, 2);
      break;
    case "key":
      line(gold, 5, 16, 15, 6, 3);
      line(yellow, 3, 18, 13, 8, 2);
      rect(gold, 4, 18, 5, 4);
      rect(gold, 9, 15, 3, 3);
      oval(gold, 10, 1, 12);
      oval(brown, 13, 4, 6);
      shine(12, 4);
      break;
    case "flag":
      rect(brown, 4, 2, 2, 21);
      rect(gold, 3, 1, 4, 3);
      rect(red, 6, 4, 9, 10);
      rect("#ad234b", 15, 6, 7, 10);
      rect(orange, 6, 4, 9, 2);
      rect(yellow, 9, 7, 4, 4);
      break;
    case "treasure":
      rect(brown, 3, 6, 18, 15);
      rect(tan, 4, 4, 16, 5);
      rect(ink, 3, 10, 18, 4);
      for (let x of [4, 9, 15]) oval(gold, x, 8, 5);
      rect(tan, 3, 13, 18, 6);
      for (let x of [5, 17]) rect(gold, x, 4, 2, 17);
      rect(yellow, 10, 12, 4, 5);
      rect(ink, 11, 13, 2, 2);
      shine(7, 6);
      break;
    case "fort":
      rect(ash, 2, 10, 20, 12);
      for (let x of [3, 15]) {
        rect(ice, x, 6, 6, 15);
        tri(red, x + 3, 1, 4, 7);
        rect(navy, x + 2, 10, 2, 4);
      }
      rect(brown, 10, 15, 4, 7);
      rect(gold, 11, 16, 2, 6);
      rect(red, 11, 4, 1, 6);
      rect(red, 12, 4, 4, 3);
      break;
    case "dragon":
      tri(gold, 9, 1, 2, 8);
      tri(gold, 16, 1, 2, 8);
      oval(green, 5, 5, 15, 14);
      line(leaf, 17, 16, 21, 19, 2);
      oval(leaf, 1, 11, 14, 9);
      rect(green, 2, 12, 12, 5);
      eye(9, 8);
      eye(15, 8);
      rect(ink, 4, 13, 2);
      rect(ink, 9, 13, 2);
      rect(white, 5, 17, 2, 4);
      rect(white, 10, 17, 2, 4);
      rect(red, 18, 5, 3, 6);
      break;
    default:
      throw Error("Missing illustration for " + id);
  }
  // The silhouette stays readable against both the sky and the light answer tiles.
  const pixels = g.getImageData(0, 0, 26, 26).data;
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = 0; y < 26; y++)
    for (let x = 0; x < 26; x++) {
      const i = 4 * (y * 26 + x) + 3;
      if (!pixels[i] && (pixels[i + 4] || pixels[i - 4] || pixels[i + 104] || pixels[i - 104]))
        rect(ink, x, y);
    }
  return g.canvas;
}
