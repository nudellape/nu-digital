import Image from "next/image";
import Link from "next/link";
import cadernoImg from "../public/projetos/caderno.jpg";
import radarImg from "../public/projetos/radar.jpg";
import agroImg from "../public/projetos/agro.jpg";

// ======= EDITE AQUI SEUS CONTATOS =======
const contatos = {
  email: "nudellapexavier@gmail.com",
  emailUnicamp: "n205051@dac.unicamp.br",
  linkedin: "https://www.linkedin.com/in/nudellape",
  github: "https://github.com/nudellape",
};
// ========================================

const VINHO = "#82132D";

const projetos = [
  {
    nome: "Caderno da faculdade",
    resumo:
      "Painel que reúne os planos de aula das 9 matérias do semestre e mostra o que vence na semana. Tem calendário, calculadora de nota e exportação para o Google Agenda.",
    tags: ["JavaScript", "PWA", "GitHub Pages"],
    imagem: cadernoImg,
    abrir: "https://nudellape.github.io/caderno-unicamp-organizacao/",
    codigo: "https://github.com/nudellape/caderno-unicamp-organizacao",
    externo: true,
    cor: "#2a9fb4",
  },
  {
    nome: "Radar de vagas",
    resumo:
      "Robô em Python que roda todo dia no GitHub Actions, junta vagas de estágio e emprego de Campinas e região e dá uma nota de compatibilidade. Lê os e-mails de processos seletivos e coloca os prazos na agenda.",
    tags: ["Python", "GitHub Actions", "React", "Supabase", "Apps Script"],
    imagem: radarImg,
    abrir: "https://radar-de-vagas-score.lovable.app",
    codigo: "https://github.com/nudellape/bot-vagas",
    externo: true,
    cor: "#b08cf0",
  },
  {
    nome: "Nu Agro",
    resumo:
      "Agenda de canteiros de milho e soja com o clima real de Campinas: estádios da cultura, prazos de adubação e capina, e uma calculadora de estande.",
    tags: ["Next.js", "TypeScript", "Agronomia"],
    imagem: agroImg,
    abrir: "/agro",
    externo: false,
    cor: "#3b82f6",
  },
];

const ferramentas = ["Python", "Excel VBA", "JavaScript", "Next.js", "TypeScript", "AutoCAD", "Inglês C1"];

const experiencias = [
  {
    tag: "Excel VBA · Neo Biotecnologia",
    titulo: "Automação financeira",
    texto:
      "Automatizei a emissão de boletos, reduzindo atrasos em cerca de 40%, e diminuí a conciliação bancária diária de 3 horas para cerca de 1 hora.",
  },
  {
    tag: "Python",
    titulo: "SmartFarming",
    texto: "Modelo preditivo desenvolvido em Python.",
  },
  {
    tag: "Equipe estudantil",
    titulo: "EcoCar Unicamp",
    texto: "Integro a equipe EcoCar da Unicamp desde 2026.",
  },
];

const numeros = [
  { valor: "−40%", rotulo: "de atrasos na emissão de boletos" },
  { valor: "3h → 1h", rotulo: "na conciliação bancária diária" },
  { valor: "3", rotulo: "aplicativos publicados" },
];

