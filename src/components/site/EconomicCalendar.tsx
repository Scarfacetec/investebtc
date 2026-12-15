import { createElement, useEffect, useState } from "react";
import { CalendarDays, ExternalLink, Globe2 } from "lucide-react";

const MODULE_URL = "https://widgets.tradingview-widget.com/w/br/tv-economic-calendar.js";
let modulePromise: Promise<void> | undefined;

function loadCalendar() {
  if (customElements.get("tv-economic-calendar")) return Promise.resolve();
  if (!modulePromise) {
    modulePromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.type = "module";
      script.src = MODULE_URL;
      const timeout = window.setTimeout(() => fail(), 20_000);
      function fail() {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error("Calendar module unavailable"));
      }
      script.onerror = fail;
      customElements.whenDefined("tv-economic-calendar").then(() => {
        window.clearTimeout(timeout);
        script.onerror = null;
        resolve();
      });
      document.head.append(script);
    }).catch((error) => {
      modulePromise = undefined;
      throw error;
    });
  }
  return modulePromise;
}

const SOURCES = [
  { name: "Banco Central · Copom", href: "https://www.bcb.gov.br/acessoinformacao/calendariobc?agenda=Reuni%C3%B5es+do+Copom", detail: "Selic e decisões de política monetária." },
  { name: "IBGE · Indicadores", href: "https://www.ibge.gov.br/calendario/conjunturais.html", detail: "IPCA, PIB, emprego e atividade no Brasil." },
  { name: "Federal Reserve · FOMC", href: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm", detail: "Juros americanos, comunicados e atas." },
  { name: "BLS · Divulgações", href: "https://www.bls.gov/schedule/", detail: "CPI, emprego e salários nos Estados Unidos." },
  { name: "BEA · Divulgações", href: "https://www.bea.gov/news/schedule", detail: "PIB e inflação PCE nos Estados Unidos." },
];

export function EconomicCalendar() {
  const [countries, setCountries] = useState("br,us");
  const [important, setImportant] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus("loading");
    loadCalendar().then(() => { if (active) setStatus("ready"); })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [attempt]);

  return <div className="economic-calendar-page">
    <div className="economic-calendar-intro">
      <span className="kicker"><CalendarDays size={15} aria-hidden="true"/> Brasil e Estados Unidos</span>
      <p>Acompanhe juros, inflação, emprego e atividade econômica que podem movimentar Bitcoin, Ethereum, dólar e Ibovespa.</p>
    </div>

    <section className="economic-calendar-board" aria-label="Agenda econômica do Brasil e dos Estados Unidos">
      <div className="economic-calendar-toolbar">
        <div className="economic-calendar-countries" role="group" aria-label="Filtrar países">
          {[{value:"br,us",label:"Brasil + EUA"},{value:"br",label:"Brasil"},{value:"us",label:"Estados Unidos"}].map(option=>
            <button key={option.value} type="button" aria-pressed={countries===option.value} onClick={()=>setCountries(option.value)}>{option.label}</button>)}
        </div>
        <label className="economic-calendar-importance"><input type="checkbox" checked={important} onChange={e=>setImportant(e.target.checked)}/>Priorizar maior impacto</label>
      </div>
      <p className="economic-calendar-timezone">Horários e datas conforme o calendário da fonte. Confira o fuso horário antes de acompanhar cada divulgação.</p>
      <div className="economic-calendar-widget">
        {status!=="ready" && <div className="economic-calendar-status" role="status">
          <Globe2 size={24} aria-hidden="true"/>
          <p>{status==="error"?"Não foi possível carregar a agenda neste momento. Você pode consultar a fonte diretamente ou tentar novamente.":"Carregando a agenda econômica…"}</p>
          {status==="error"&&<button type="button" onClick={()=>setAttempt(value=>value+1)}>Tentar novamente</button>}
        </div>}
        {createElement("tv-economic-calendar", {
          countries,
          theme: "dark",
          ...(important ? { "high-importance-only": "" } : {}),
          style: { display: status==="ready"?"block":"none", width:"100%", height:"650px" },
        })}
      </div>
      <div className="economic-calendar-credit"><span>Agenda e resultados: TradingView. Datas e horários podem ser atualizados pela fonte.</span><a href="https://br.tradingview.com/economic-calendar/" target="_blank" rel="noopener noreferrer">Abrir na fonte <ExternalLink size={12} aria-hidden="true"/></a></div>
    </section>

    <section className="economic-calendar-guide" aria-labelledby="calendar-impact-title">
      <h2 id="calendar-impact-title" className="section-title">O que acompanhar</h2>
      <div className="economic-calendar-guide-grid">
        <article><span>JUROS</span><h3>Copom e Federal Reserve</h3><p>Decisões sobre Selic e juros dos EUA alteram o custo do dinheiro e as condições de liquidez. Comunicados e atas ajudam a entender os próximos passos dos bancos centrais.</p></article>
        <article><span>INFLAÇÃO</span><h3>IPCA, CPI e PCE</h3><p>Os índices de preços ajudam a formar expectativas para os juros. Surpresas em relação às projeções podem ampliar a volatilidade no câmbio, na bolsa e nas criptomoedas.</p></article>
        <article><span>EMPREGO E ATIVIDADE</span><h3>Payroll, PIB e indicadores</h3><p>Dados de emprego e crescimento mostram o ritmo das economias. A reação de BTC, ETH, dólar e Ibovespa depende do resultado, das expectativas e do contexto do mercado.</p></article>
      </div>
      <p className="economic-calendar-reading">Compare <strong>realizado</strong>, <strong>previsão</strong> e <strong>anterior</strong>. A importância do evento indica atenção potencial, sem determinar se um ativo vai subir ou cair.</p>
    </section>

    <section className="economic-calendar-sources" aria-labelledby="calendar-sources-title">
      <h2 id="calendar-sources-title" className="section-title">Fontes oficiais para conferir</h2>
      <ul>{SOURCES.map(source=><li key={source.href}><a href={source.href} target="_blank" rel="noopener noreferrer">{source.name}<ExternalLink size={13} aria-hidden="true"/></a><p>{source.detail}</p></li>)}</ul>
    </section>
  </div>;
}
