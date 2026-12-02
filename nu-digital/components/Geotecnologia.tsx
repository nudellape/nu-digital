"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MapaLeaflet, LayerGroup } from "leaflet";
import { Crosshair, Layers, LocateFixed, Mountain, Plane, Satellite } from "lucide-react";

export type PontoCanteiro = {
  id: string;
  nome: string;
  cor: string;
  lat: number;
  lon: number;
  area: number;
};

/* ---------- conversões geodésicas (WGS84) ---------- */

function paraGMS(valor: number, positivo: string, negativo: string) {
  const s = valor >= 0 ? positivo : negativo;
  const a = Math.abs(valor);
  const g = Math.floor(a);
  const mTot = (a - g) * 60;
  const m = Math.floor(mTot);
  const seg = (mTot - m) * 60;
  return `${g}° ${String(m).padStart(2, "0")}′ ${seg.toFixed(1).padStart(4, "0")}″ ${s}`;
}

/** Converte latitude/longitude (graus) em UTM, elipsoide WGS84. */
export function paraUTM(lat: number, lon: number) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const k0 = 0.9996;
  const e2 = f * (2 - f);
  const ep2 = e2 / (1 - e2);
  const zona = Math.floor((lon + 180) / 6) + 1;
  const lon0 = ((zona - 1) * 6 - 180 + 3) * (Math.PI / 180);
  const fi = lat * (Math.PI / 180);
  const la = lon * (Math.PI / 180);
  const N = a / Math.sqrt(1 - e2 * Math.sin(fi) ** 2);
  const T = Math.tan(fi) ** 2;
  const C = ep2 * Math.cos(fi) ** 2;
  const A = Math.cos(fi) * (la - lon0);
  const M =
    a *
    ((1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * fi -
      ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * fi) +
      ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * fi) -
      ((35 * e2 ** 3) / 3072) * Math.sin(6 * fi));
  const leste =
    k0 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5) / 120) + 500000;
  let norte =
    k0 *
    (M +
      N *
        Math.tan(fi) *
        (A ** 2 / 2 + ((5 - T + 9 * C + 4 * C ** 2) * A ** 4) / 24 + ((61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6) / 720));
  if (lat < 0) norte += 10000000;
  return { zona, hemisferio: lat < 0 ? "S" : "N", leste, norte };
}

/** Converte UTM (WGS84) em latitude/longitude. */
export function deUTM(zona: number, sul: boolean, leste: number, norte: number) {
  const a = 6378137;
  const f = 1 / 298.257223563;
  const k0 = 0.9996;
  const e2 = f * (2 - f);
  const ep2 = e2 / (1 - e2);
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const x = leste - 500000;
  const y = sul ? norte - 10000000 : norte;
  const M = y / k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256));
  const fi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);
  const N1 = a / Math.sqrt(1 - e2 * Math.sin(fi1) ** 2);
  const T1 = Math.tan(fi1) ** 2;
  const C1 = ep2 * Math.cos(fi1) ** 2;
  const R1 = (a * (1 - e2)) / (1 - e2 * Math.sin(fi1) ** 2) ** 1.5;
  const D = x / (N1 * k0);
  const lat =
    fi1 -
    ((N1 * Math.tan(fi1)) / R1) *
      (D ** 2 / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ep2) * D ** 4) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ep2 - 3 * C1 ** 2) * D ** 6) / 720);
  const lon0 = (zona - 1) * 6 - 180 + 3;
  const lon =
    lon0 * (Math.PI / 180) +
    (D - ((1 + 2 * T1 + C1) * D ** 3) / 6 + ((5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ep2 + 24 * T1 ** 2) * D ** 5) / 120) /
      Math.cos(fi1);
  return { lat: (lat * 180) / Math.PI, lon: (lon * 180) / Math.PI };
}

