'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Tag,
  CreditCard,
  Calendar,
  Store,
  Search,
  Heart,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

type Promo = {
  id: string;
  titulo: string;
  comercio: string;
  rubro: string;
  banco_billetera: string;
  descuento_detalle: string;
  tope: string | null;
  dias_validos: string[];
  medio_pago: string;
  fecha_vencimiento: string;
  link_o_ubicacion: string | null;
};

const STORAGE_KEY = 'ahorrat_favoritos';

export default function Home() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [diaHoy, setDiaHoy] = useState<string>('');
  const [soloHoy, setSoloHoy] = useState(true);
  const [soloFavoritos, setSoloFavoritos] = useState(false);
  const [bancoSeleccionado, setBancoSeleccionado] = useState('Todos');
  const [rubroSeleccionado, setRubroSeleccionado] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');

  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [favoritosCargados, setFavoritosCargados] = useState(false);

  // Calcular el día actual en el cliente (hora de Córdoba) para evitar error de prerender en Vercel
  useEffect(() => {
    const parteDia = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Argentina/Cordoba',
      weekday: 'short',
    })
      .format(new Date())
      .toLowerCase();

    const mapa: Record<string, string> = {
      sun: 'domingo',
      mon: 'lunes',
      tue: 'martes',
      wed: 'miercoles',
      thu: 'jueves',
      fri: 'viernes',
      sat: 'sabado',
    };

    setDiaHoy(mapa[parteDia] || 'lunes');
  }, []);

  // Leer favoritos guardados al iniciar
  useEffect(() => {
    try {
      const guardados = localStorage.getItem(STORAGE_KEY);
      if (guardados) {
        const parsed = JSON.parse(guardados);
        if (Array.isArray(parsed)) {
          setFavoritos(
            parsed.filter((item): item is string => typeof item === 'string')
          );
        }
      }
    } catch {
      setFavoritos([]);
    } finally {
      setFavoritosCargados(true);
    }
  }, []);

  // Persistir cambios en localStorage
  useEffect(() => {
    if (!favoritosCargados) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favoritos));
    } catch {
      // Ignorar errores de cuota o modo privado
    }
  }, [favoritos, favoritosCargados]);

  function toggleFavorito(id: string) {
    setFavoritos((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  useEffect(() => {
    async function cargarPromos() {
      const hoy = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('promos')
        .select('*')
        .eq('activa', true)
        .gte('fecha_vencimiento', hoy)
        .order('created_at', { ascending: false });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setPromos(data || []);
      }
      setLoading(false);
    }

    cargarPromos();
  }, []);

  const bancosDisponibles = useMemo(() => {
    const unicos = Array.from(new Set(promos.map((p) => p.banco_billetera)));
    return ['Todos', ...unicos];
  }, [promos]);

  const rubrosDisponibles = useMemo(() => {
    const unicos = Array.from(new Set(promos.map((p) => p.rubro)));
    return ['Todos', ...unicos];
  }, [promos]);

  const promosFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return promos.filter((promo) => {
      if (soloFavoritos && !favoritos.includes(promo.id)) return false;

      if (soloHoy && diaHoy) {
        const diasNormalizados = promo.dias_validos.map((d) =>
          d
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
        );
        if (!diasNormalizados.includes(diaHoy)) return false;
      }

      if (
        bancoSeleccionado !== 'Todos' &&
        promo.banco_billetera !== bancoSeleccionado
      ) {
        return false;
      }

      if (rubroSeleccionado !== 'Todos' && promo.rubro !== rubroSeleccionado) {
        return false;
      }

      if (texto) {
        const coincide =
          promo.titulo.toLowerCase().includes(texto) ||
          promo.comercio.toLowerCase().includes(texto) ||
          promo.banco_billetera.toLowerCase().includes(texto) ||
          promo.rubro.toLowerCase().includes(texto);
        if (!coincide) return false;
      }

      return true;
    });
  }, [
    promos,
    soloHoy,
    soloFavoritos,
    favoritos,
    bancoSeleccionado,
    rubroSeleccionado,
    busqueda,
    diaHoy,
  ]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            ahorrá<span className="text-emerald-600">T</span>
          </h1>
          <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-200">
            v1.0 Beta
          </span>
        </div>
      </header>

      {/* Contenido */}
      <section className="max-w-md mx-auto px-4 py-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            {soloFavoritos
              ? 'Tus promos guardadas'
              : soloHoy && diaHoy
              ? `Promos para hoy (${diaHoy})`
              : 'Todas las promos activas'}
          </h2>
          <p className="text-sm text-slate-500">
            Marcá con el corazón las promos que quieras tener a mano.
          </p>
        </div>

        {/* Buscador */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar comercio, promo o billetera..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Filtros */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoloHoy(!soloHoy)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  soloHoy
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {soloHoy ? `Hoy${diaHoy ? ` (${diaHoy})` : ''}` : 'Todos los días'}
              </button>

              <button
                type="button"
                onClick={() => setSoloFavoritos(!soloFavoritos)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  soloFavoritos
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${soloFavoritos ? 'fill-current' : ''}`}
                />
                Guardadas ({favoritos.length})
              </button>
            </div>

            {(soloHoy ||
              soloFavoritos ||
              bancoSeleccionado !== 'Todos' ||
              rubroSeleccionado !== 'Todos' ||
              busqueda) && (
              <button
                type="button"
                onClick={() => {
                  setSoloHoy(false);
                  setSoloFavoritos(false);
                  setBancoSeleccionado('Todos');
                  setRubroSeleccionado('Todos');
                  setBusqueda('');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Limpiar
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Billetera / Banco
              </label>
              <select
                value={bancoSeleccionado}
                onChange={(e) => setBancoSeleccionado(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {bancosDisponibles.map((banco) => (
                  <option key={banco} value={banco}>
                    {banco}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Rubro
              </label>
              <select
                value={rubroSeleccionado}
                onChange={(e) => setRubroSeleccionado(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {rubrosDisponibles.map((rubro) => (
                  <option key={rubro} value={rubro}>
                    {rubro}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading && (
          <p className="text-sm text-slate-500 py-8 text-center">
            Cargando promos...
          </p>
        )}

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
            Error al conectar con Supabase: {errorMsg}
          </div>
        )}

        {!loading && !errorMsg && promosFiltradas.length === 0 && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              {soloFavoritos
                ? 'Todavía no tenés promos guardadas con este filtro.'
                : 'No hay promos que coincidan con este filtro.'}
            </p>
            <p className="text-xs text-slate-500">
              {soloFavoritos
                ? 'Tocá el corazón en cualquier tarjeta para guardarla acá.'
                : 'Probá desactivando los filtros o limpiando la búsqueda.'}
            </p>
          </div>
        )}

        <div className="space-y-3">
          {promosFiltradas.map((promo) => {
            const esFavorita = favoritos.includes(promo.id);
            return (
              <article
                key={promo.id}
                className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                      {promo.rubro}
                    </span>
                    <h3 className="text-base font-bold leading-snug text-slate-900">
                      {promo.titulo}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="bg-emerald-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                      {promo.descuento_detalle}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavorito(promo.id)}
                      aria-label={
                        esFavorita ? 'Quitar de favoritos' : 'Guardar en favoritos'
                      }
                      className={`p-1.5 rounded-lg border transition ${
                        esFavorita
                          ? 'bg-rose-50 border-rose-200 text-rose-500'
                          : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${esFavorita ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Store className="w-3.5 h-3.5 text-slate-400" />
                    <span>{promo.comercio}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      <strong className="text-slate-800">
                        {promo.banco_billetera}
                      </strong>{' '}
                      · {promo.medio_pago}
                    </span>
                  </div>
                  {promo.tope && (
                    <div className="flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-slate-400" />
                      <span>Tope: {promo.tope}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span className="capitalize">
                      Días: {promo.dias_validos.join(', ')}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}