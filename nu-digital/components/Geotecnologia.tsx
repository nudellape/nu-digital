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
  editavel,
  onMover,
}: {
  pontos: PontoCanteiro[];
  editavel: boolean;
  onMover: (id: string, lat: number, lon: number) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaLeaflet | null>(null);
  const camada = useRef<LayerGroup | null>(null);
  const [leaflet, setLeaflet] = useState<typeof import("leaflet") | null>(null);
  const [selecionado, setSelecionado] = useState(pontos[0]?.id ?? "");
  const [altitude, setAltitude] = useState<number | null>(null);
  const [gps, setGps] = useState("");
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
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 20,
        maxNativeZoom: 19,
        attribution: "Imagens: Esri, Maxar, Earthstar Geographics",
      }).addTo(m);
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
            Imagem de satélite · {editavel ? "clique no mapa para posicionar o canteiro" : "exemplo no campo da FEAGRI"}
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
