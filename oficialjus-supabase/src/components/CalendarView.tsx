import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Gavel, 
  AlertTriangle, 
  FileText,
  MapPin
} from 'lucide-react';
import { Mandado, Audiencia } from '../types';
import { formatDateBR, getTipoMandadoLabel } from '../utils/formatters';

interface CalendarViewProps {
  mandados: Mandado[];
  audiencias: Audiencia[];
  onOpenMandado: (id: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  mandados,
  audiencias,
  onOpenMandado
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  const startDay = firstDayOfMonth.getDay(); // 0 = Sun
  const daysInMonth = lastDayOfMonth.getDate();

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const renderDays = () => {
    const cells = [];

    // Empty cells for preceding days
    for (let i = 0; i < startDay; i++) {
      cells.push(
        <div key={`empty-${i}`} className="min-h-24 bg-slate-50/50 p-2 border border-slate-100 rounded-xl" />
      );
    }

    // Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      // Mandados with deadline on this date
      const mandadosOnDay = mandados.filter(m => m.dataLimite?.startsWith(dateStr));
      
      // Audiencias on this date
      const audienciasOnDay = audiencias.filter(a => a.dataHora?.startsWith(dateStr));

      const isToday = new Date().toISOString().split('T')[0] === dateStr;

      cells.push(
        <div
          key={`day-${day}`}
          className={`min-h-28 p-2.5 rounded-xl border transition-all flex flex-col justify-between ${
            isToday 
              ? 'bg-amber-50/40 border-amber-400 shadow-xs' 
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
              isToday ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-700'
            }`}>
              {day}
            </span>

            {(mandadosOnDay.length > 0 || audienciasOnDay.length > 0) && (
              <span className="text-[10px] font-bold text-slate-400">
                {mandadosOnDay.length + audienciasOnDay.length} evento(s)
              </span>
            )}
          </div>

          <div className="space-y-1 overflow-y-auto max-h-20 text-[10px]">
            {/* Audiencias */}
            {audienciasOnDay.map((a) => (
              <div
                key={a.id}
                onClick={() => a.mandadoId && onOpenMandado(a.mandadoId)}
                className="p-1 rounded bg-blue-100/80 text-blue-900 border border-blue-200 cursor-pointer truncate font-semibold flex items-center gap-1"
                title={`Audiência: ${a.tipoAudiencia} - ${a.processo}`}
              >
                <Gavel className="w-2.5 h-2.5 shrink-0 text-blue-700" />
                <span>Aud: {a.tipoAudiencia}</span>
              </div>
            ))}

            {/* Mandados */}
            {mandadosOnDay.map((m) => {
              const isVencido = m.statusPrazo === 'vencido';
              return (
                <div
                  key={m.id}
                  onClick={() => onOpenMandado(m.id)}
                  className={`p-1 rounded cursor-pointer truncate font-medium flex items-center gap-1 border ${
                    isVencido 
                      ? 'bg-red-100 text-red-900 border-red-200' 
                      : 'bg-amber-100/70 text-amber-900 border-amber-200'
                  }`}
                  title={`Limite: ${m.numeroMandado} - ${getTipoMandadoLabel(m.tipo)}`}
                >
                  <Clock className="w-2.5 h-2.5 shrink-0 text-amber-700" />
                  <span>Vence: {getTipoMandadoLabel(m.tipo)}</span>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return cells;
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-amber-600" />
            Agenda & Prazos Judiciais
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Acompanhamento de prazos fatais de mandados e pauta de audiências
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-slate-900">
              {monthNames[month]} de {year}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl"
          >
            Hoje
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-100">
          <div>Dom</div>
          <div>Seg</div>
          <div>Ter</div>
          <div>Qua</div>
          <div>Qui</div>
          <div>Sex</div>
          <div>Sáb</div>
        </div>

        {/* Days cells */}
        <div className="grid grid-cols-7 gap-2">
          {renderDays()}
        </div>
      </div>

      {/* Calendar Legend */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="font-semibold text-slate-900">Legenda:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300" />
          <span>Vencimento de Mandado</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-blue-100 border border-blue-300" />
          <span>Audiência Designada</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-red-100 border border-red-300" />
          <span>Prazo Fatal / Vencido</span>
        </div>
      </div>

    </div>
  );
};
