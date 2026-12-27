import { navigation } from "./navigation";

const apps = [
  ["psy-msutf", "Научный сектор"],
  ["psy-stat-lab", "СтатЛаб"],
  ["psy-case-trainer", "Тренажёр кейсов"],
  ["research-constructor", "Конструктор исследования"],
  ["gosy-vak-trainer", "Госэкзамен и ВАК"],
];

export default function SectorFooter() {
  return (
    <footer className="sector-footer">
      <span className="sector-footer-mark" aria-hidden>
        Ψ
      </span>
      <div className="sector-container sector-footer-shell">
        <div className="sector-footer-top">
          <div>
            <h2>СтатЛаб</h2>
            <p>Научный сектор факультета психологии ТФ МГУ</p>
          </div>
          <span className="sector-footer-edition">TF MSU / 2026</span>
        </div>
        <div className="sector-footer-grid">
          {["Разделы курса", "Лаборатории"].map((title, i) => (
            <div key={title}>
              <h3>{title}</h3>
              <ul>
                {navigation
                  .filter(
                    (n) =>
                      Number(
                        [
                          "sandbox",
                          "models",
                          "multivariate",
                          "psychometrics",
                        ].includes(n.view),
                      ) === i,
                  )
                  .map((n) => (
                    <li key={n.view}>
                      <a href={n.href}>{n.label}</a>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>Учебные лаборатории</h3>
            <ul>
              {apps.map(([host, name]) => (
                <li key={host}>
                  <a href={"https://" + host + ".vercel.app"}>{name}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Контакты ТФ МГУ</h3>
            <ul>
              <li>
                <a href="https://msu.uz/contacts">Ташкентский филиал МГУ</a>
              </li>
              <li>
                <a href="mailto:info@msu.uz">info@msu.uz</a>
              </li>
              <li>
                <a href="https://t.me/psy_msutf">@psy_msutf</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="sector-footer-bottom">
          <span>© 2026 Научный сектор · ТФ МГУ</span>
          <a href="https://t.me/speway">spw · @speway</a>
        </div>
      </div>
    </footer>
  );
}
