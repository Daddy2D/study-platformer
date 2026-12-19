// ============================================
// СБОРКА ДЛЯ РАЗДАЧИ (file://)
// ============================================
// Делает самодостаточные HTML-файлы: игра, редактор, настройки, скины и выбор игрока.
// Скрипты собраны в один обычный (не модульный) файл, стили и картинки
// вложены внутрь. Такой комплект открывается двойным щелчком по
// index.html без сервера и без установки чего-либо.

import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const OUT_DIR = "dist-offline";
const SPRITES_DIR = "public/sprites";
const TOKENS_CSS = "docs/design/tokens.css";
const FONTS_CSS = "src/styles/fonts.css";

const MIME = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".gif": "image/gif"
};

const PAGES = [
  { html: "index.html", entry: "src/main.js", css: null, tokens: true },
  { html: "editor.html", entry: "src/editor-main.js", css: "src/styles/editor.css" },
  { html: "settings.html", entry: "src/settings-main.js", css: "src/styles/settings.css" },
  { html: "skin.html", entry: "src/skin-main.js", css: "src/styles/skins.css" },
  { html: "accounts.html", entry: "src/accounts-main.js", css: "src/styles/accounts.css" }
];

// Картинки превращаем в data URL: игра не зависит от папки sprites
function spriteReplacements() {
  return fs
    .readdirSync(SPRITES_DIR)
    .map(name => {
      const mime = MIME[path.extname(name)] || "application/octet-stream";
      const data = fs.readFileSync(path.join(SPRITES_DIR, name)).toString("base64");

      return {
        needle: `sprites/${name}`,
        replacement: `data:${mime};base64,${data}`
      };
    });
}

// Шрифты превращаем в data URL: file:// не должен зависеть от папки fonts
function inlineFonts(css) {
  return css.replace(/url\((["']?)([^"')]+\.woff2)\1\)/g, (match, quote, file) => {
    const fontPath = path.resolve(path.dirname(FONTS_CSS), file);
    const data = fs.readFileSync(fontPath).toString("base64");

    return `url(data:font/woff2;base64,${data})`;
  });
}

async function bundle(entry) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    target: ["es2020"],
    minify: true,
    legalComments: "none",
    charset: "utf8",
    outdir: OUT_DIR,
    write: false,
    plugins: [
      {
        // CSS в офлайне вставляется в HTML отдельно, esbuild его не трогает.
        name: "skip-css",
        setup(build) {
          build.onResolve({ filter: /\.css$/ }, args => ({
            path: args.path,
            namespace: "skip-css"
          }));
          build.onLoad(
            { filter: /.*/, namespace: "skip-css" },
            () => ({ contents: "", loader: "js" })
          );
        }
      }
    ]
  });

  return result.outputFiles.find(file => file.path.endsWith(".js")).text;
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const sprites = spriteReplacements();
  const tokens = fs.readFileSync(TOKENS_CSS, "utf8");
  const fonts = inlineFonts(fs.readFileSync(FONTS_CSS, "utf8"));
  const report = [];

  for (const page of PAGES) {
    let script = await bundle(page.entry);

    for (const sprite of sprites) {
      script = script.split(sprite.needle).join(sprite.replacement);
    }

    // Внутри <script> не должно встретиться </script>
    script = script.replace(/<\/script/gi, "<\\/script");

    let html = fs.readFileSync(page.html, "utf8");
    const before = html;

    html = html.replace(
      /<script type="module" src="[^"]+"><\/script>/,
      () => `<script>\n${script}\n</script>`
    );

    if (html === before) {
      throw new Error(`не нашёл скрипт точки входа в ${page.html}`);
    }

    if (page.css || page.tokens) {
      // В офлайне @import некуда вести: токены и шрифты вставляем в тот же <style>.
      const css = page.css
        ? fs
            .readFileSync(page.css, "utf8")
            .replace(/@import\s+["'][^"']*tokens\.css["'];?\s*/g, "")
            .replace(/@import\s+["'][^"']*fonts\.css["'];?\s*/g, "")
        : "";

      const styles = [tokens, fonts, css].filter(Boolean).join("\n");

      html = html.replace(
        "</head>",
        () => `  <style>\n${styles}\n</style>\n</head>`
      );
    }

    const target = path.join(OUT_DIR, page.html);

    if (page.html === "index.html" && !html.includes('id="touchControls"')) {
      throw new Error("в index.html пропала разметка экранных кнопок");
    }

    fs.writeFileSync(target, html, "utf8");
    report.push(`${page.html} — ${Math.round(html.length / 1024)} КБ`);
  }

  // Паки уже внутри игры, но кладём JSON рядом:
  // их можно перенести на другой компьютер.
  const packs = [
    { file: "serious-pack.json", out: "Серьёзные.json", label: "пилот длинного уровня" },
    { file: "trails-pack.json", out: "Затерянные тропы.json", label: "5 лабиринтов 64×40" }
  ];

  for (const pack of packs) {
    const source = path.join("src", "data", pack.file);

    if (fs.existsSync(source)) {
      fs.copyFileSync(source, path.join(OUT_DIR, pack.out));
      report.push(`${pack.out} — ${pack.label}`);
    }
  }

  fs.writeFileSync(
    path.join(OUT_DIR, "README.txt"),
    [
      "Мини-платформер",
      "",
      "1. Распакуй папку целиком.",
      "2. Открой index.html двойным щелчком.",
      "3. Редактор уровней, настройки и скины героя открываются из меню игры.",
      "4. При первом запуске игра попросит создать профиль и придумать PIN из 4 цифр.",
      "",
      "Рядом лежит Серьёзные.json — длинный уровень «Долина мостов»:",
      "он уже стоит в игре, в «Моих уровнях» группой «Серьёзные».",
      "JSON нужен, только чтобы перенести уровень на другой компьютер:",
      "редактор → «Загрузить JSON» → выбери файл.",
      "",
      "Свои уровни, настройки и прогресс сохраняются в браузере на этом компьютере.",
      "Чтобы перенести уровень, скачай его из редактора кнопкой «Скачать JSON».",
      ""
    ].join("\r\n"),
    "utf8"
  );

  console.log("Готово: " + OUT_DIR);
  console.log(report.join("\n"));
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
