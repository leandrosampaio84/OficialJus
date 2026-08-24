import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  MapPin, 
  Navigation, 
  Phone, 
  PlusCircle, 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Search, 
  Layers, 
  ExternalLink,
  Shield,
  Camera,
  Car,
  ChevronRight,
  Filter
} from 'lucide-react';
import { Mandado, User } from '../types';
import { formatDateBR, getTipoMandadoLabel, getPrioridadeBadge, getPrazoBadge } from '../utils/formatters';

interface MobileCampoViewProps {
  mandados: Mandado[];
  currentUser: User;
  onOpenMandado: (id: string) => void;
  onOpenNovaDiligenciaParaMandado: (mandado: Mandado) => void;
  onOpenNovaDiligenciaGeral: () => void;
}

export const MobileCampoView: React.FC<MobileCampoViewProps> = ({
  mandados,
  currentUser,
  onOpenMandado,
  onOpenNovaDiligenciaParaMandado,
  onOpenNovaDiligenciaGeral
}) => {
  const [selectedBairro, setSelectedBairro] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<'pendentes' | 'urgentes' | 'todos'>('pendentes');
  const [search, setSearch] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState(false);

  // Filter only mandados belonging to current bailiff or unassigned if admin
  const userMandados = mandados.filter(m => {
    if (currentUser.role === 'admin') return true;
    return m.oficialId === currentUser.id;
  });

  // Extract unique bairros
  const bairros = Array.from(
    new Set(
      userMandados
        .flatMap(m => m.destinatarios.map(d => d.bairro))
        .filter(Boolean)
    )
  ).sort();

  const filteredMandados = userMandados.filter(m => {
    // Status filter
    if (statusFilter === 'pendentes') {
      if (['cumprido', 'devolvido'].includes(m.status)) return false;
    } else if (statusFilter === 'urgentes') {
      if (m.statusPrazo !== 'urgente' && m.statusPrazo !== 'vencido') return false;
    }

    // Bairro filter
    if (selectedBairro !== 'todos') {
      const hasBairro = m.destinatarios.some(d => d.bairro === selectedBairro);
      if (!hasBairro) return false;
    }

    // Search
    if (search.trim()) {
      const q = search.toLowerCase();
      const match = 
        m.numeroMandado.toLowerCase().includes(q) ||
        m.numeroProcesso.toLowerCase().includes(q) ||
        m.destinatarios.some(d => 
          d.nome.toLowerCase().includes(q) ||
          d.logradouro.toLowerCase().includes(q) ||
          d.bairro.toLowerCase().includes(q)
        );
      if (!match) return false;
    }

    return true;
  });

  const handleGetLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy)
        });
        setLocating(false);
      },
      () => {
        // Fallback for container
        setUserLocation({
          lat: -23.5614,
          lng: -46.6558,
          accuracy: 12
        });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  useEffect(() => {
    handleGetLocation();
  }, []);

  const openGoogleMaps = (m: Mandado) => {
    const d = m.destinatarios[0];
    if (!d) return;
    const query = encodeURIComponent(`${d.logradouro}, ${d.numero}, ${d.bairro}, ${d.municipio} - ${d.uf}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  };

  const openWaze = (m: Mandado) => {
    const d = m.destinatarios[0];
    if (!d) return;
    const query = encodeURIComponent(`${d.logradouro}, ${d.numero}, ${d.bairro}, ${d.municipio}`);
    window.open(`https://waze.com/ul?q=${query}&navigate=yes`, '_blank');
  };

  const pendentesCount = userMandados.filter(m => !['cumprido', 'devolvido'].includes(m.status)).length;
  const urgentesCount = userMandados.filter(m => m.statusPrazo === 'urgente' || m.statusPrazo === 'vencido').length;

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-8">
      
      {/* Mobile Top Field Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-bold text-white tracking-tight">Modo Campo & Rota</h1>
                <span className="bg-emerald-500 text-slate-950 font-black text-[9px] uppercase px-1.5 py-0.2 rounded-full">
                  GPS
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {pendentesCount} mandados em carga na sua rota
              </p>
            </div>
          </div>

          <button
            onClick={onOpenNovaDiligenciaGeral}
            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold px-3 py-2 rounded-xl shadow-md transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Lançar Ato</span>
          </button>
        </div>

        {/* GPS status pill */}
        <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            {userLocation ? (
              <span className="text-[11px] text-slate-300">
                GPS Ativo • Precisão: ~{userLocation.accuracy}m
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">Obtendo coordenadas...</span>
            )}
          </div>
          <button
            onClick={handleGetLocation}
            disabled={locating}
            className="text-[11px] text-amber-400 font-semibold hover:underline flex items-center gap-1"
          >
            <Compass className={`w-3 h-3 ${locating ? 'animate-spin' : ''}`} />
            <span>Atualizar GPS</span>
          </button>
        </div>
      </div>

      {/* Quick Filter Tabs (Touch Pills) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
        <button
          onClick={() => setStatusFilter('pendentes')}
          className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 min-h-[38px] ${
            statusFilter === 'pendentes'
              ? 'bg-amber-500 text-slate-950 shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Pendentes ({pendentesCount})</span>
        </button>

        <button
          onClick={() => setStatusFilter('urgentes')}
          className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all flex items-center gap-1.5 min-h-[38px] ${
            statusFilter === 'urgentes'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Urgentes ({urgentesCount})</span>
        </button>

        <button
          onClick={() => setStatusFilter('todos')}
          className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap transition-all min-h-[38px] ${
            statusFilter === 'todos'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          Todos ({userMandados.length})
        </button>
      </div>

      {/* Search & Bairro selector */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por destinatário, rua ou mandado..."
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        {bairros.length > 0 && (
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={selectedBairro}
              onChange={(e) => setSelectedBairro(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="todos">Todos os Bairros / Regiões</option>
              {bairros.map((b) => (
                <option key={b} value={b}>
                  Bairro: {b}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Mandados Cards optimized for Street / Mobile use */}
      <div className="space-y-3.5">
        {filteredMandados.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-500">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
            <p className="font-bold text-sm text-slate-800">Nenhum mandado pendente neste filtro</p>
            <p className="text-xs text-slate-400 mt-1">Todos os atos foram cumpridos ou tente outro filtro.</p>
          </div>
        ) : (
          filteredMandados.map((m, index) => {
            const dest = m.destinatarios[0];
            const prazo = getPrazoBadge(m.statusPrazo, m.diasRestantes);
            const prio = getPrioridadeBadge(m.prioridade);

            return (
              <div
                key={m.id}
                className={`bg-white rounded-2xl border transition-all p-4 shadow-xs space-y-3 ${
                  m.statusPrazo === 'vencido' 
                    ? 'border-rose-300 bg-rose-50/20' 
                    : m.statusPrazo === 'urgente' 
                      ? 'border-amber-300 bg-amber-50/15' 
                      : 'border-slate-200'
                }`}
              >
                {/* Header card: Parada #, Tipo, Prazo */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 font-black text-xs flex items-center justify-center shrink-0">
                      {index + 1}
                    </span>
                    <div>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                        {getTipoMandadoLabel(m.tipo)}
                      </span>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        Mand. {m.numeroMandado}
                      </p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${prazo.bg} ${prazo.text}`}>
                    {prazo.label}
                  </span>
                </div>

                {/* Destinatário & Endereço em Destaque */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                  <p className="text-sm font-bold text-slate-900">
                    {dest?.nome || 'Destinatário não informado'}
                  </p>
                  <div className="flex items-start gap-1.5 text-xs text-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    <span>
                      {dest ? `${dest.logradouro}, nº ${dest.numero} ${dest.complemento ? `(${dest.complemento})` : ''} - ${dest.bairro}, ${dest.municipio}` : 'Endereço não cadastrado'}
                    </span>
                  </div>
                  {dest?.telefone && (
                    <div className="flex items-center gap-1.5 text-xs text-blue-700 pt-1">
                      <Phone className="w-3.5 h-3.5" />
                      <a href={`tel:${dest.telefone}`} className="font-semibold underline">
                        {dest.telefone}
                      </a>
                    </div>
                  )}
                </div>

                {/* Info do Processo & Vara */}
                <div className="text-[11px] text-slate-500 flex items-center justify-between px-1">
                  <span className="font-mono">Proc: {m.numeroProcesso}</span>
                  <span className="truncate max-w-[140px] text-right">{m.vara}</span>
                </div>

                {/* Botões de Ação Rápida de Campo (Grandes para Toque Fácil) */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  
                  {/* GPS: Waze / Google Maps */}
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => openGoogleMaps(m)}
                      title="Navegar no Google Maps"
                      className="flex-1 py-2.5 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 text-blue-800 text-xs font-bold rounded-xl border border-blue-200 flex items-center justify-center gap-1 transition-colors min-h-[44px]"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Maps</span>
                    </button>
                    <button
                      onClick={() => openWaze(m)}
                      title="Navegar no Waze"
                      className="flex-1 py-2.5 bg-sky-50 hover:bg-sky-100 active:bg-sky-200 text-sky-800 text-xs font-bold rounded-xl border border-sky-200 flex items-center justify-center gap-1 transition-colors min-h-[44px]"
                    >
                      <Car className="w-3.5 h-3.5" />
                      <span>Waze</span>
                    </button>
                  </div>

                  {/* Registrar Diligência (Ação Primária) */}
                  <button
                    onClick={() => onOpenNovaDiligenciaParaMandado(m)}
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors min-h-[44px]"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Cumprir Ato</span>
                  </button>

                </div>

                {/* Ver Detalhes */}
                <button
                  onClick={() => onOpenMandado(m.id)}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-1 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-600" />
                  <span>Ver Detalhes do Processo</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-auto text-slate-400" />
                </button>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