const cartao = "rounded-[28px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.05)]";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] [color-scheme:light]">
      {/* Navegação de vidro */}
      <header className="sticky top-0 z-30 border-b border-black/5 bg-[#f5f5f7]/75 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <a href="#" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span
              className="grid h-8 w-8 place-items-center rounded-full text-sm font-bold text-white"
              style={{ background: `linear-gradient(140deg, #c2416b, ${VINHO})` }}
              aria-hidden="true"
            >
              N
            </span>
            Nu Digital
          </a>
          <nav className="hidden items-center gap-1 rounded-full bg-black/[0.05] p-1 text-sm font-medium sm:flex">
            <a href="#projetos" className="rounded-full px-4 py-1.5 transition hover:bg-white">Projetos</a>
            <a href="#experiencia" className="rounded-full px-4 py-1.5 transition hover:bg-white">Experiência</a>
            <a href="#contato" className="rounded-full px-4 py-1.5 transition hover:bg-white">Contato</a>
          </nav>
          <a
            href="#contato"
            className="rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
            style={{ backgroundColor: VINHO }}
          >
            Fale comigo
          </a>
        </div>
      </header>

      {/* Painel bento de abertura */}
      <section className="mx-auto grid max-w-6xl gap-4 px-5 pt-10 md:grid-cols-12">
        <div className={`${cartao} p-8 md:col-span-7 md:p-10`}>
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            Buscando estágio em engenharia
          </span>
          <h1 className="mt-6 text-5xl font-semibold leading-[1.02] tracking-[-0.04em] md:text-6xl">
            Engenharia Agrícola
            <br />
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: `linear-gradient(90deg, ${VINHO}, #d9534f 55%, #f0a35e)` }}
            >
              com código.
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-zinc-600">
            Uso programação para resolver problemas concretos, do escritório ao campo: automação
            financeira, automação da busca de vagas e ferramentas para o dia a dia da faculdade.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#projetos"
              className="rounded-full bg-[#1d1d1f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-black"
            >
              Ver projetos
            </a>
            <a
              href={contatos.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-black/[0.05] px-6 py-3 text-sm font-semibold transition hover:bg-black/[0.09]"
            >
              LinkedIn
            </a>
          </div>
        </div>

        <div className={`${cartao} flex flex-col justify-between gap-6 p-8 md:col-span-5`}>
          <div className="flex items-center gap-4">
            <div
              className="grid h-16 w-16 place-items-center rounded-full text-xl font-semibold text-white shadow-lg"
              style={{ background: `linear-gradient(140deg, #c2416b, ${VINHO})` }}
              aria-hidden="true"
            >
              ND
            </div>
            <div>
              <p className="text-xl font-semibold tracking-tight">Nu Dellape</p>
              <p className="text-sm text-zinc-500">Engenharia Agrícola · Unicamp (FEAGRI)</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-[#f5f5f7] p-4">
              <dt className="text-zinc-500">Formatura</dt>
              <dd className="mt-1 font-semibold">2028</dd>
            </div>
            <div className="rounded-2xl bg-[#f5f5f7] p-4">
              <dt className="text-zinc-500">Região</dt>
              <dd className="mt-1 font-semibold">Campinas · Paulínia</dd>
            </div>
            <div className="col-span-2 rounded-2xl bg-[#f5f5f7] p-4">
              <dt className="text-zinc-500">Formação técnica</dt>
              <dd className="mt-1 font-semibold">Informática pela ETEC</dd>
            </div>
          </dl>
          <div>
            <p className="mb-2 text-xs font-semibold text-zinc-500">Ferramentas</p>
            <div className="flex flex-wrap gap-1.5">
              {ferramentas.map((f) => (
                <span key={f} className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-medium">
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        {numeros.map((n) => (
          <div key={n.valor} className={`${cartao} p-6 md:col-span-4`}>
            <p className="text-4xl font-semibold tracking-[-0.04em]" style={{ color: VINHO }}>
              {n.valor}
            </p>
            <p className="mt-1 text-sm text-zinc-500">{n.rotulo}</p>
          </div>
        ))}
      </section>

      {/* Projetos */}
      <section id="projetos" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
        <p className="text-sm font-semibold" style={{ color: VINHO }}>Projetos</p>
        <h2 className="mt-1 text-4xl font-semibold tracking-[-0.03em]">Aplicativos no ar</h2>
        <p className="mt-3 max-w-xl text-zinc-600">
          Ferramentas que eu uso no meu dia a dia. Todas estão publicadas e podem ser abertas agora.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {projetos.map((p, i) => {
            const destaque = i === 0;
            const abrirBotao = p.externo ? (
              <a
                href={p.abrir}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#1d1d1f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-black"
              >
                Abrir app ↗
              </a>
            ) : (
              <Link
                href={p.abrir}
                className="rounded-full bg-[#1d1d1f] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-black"
              >
                Abrir app →
              </Link>
            );
            return (
              <article
                key={p.nome}
                className={`${cartao} group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgba(0,0,0,0.05),0_20px_40px_rgba(0,0,0,0.08)] ${destaque ? "md:col-span-2 md:flex-row" : ""}`}
              >
                <div className={`p-4 pb-0 ${destaque ? "md:w-3/5 md:p-5 md:pr-0" : ""}`}>
                  <div className="overflow-hidden rounded-[20px] border border-black/5 bg-[#f5f5f7]">
                    <div className="flex items-center gap-1.5 border-b border-black/5 bg-white/70 px-3 py-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                    </div>
                    <Image
                      src={p.imagem}
                      alt={`Tela do ${p.nome}`}
                      placeholder="blur"
                      sizes="(max-width: 768px) 100vw, 60vw"
                      className="aspect-[16/9] w-full object-cover object-top transition duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                </div>
                <div className={`flex flex-1 flex-col p-6 ${destaque ? "md:justify-center md:p-10" : ""}`}>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.cor }} />
                    <span className="text-xs font-semibold text-emerald-700">No ar</span>
                  </div>
                  <h3 className={`mt-2 font-semibold tracking-[-0.03em] ${destaque ? "text-3xl" : "text-2xl"}`}>
                    {p.nome}
                  </h3>
                  <p className="mt-2 leading-relaxed text-zinc-600">{p.resumo}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <span key={t} className="rounded-full bg-black/[0.05] px-3 py-1 text-xs font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {abrirBotao}
                    {p.codigo && (
                      <a
                        href={p.codigo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-black/[0.05] px-5 py-2.5 text-sm font-semibold transition hover:bg-black/[0.09]"
                      >
                        Ver código
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Experiência */}
      <section id="experiencia" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-20">
        <p className="text-sm font-semibold" style={{ color: VINHO }}>Experiência</p>
        <h2 className="mt-1 text-4xl font-semibold tracking-[-0.03em]">O que já fiz</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {experiencias.map((e) => (
            <div key={e.titulo} className={`${cartao} p-7`}>
              <span className="inline-block rounded-full bg-black/[0.05] px-3 py-1 text-xs font-semibold text-zinc-600">
                {e.tag}
              </span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{e.titulo}</h3>
              <p className="mt-2 leading-relaxed text-zinc-600">{e.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contato */}
      <section id="contato" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <div
          className="relative overflow-hidden rounded-[36px] p-10 text-white md:p-14"
          style={{ background: `linear-gradient(135deg, #a3213f, ${VINHO} 55%, #5c0d20)` }}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#f0a35e]/20 blur-3xl" />
          <p className="relative text-sm font-semibold text-white/70">Contato</p>
          <h2 className="relative mt-1 max-w-xl text-4xl font-semibold tracking-[-0.03em] md:text-5xl">
            Procurando alguém para estágio em engenharia?
          </h2>
          <p className="relative mt-4 max-w-lg text-white/80">
            Estou em Campinas, com disponibilidade para a região de Campinas e Paulínia.
          </p>
          <div className="relative mt-8 flex flex-wrap gap-3">
            <a
              href={`mailto:${contatos.email}`}
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold transition hover:bg-white/90"
              style={{ color: VINHO }}
            >
              {contatos.email}
            </a>
            <a
              href={`mailto:${contatos.emailUnicamp}`}
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold transition hover:bg-white/90"
              style={{ color: VINHO }}
            >
              {contatos.emailUnicamp}
            </a>
            <a
              href={contatos.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white/15 px-6 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
            >
              LinkedIn
            </a>
            <a
              href={contatos.github}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white/15 px-6 py-3 text-sm font-semibold backdrop-blur transition hover:bg-white/25"
            >
              GitHub
            </a>
          </div>
        </div>
      </section>

      <footer className="pb-10 text-center text-sm text-zinc-500">
        Nu Dellape · Nu Digital
      </footer>
    </main>
  );
}
