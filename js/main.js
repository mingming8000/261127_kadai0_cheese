// =========================================================
// チーズアカデミーTOKYO v2c ― エディトリアル×遊びの演出（ライブラリなし）
// =========================================================

const root = document.documentElement;
const motion = root.classList.contains("motion");                     // 「動きを減らす」でない
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches; // マウスがある
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
const lerp = (a, b, t) => a + (b - a) * t;   // a から b へ、t の割合だけ近づける（なめらかに追いかける計算）


// ---------- 1. HERO の文字を1文字ずつ <span> に分ける ----------
let charIndex = 0;
document.querySelectorAll("[data-split]").forEach((word) => {
  const text = word.textContent;
  word.textContent = "";
  [...text].forEach((ch) => {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = ch;
    span.style.setProperty("--i", charIndex++);   // 2つの単語を通して、順番に遅らせる
    word.append(span);
  });
});


// ---------- 2. 画面に入ったら表示（IntersectionObserver） ----------
// 見出し（せり上がる）・ふわっと表示・巨大数字（塗りつぶし）を、同じしくみでまとめて扱う
const showTargets = document.querySelectorAll(".section-title, .reveal, .number-item");
document.querySelectorAll(".reveal").forEach((el) => {
  const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
  el.style.setProperty("--i", siblings.indexOf(el));
});
const showObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("is-visible");
    showObserver.unobserve(entry.target);
  });
}, { rootMargin: "0px 0px -12% 0px" });
showTargets.forEach((el) => showObserver.observe(el));


// ---------- 3. 流れる文字の帯：スクロールの速さで加速する ----------
// CSS アニメーションでは「スクロールの速さ」は使えないので、ここは JS で毎フレーム動かす
const tickers = [...document.querySelectorAll("[data-ticker]")].map((el) => ({
  track: el.querySelector(".ticker-track"),
  dir: Number(el.dataset.speed),   // 1 なら左へ、-0.8 なら右へ少し遅く
  x: 0,
  visible: false,
  el,
}));

let lastScrollY = window.scrollY;
let scrollBoost = 0;   // スクロールの勢い（だんだん弱まる）

window.addEventListener("scroll", () => {
  const delta = window.scrollY - lastScrollY;
  lastScrollY = window.scrollY;
  scrollBoost = clamp(scrollBoost + Math.abs(delta) * 0.15, 0, 18);
}, { passive: true });