/** Lê coordenadas digitadas em graus decimais, GMS ou UTM. Devolve null se não entender. */
export function lerCoordenadas(texto: string): { lat: number; lon: number; formato: string } | null {
  const t = texto.trim().replace(/[′’]/g, "'").replace(/[″”]/g, '"');
  if (!t) return null;
  const ok = (lat: number, lon: number) => Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !isNaN(lat) && !isNaN(lon);

  // UTM: "23S 288457 7475046", "23K 288457 7475046" ou "288457 7475046" (assume 23S)
  const utm = t.match(/^(?:(\d{1,2})\s*([C-HJ-NP-Xc-hj-np-x])?\s+)?(\d{5,7}(?:[.,]\d+)?)\s*[,;\s]\s*(\d{6,8}(?:[.,]\d+)?)\s*$/);
  if (utm) {
    const zona = utm[1] ? Number(utm[1]) : 23;
    const letra = (utm[2] || "S").toUpperCase();
    const sul = letra === "S" || letra < "N";
    const r = deUTM(zona, sul, Number(utm[3].replace(",", ".")), Number(utm[4].replace(",", ".")));
    if (ok(r.lat, r.lon)) return { ...r, formato: `UTM ${zona}${sul ? "S" : "N"}` };
  }

  // GMS: 22°49'08.2"S 47°03'40.1"O (aceita W/O/L/E e espaços)
  const gms = [...t.matchAll(/(-?\d{1,3})\s*[°º d]\s*(\d{1,2})?\s*'?\s*(\d{1,2}(?:[.,]\d+)?)?\s*"?\s*([NSLEOWnsleow])?/g)].filter(
    (m) => m[2] !== undefined
  );
  if (gms.length >= 2) {
    const conv = (m: RegExpMatchArray) => {
      const g = Math.abs(Number(m[1]));
      const v = g + Number(m[2] || 0) / 60 + Number((m[3] || "0").replace(",", ".")) / 3600;
      const h = (m[4] || "").toUpperCase();
      const neg = m[1].startsWith("-") || h === "S" || h === "O" || h === "W";
      return neg ? -v : v;
    };
    const lat = conv(gms[0]);
    const lon = conv(gms[1]);
    if (ok(lat, lon)) return { lat, lon, formato: "graus, minutos e segundos" };
  }

  // decimal: "-22.81895, -47.06115" ou "-22,81895 -47,06115"
  const nums = t.match(/-?\d+(?:[.,]\d+)?/g);
  if (nums && nums.length === 2) {
    const lat = Number(nums[0].replace(",", "."));
    const lon = Number(nums[1].replace(",", "."));
    if (ok(lat, lon)) return { lat, lon, formato: "graus decimais" };
  }
  return null;
}

const br = (n: number, casas = 0) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

/* ---------- drone ---------- */

const DRONES = {
  mini: { nome: "DJI Mini 3/4 Pro", larguraSensor: 9.7, focal: 6.72, pixels: 4032, proporcao: 3 / 4 },
  mavic: { nome: "DJI Mavic 3 Multispectral", larguraSensor: 17.3, focal: 12.29, pixels: 5280, proporcao: 3 / 4 },
  phantom: { nome: "DJI Phantom 4 RTK", larguraSensor: 13.2, focal: 8.8, pixels: 5472, proporcao: 2 / 3 },
} as const;
type ChaveDrone = keyof typeof DRONES;

/* ---------- componente ---------- */

export default function Geotecnologia({
  pontos,
  exemplo,
  onMover,
}: {
  pontos: PontoCanteiro[];
  exemplo: boolean;
  onMover: (id: string, lat: number, lon: number) => void;
}) {
  const editavel = true;
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLeaflet | null>(null);
  const camada = useRef<LayerGroup | null>(null);
  const [leaflet, setLeaflet] = useState<typeof import("leaflet") | null>(null);
  const [selecionado, setSelecionado] = useState(pontos[0]?.id ?? "");
  const [altitude, setAltitude] = useState<number | null>(null);
  const [gps, setGps] = useState("");
  const [digitado, setDigitado] = useState("");
  const [avisoCoord, setAvisoCoord] = useState("");
  const [drone, setDrone] = useState<ChaveDrone>("mini");
  const [alturaVoo, setAlturaVoo] = useState(30);
  const [sobreposicao, setSobreposicao] = useState(75);

  const ponto = pontos.find((p) => p.id === selecionado) ?? pontos[0];
  const chavePontos = JSON.stringify(pontos);
  const pLat = ponto?.lat;
  const pLon = ponto?.lon;

  // cria o mapa uma vez
  useEffect(() => {
    let ativo = true;
    import("leaflet").then((L) => {
      if (!ativo || !caixa.current || mapa.current) return;
      const m = L.map(caixa.current, { zoomControl: true, attributionControl: true }).setView(
        [pontos[0]?.lat ?? -22.82, pontos[0]?.lon ?? -47.06],
        19
      );
      const URL_SATELITE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
      // camada de base: o zoom 17 existe no Brasil inteiro e é ampliado nos zooms maiores
      L.tileLayer(URL_SATELITE, {
        maxZoom: 20,
        maxNativeZoom: 17,
        attribution: "Imagens: Esri, Maxar, Earthstar Geographics",
      }).addTo(m);
      // camada detalhada por cima: onde não há foto, a Esri manda um quadro cinza, que fica escondido
      const detalhe = L.tileLayer(URL_SATELITE, { minZoom: 18, maxZoom: 20, maxNativeZoom: 19, crossOrigin: "anonymous" });
      detalhe.on("tileload", (e) => {
        const img = e.tile as HTMLImageElement;
        try {
          const cv = document.createElement("canvas");
          cv.width = 8;
          cv.height = 8;
          const ctx = cv.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, 8, 8);
          const px = ctx.getImageData(0, 0, 8, 8).data;
          let cinza = 0;
          for (let i = 0; i < px.length; i += 4) {
            const r = px[i];
            const g = px[i + 1];
            const b = px[i + 2];
            if (Math.abs(r - g) < 4 && Math.abs(g - b) < 4 && r > 185 && r < 225) cinza++;
          }
          if (cinza > 40) img.style.visibility = "hidden";
        } catch {
          img.style.visibility = "hidden";
        }
      });
      detalhe.on("tileerror", (e) => {
        (e.tile as HTMLImageElement).style.visibility = "hidden";
      });
      detalhe.addTo(m);
      L.control.scale({ imperial: false }).addTo(m);
      camada.current = L.layerGroup().addTo(m);
      mapa.current = m;
      setLeaflet(L);
    });
    return () => {
      ativo = false;
      mapa.current?.remove();
      mapa.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // desenha os canteiros
  useEffect(() => {
    if (!leaflet || !camada.current) return;
    camada.current.clearLayers();
    pontos.forEach((p, i) => {
      const lado = Math.sqrt(p.area);
      const dLat = lado / 2 / 111320;
      const dLon = lado / 2 / (111320 * Math.cos((p.lat * Math.PI) / 180));
      leaflet
        .rectangle(
          [
            [p.lat - dLat, p.lon - dLon],
            [p.lat + dLat, p.lon + dLon],
          ],
          { color: p.cor, weight: 2, fillOpacity: 0.35 }
        )
        .addTo(camada.current!);
      leaflet
        .circleMarker([p.lat, p.lon], {
          radius: p.id === ponto?.id ? 9 : 6,
          color: "#fff",
          weight: 2,
          fillColor: p.cor,
          fillOpacity: 1,
        })
        .bindTooltip(p.nome, {
          permanent: true,
          direction: i % 2 === 0 ? "left" : "right",
          offset: i % 2 === 0 ? [-10, 0] : [10, 0],
        })
        .on("click", () => setSelecionado(p.id))
        .addTo(camada.current!);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaflet, chavePontos, ponto?.id]);

  // clique no mapa posiciona o canteiro escolhido
  useEffect(() => {
    const m = mapa.current;
    if (!m || !leaflet) return;
    const aoClicar = (e: { latlng: { lat: number; lng: number } }) => {
      if (editavel && ponto) onMover(ponto.id, e.latlng.lat, e.latlng.lng);
    };
    m.on("click", aoClicar);
    m.getContainer().style.cursor = editavel ? "crosshair" : "";
    return () => {
      m.off("click", aoClicar);
    };
  }, [leaflet, editavel, ponto, onMover]);

  // altitude do ponto (Open-Meteo, modelo Copernicus DEM de 90 m)
  useEffect(() => {
    if (pLat === undefined || pLon === undefined) return;
    let ativo = true;
    fetch(`https://api.open-meteo.com/v1/elevation?latitude=${pLat.toFixed(6)}&longitude=${pLon.toFixed(6)}`)
      .then((r) => r.json())
      .then((j) => {
        if (ativo && Array.isArray(j.elevation)) setAltitude(j.elevation[0]);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [pLat, pLon]);

  function centralizar() {
    if (ponto && mapa.current) mapa.current.setView([ponto.lat, ponto.lon], 19);
  }

  function usarGPS() {
    if (!ponto || !editavel) return;
    if (!navigator.geolocation) {
      setGps("Este aparelho não tem GPS disponível no navegador.");
      return;
    }
    setGps("Buscando sinal de GPS…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onMover(ponto.id, pos.coords.latitude, pos.coords.longitude);
        mapa.current?.setView([pos.coords.latitude, pos.coords.longitude], 19);
        setGps(`Posição gravada com precisão de cerca de ${br(pos.coords.accuracy)} m.`);
      },
      () => setGps("Não foi possível ler o GPS. Confira se o navegador tem permissão de localização."),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  function aplicarCoordenadas() {
    const r = lerCoordenadas(digitado);
    if (!r) {
      setAvisoCoord("Não entendi. Use um dos exemplos abaixo do campo.");
      return;
    }
    mapa.current?.setView([r.lat, r.lon], 19);
    if (editavel && ponto) {
      onMover(ponto.id, r.lat, r.lon);
      setAvisoCoord(`Lido como ${r.formato}. ${ponto.nome} foi movido para lá.`);
    }
  }

  const utm = ponto ? paraUTM(ponto.lat, ponto.lon) : null;

  // GSD = altura × largura do sensor ÷ (distância focal × pixels na largura)
  const d = DRONES[drone];
  const gsdCm = ((alturaVoo * d.larguraSensor) / (d.focal * d.pixels)) * 100;
  const larguraFoto = (gsdCm / 100) * d.pixels;
  const alturaFoto = larguraFoto * d.proporcao;
  const espacamento = larguraFoto * (1 - sobreposicao / 100);

  const copernicus = ponto
    ? `https://browser.dataspace.copernicus.eu/?zoom=16&lat=${ponto.lat.toFixed(5)}&lng=${ponto.lon.toFixed(5)}&datasetId=S2_L2A_CDAS&layerId=3_NDVI`
    : "#";

  const bloco = "rounded-3xl border border-linha bg-cartao p-5 sm:p-6";

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      {/* mapa */}
      <div className={`${bloco} lg:col-span-3`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-suave">
            <Satellite className="size-4 text-azul-claro" aria-hidden />
            Imagem de satélite · clique no mapa para posicionar o canteiro escolhido
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={centralizar}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-linha bg-fundo px-4 text-sm font-medium transition hover:border-azul"
            >
              <Crosshair className="size-4" aria-hidden /> Centralizar
            </button>
            {editavel && (
              <button
                type="button"
                onClick={usarGPS}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-azul px-4 text-sm font-semibold text-white transition hover:bg-azul-claro"
              >
                <LocateFixed className="size-4" aria-hidden /> Usar meu GPS
              </button>
            )}
          </div>
        </div>
        <div
          ref={caixa}
          className="h-[380px] w-full overflow-hidden rounded-2xl border border-linha sm:h-[440px]"
          role="application"
          aria-label="Mapa de satélite com os canteiros"
        />
        {gps && <p className="mt-3 text-sm text-suave">{gps}</p>}
        {exemplo && (
          <p className="mt-3 text-sm text-suave">
            Estes são canteiros de exemplo: dá para mover à vontade, mas a posição só fica salva depois que você cadastrar
            os seus.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Escolher canteiro">
          {pontos.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={p.id === ponto?.id}
              onClick={() => {
                setSelecionado(p.id);
                mapa.current?.setView([p.lat, p.lon], 19);
              }}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition ${
                p.id === ponto?.id ? "border-azul bg-azul/15" : "border-linha bg-fundo hover:border-azul"
              }`}
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: p.cor }} />
              {p.nome}
            </button>
          ))}
        </div>
      </div>

      {/* geodados + drone */}
      <div className="flex flex-col gap-4 lg:col-span-2">
        {ponto && utm && (
          <div className={bloco}>
            <div className="mb-4 flex items-center gap-2">
              <span className="grid size-10 place-items-center rounded-xl bg-cartao-2 text-azul-claro">
                <Layers className="size-5" aria-hidden />
              </span>
              <div>
                <p className="text-sm text-suave">Geodados</p>
                <p className="font-semibold">{ponto.nome}</p>
              </div>
            </div>
            <dl className="grid gap-3 text-sm">
              <div className="rounded-2xl bg-fundo p-3">
                <dt className="text-suave">Latitude · Longitude (graus decimais)</dt>
                <dd className="mt-1 font-mono text-base">
                  {ponto.lat.toFixed(6)}, {ponto.lon.toFixed(6)}
                </dd>
              </div>
              <div className="rounded-2xl bg-fundo p-3">
                <dt className="text-suave">Graus, minutos e segundos</dt>
                <dd className="mt-1 font-mono">
                  {paraGMS(ponto.lat, "N", "S")}
                  <br />
                  {paraGMS(ponto.lon, "L", "O")}
                </dd>
              </div>
              <div className="rounded-2xl bg-fundo p-3">
                <dt className="text-suave">
                  UTM · fuso {utm.zona}
                  {utm.hemisferio} · WGS84
                </dt>
                <dd className="mt-1 font-mono">
                  E {br(utm.leste, 1)} m
                  <br />N {br(utm.norte, 1)} m
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-fundo p-3">
                  <dt className="flex items-center gap-1.5 text-suave">
                    <Mountain className="size-4" aria-hidden /> Altitude
                  </dt>
                  <dd className="mt-1 text-lg font-semibold">{altitude === null ? "…" : `${br(altitude)} m`}</dd>
                </div>
                <div className="rounded-2xl bg-fundo p-3">
                  <dt className="text-suave">Área</dt>
                  <dd className="mt-1 text-lg font-semibold">{br(ponto.area, 1)} m²</dd>
                </div>
              </div>
            </dl>
            <a
              href={copernicus}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-linha bg-fundo px-4 text-sm font-semibold text-soja transition hover:border-soja"
            >
              <Satellite className="size-4" aria-hidden /> Ver NDVI do Sentinel-2 neste ponto ↗
            </a>
            <form
              className="mt-5 border-t border-linha pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                aplicarCoordenadas();
              }}
            >
              <label htmlFor="coord" className="text-sm font-semibold">
                Mudar as coordenadas de {ponto.nome}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="coord"
                  value={digitado}
                  onChange={(e) => {
                    setDigitado(e.target.value);
                    setAvisoCoord("");
                  }}
                  placeholder="-22.81895, -47.06115"
                  className="min-h-11 w-full rounded-xl border border-linha bg-fundo px-3 font-mono text-sm text-texto outline-none focus:border-azul"
                />
                <button
                  type="submit"
                  className="min-h-11 shrink-0 rounded-xl bg-azul px-4 text-sm font-semibold text-white transition hover:bg-azul-claro"
                >
                  Mover
                </button>
              </div>
              {avisoCoord && (
                <p className="mt-2 text-sm text-suave" role="status">
                  {avisoCoord}
                </p>
              )}
              <p className="mt-2 text-xs leading-relaxed text-apagado">
                Aceita graus decimais (<span className="font-mono">-22.81895, -47.06115</span>), graus, minutos e
                segundos (<span className="font-mono">22°49&apos;08&quot;S 47°03&apos;40&quot;O</span>) ou UTM (
                <span className="font-mono">23S 288457 7475046</span>).
              </p>
            </form>
            <p className="mt-2 text-xs text-apagado">
              Altitude do modelo digital de elevação Copernicus (resolução de 90 m), via Open-Meteo.
            </p>
          </div>
        )}

        <div className={bloco}>
          <div className="mb-4 flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-cartao-2 text-milho">
              <Plane className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm text-suave">Planejar voo de drone</p>
              <p className="font-semibold">GSD e cobertura de cada foto</p>
            </div>
          </div>
          <label className="block text-sm text-suave">
            Drone
            <select
              value={drone}
              onChange={(e) => setDrone(e.target.value as ChaveDrone)}
              className="mt-1 w-full rounded-xl border border-linha bg-fundo px-3 py-2.5 text-base text-texto outline-none focus:border-azul"
            >
              {(Object.keys(DRONES) as ChaveDrone[]).map((k) => (
                <option key={k} value={k}>
                  {DRONES[k].nome}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm text-suave">
            Altura de voo: <b className="text-texto">{alturaVoo} m</b>
            <input
              type="range"
              min={10}
              max={120}
              step={5}
              value={alturaVoo}
              onChange={(e) => setAlturaVoo(Number(e.target.value))}
              className="mt-2 w-full accent-[#3b82f6]"
            />
          </label>
          <label className="mt-2 block text-sm text-suave">
            Sobreposição lateral: <b className="text-texto">{sobreposicao}%</b>
            <input
              type="range"
              min={50}
              max={90}
              step={5}
              value={sobreposicao}
              onChange={(e) => setSobreposicao(Number(e.target.value))}
              className="mt-2 w-full accent-[#fbbf24]"
            />
          </label>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-fundo p-3">
              <p className="text-suave">GSD</p>
              <p className="text-2xl font-semibold">{br(gsdCm, 2)} cm/px</p>
            </div>
            <div className="rounded-2xl bg-fundo p-3">
              <p className="text-suave">Cada foto cobre</p>
              <p className="text-lg font-semibold">
                {br(larguraFoto, 1)} × {br(alturaFoto, 1)} m
              </p>
            </div>
            <div className="col-span-2 rounded-2xl bg-fundo p-3">
              <p className="text-suave">Distância entre faixas de voo</p>
              <p className="text-lg font-semibold">{br(espacamento, 1)} m</p>
            </div>
          </div>
          <p className="mt-3 font-mono text-xs text-apagado">
            GSD = H × largura do sensor ÷ (f × pixels) = {alturaVoo} × {d.larguraSensor} ÷ ({d.focal} × {d.pixels})
          </p>
        </div>
      </div>
    </div>
  );
}
