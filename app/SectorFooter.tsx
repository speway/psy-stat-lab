import ArrowUpRight from "lucide-react/icons/arrow-up-right";
import CurrentYear from "./CurrentYear";
import { navigation } from "./navigation";

const apps = [
  ["psy-msutf", "Научный сектор"],
  ["psy-stat-lab", "СтатЛаб"],
  ["psy-case-trainer", "Тренажёр кейсов"],
  ["research-constructor", "Конструктор исследования"],
  ["gosy-vak-trainer", "Экзаменариум ГОСы"],
];

export default function SectorFooter() {
  return (
    <footer className="sector-footer">
      <span className="sector-footer-mark" aria-hidden>
        Σ
      </span>
      <div className="sector-container sector-footer-shell">
        <div className="sector-footer-top">
          <div>
            <h2>СтатЛаб</h2>
            <p>
              Интерактивная лаборатория статистического анализа, проверки
              гипотез и психометрики
            </p>
          </div>
          <span className="sector-footer-edition">
            STATLAB / <CurrentYear />
          </span>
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
                  <a
                    href={"https://" + host + ".vercel.app"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {name}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Контакты</h3>
            <ul>
              <li>
                <a
                  href="https://msu.uz/contacts"
                  target="_blank"
                  rel="noreferrer"
                >
                  Ташкентский филиал МГУ
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href="mailto:info@msu.uz">info@msu.uz</a>
              </li>
              <li>
                <a
                  href="https://t.me/psy_msutf"
                  target="_blank"
                  rel="noreferrer"
                >
                  @psy_msutf
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="sector-footer-bottom">
          <span>
            © <CurrentYear /> СтатЛаб · Психостатистика
          </span>
          <a href="https://t.me/speway" target="_blank" rel="noreferrer">
            spw · @speway
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