if (motion) {
  // 画面に見えている帯だけ動かす（見えないところで計算しない）
  const tickerObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const t = tickers.find((tk) => tk.el === entry.target);
      t.visible = entry.isIntersecting;
    });
  });
  tickers.forEach((t) => tickerObserver.observe(t.el));

  let prev = performance.now();
  const tick = (now) => {
    const dt = Math.min((now - prev) / 16.67, 3);   // 60fps を 1 とした経過時間（PCの速さが違っても同じ速さに）
    prev = now;
    scrollBoost = lerp(scrollBoost, 0, 0.06 * dt);  // 勢いは少しずつ弱まる

    tickers.forEach((t) => {
      if (!t.visible) return;
      const half = t.track.scrollWidth / 2;          // 同じ文を2回並べているので、半分で1周
      t.x -= (1.2 + scrollBoost) * t.dir * dt;
      if (t.x <= -half) t.x += half;                 // 1周分ずれたら戻す＝切れ目なくループ
      if (t.x > 0) t.x -= half;
      t.track.style.setProperty("--x", `${t.x}px`);
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}


// ---------- 4. マウスの演出（マウスがあり、動きを減らす設定でないときだけ） ----------
if (motion && finePointer) {
  root.classList.add("has-cursor");

  // 4-1. カーソルの丸：マウスに「少し遅れて」付いてくる
  const cursor = document.querySelector(".cursor");
  const cursorLabel = cursor.querySelector(".cursor-label");
  const mouse = { x: -100, y: -100 };
  const pos = { x: -100, y: -100 };

  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  // リンクやボタンに乗ったら丸を大きく。data-cursor があれば文字も出す
  document.addEventListener("pointerover", (e) => {
    const target = e.target.closest("a, button, label, input, select, textarea, [data-cursor]");
    cursor.classList.toggle("is-hover", Boolean(target));
    const label = target?.closest("[data-cursor]")?.dataset.cursor;
    cursor.classList.toggle("has-label", Boolean(label));
    if (label) cursorLabel.textContent = label;
  });

  // 4-2. コースの行に乗ると、写真がマウスに付いてくる
  const courseList = document.querySelector(".course-list");
  const floatImage = document.querySelector(".float-image");
  const floatImg = floatImage.querySelector("img");
  const floatPos = { x: 0, y: 0, r: 0 };

  courseList.querySelectorAll(".course-row").forEach((row) => {
    row.addEventListener("pointerenter", () => {
      floatImg.src = row.dataset.image;
      floatImage.classList.add("is-active");
    });
  });
  courseList.addEventListener("pointerleave", () => floatImage.classList.remove("is-active"));

  // 毎フレーム、目標（マウス）に向かって少しずつ近づける
  const follow = () => {
    pos.x = lerp(pos.x, mouse.x, 0.22);
    pos.y = lerp(pos.y, mouse.y, 0.22);
    cursor.style.setProperty("--cx", `${pos.x}px`);
    cursor.style.setProperty("--cy", `${pos.y}px`);

    const prevX = floatPos.x;
    floatPos.x = lerp(floatPos.x, mouse.x, 0.12);
    floatPos.y = lerp(floatPos.y, mouse.y, 0.12);
    // 横に速く動かすほど、写真が傾く
    floatPos.r = lerp(floatPos.r, clamp((floatPos.x - prevX) * 0.6, -12, 12), 0.1);
    floatImage.style.setProperty("--fx", `${floatPos.x}px`);
    floatImage.style.setProperty("--fy", `${floatPos.y}px`);
    floatImage.style.setProperty("--fr", `${floatPos.r}deg`);
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);

  // 4-3. HERO のチーズの穴：マウス位置（-1〜1）に、穴ごとの深さ（data-depth）を掛けて動かす
  const hero = document.querySelector(".hero");
  hero.querySelectorAll(".hole").forEach((hole) => hole.style.setProperty("--d", hole.dataset.depth));
  hero.addEventListener("pointermove", (e) => {
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", (((e.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
    hero.style.setProperty("--my", (((e.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
  });

  // 4-4. マグネットボタン：マウスの方へ少し引き寄せられる
  document.querySelectorAll(".magnetic").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - (rect.left + rect.width / 2);
      const y = e.clientY - (rect.top + rect.height / 2);
      el.style.setProperty("--tx", `${x * 0.3}px`);
      el.style.setProperty("--ty", `${y * 0.3}px`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--tx", "0px");
      el.style.setProperty("--ty", "0px");
    });
  });
}


// ---------- 5. 全画面メニュー ----------
const menu = document.getElementById("menu");
const menuButton = document.querySelector(".menu-button");
const menuButtonText = menuButton.querySelector(".menu-button-text");
const menuLinks = menu.querySelectorAll("a");
const pageParts = [document.querySelector("main"), document.querySelector("footer")];

menuLinks.forEach((a, i) => a.style.setProperty("--i", i));

const openMenu = () => {
  menu.hidden = false;
  // hidden を外した直後だと開くアニメーションが効かないので、1フレーム待ってから .is-open
  requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open")));
  menuButton.setAttribute("aria-expanded", "true");
  menuButtonText.textContent = "Close";
  document.body.style.overflow = "hidden";
  // inert：メニューの後ろのページを「操作できない・読み上げない」状態にする（Tabで後ろに行かない）
  pageParts.forEach((el) => (el.inert = true));
  menuLinks[0].focus({ preventScroll: true });
};

const closeMenu = ({ returnFocus = true } = {}) => {
  menu.classList.remove("is-open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButtonText.textContent = "Menu";
  document.body.style.overflow = "";
  pageParts.forEach((el) => (el.inert = false));
  // 閉じるアニメーションが終わってから hidden にする
  const hide = () => { if (!menu.classList.contains("is-open")) menu.hidden = true; };
  if (motion) setTimeout(hide, 800);
  else hide();
  if (returnFocus) menuButton.focus();
};

menuButton.addEventListener("click", () => {
  if (menuButton.getAttribute("aria-expanded") === "true") closeMenu();
  else openMenu();
});
menuLinks.forEach((a) => a.addEventListener("click", () => closeMenu({ returnFocus: false })));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") closeMenu();
});


// ---------- 6. お問い合わせフォーム（送らずに確認だけ） ----------
const form = document.getElementById("contact-form");
const statusEl = document.getElementById("form-status");
const detail = document.getElementById("detail");
const detailCount = document.getElementById("detail-count");

detail.addEventListener("input", () => {
  detailCount.textContent = `${detail.value.length} / ${detail.maxLength}文字`;
});

const messageFor = (input) => {
  const v = input.validity;
  if (v.valueMissing) return "入力してください。";
  if (v.typeMismatch) return "メールアドレスの形で入力してください（例：sample@example.com）。";
  if (v.patternMismatch) return "カタカナで入力してください。";
  return "";
};
const validateField = (input) => {
  const message = messageFor(input);
  document.getElementById(`${input.id}-error`).textContent = message;
  if (message) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  return !message;
};
const checkedInputs = [...form.querySelectorAll("input[required], input[pattern]")];
checkedInputs.forEach((input) => {
  input.addEventListener("blur", () => validateField(input));
  input.addEventListener("input", () => {
    if (input.hasAttribute("aria-invalid")) validateField(input);
  });
});

form.addEventListener("submit", (e) => {
  e.preventDefault(); // 架空の学校なので実際には送らない
  const allOk = checkedInputs.map(validateField).every(Boolean);
  if (!allOk) {
    statusEl.textContent = "入力内容をご確認ください。";
    checkedInputs.find((input) => input.hasAttribute("aria-invalid")).focus();
    return;
  }
  statusEl.textContent = `${form.elements.name.value.trim()} 様、ありがとうございます！（デモのため実際には送信されません）`;
  form.reset();
  detailCount.textContent = `0 / ${detail.maxLength}文字`;
});


// ---------- 7. Movie：画面に入っている間だけ、音なしで再生する ----------
// 動きを減らす設定の人には自動再生しない（ポスター画像のまま。コントロールで自分で再生できる）
if (motion) {
  const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const video = entry.target;
      if (entry.isIntersecting) {
        video.muted = true;               // 音なしなら、ブラウザが自動再生を許してくれる
        video.play().catch(() => {});     // それでも止められたら何もしない（ポスターのまま）
      } else {
        video.pause();                    // 画面から出たら止める＝見ていない動画で電池や通信を使わない
      }
    });
  }, { threshold: 0.5 });                 // 半分以上見えたら再生
  document.querySelectorAll("video[data-autoplay]").forEach((video) => videoObserver.observe(video));
}
