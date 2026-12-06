import React from 'react';
import { Coffee, Heart, Mail, Sparkles, Users } from 'lucide-react';

// Cuando tengas beta testers, solo agrégalos aquí: ['Nombre1', 'Nombre2']
const BETA_TESTERS = ['sebita1980', 'the_loler'];

export function Footer({
  version = 'v1.0.1',
  kofiUrl = 'https://ko-fi.com/cieltropical',
}) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative z-20 w-full border-t border-[#C1B3F1]/25 bg-[#150C34]/85 px-4 py-5 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Izquierda: Copyright, año, versión y crédito principal */}
        <div className="space-y-1.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="text-xs font-extrabold text-white">
              © {currentYear} Hora de Actuar
            </span>
            <span className="rounded-full border border-[#ADF1C6]/40 bg-[#ADF1C6]/15 px-2.5 py-0.5 font-mono text-[11px] font-black text-[#ADF1C6]">
              {version}
            </span>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#C1B3F1] sm:justify-start">
            <span>Creado y desarrollado por</span>
            <span className="inline-flex items-center gap-1 font-black text-white">
              <Sparkles className="h-3.5 w-3.5 text-[#BC4AC6]" />
              ciel_tropical
            </span>
          </p>

          {/* Sugerencias por correo */}
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium text-[#C1B3F1]/90 sm:justify-start">
            <Mail className="h-3.5 w-3.5 text-[#ADF1C6]" />
            <span>¿Tenés una sugerencia? Envialo a este email:</span>
            <a
              href="mailto:tropicalceleslita@gmail.com?subject=Sugerencia%20para%20Hora%20de%20Actuar"
              className="font-bold text-[#ADF1C6] underline decoration-[#ADF1C6]/50 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
            >
              tropicalceleslita@gmail.com
            </a>
          </p>

          {/* Sección extensible para Beta Testers */}
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-medium text-[#C1B3F1]/80 sm:justify-start">
            <Users className="h-3.5 w-3.5 text-[#6BBBF6]" />
            <span className="font-bold text-[#C1B3F1]">Beta Testers:</span>
            {BETA_TESTERS.length > 0 ? (
              <span>{BETA_TESTERS.join(' • ')}</span>
            ) : (
              <span className="italic text-[#C1B3F1]/60">
                Próximamente — espacio reservado para futuros testers
              </span>
            )}
          </p>
        </div>

        {/* Derecha: Botón de apoyo en Ko-fi */}
        <div className="flex flex-col items-center gap-1.5 sm:items-end">
          <a
            href={kofiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-game-3d inline-flex items-center gap-2 rounded-2xl border-2 border-white/80 bg-[#6BBBF6] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#1B103A] shadow-[0_4px_0_#2B6CB0] transition-transform hover:scale-[1.02]"
          >
            <Coffee className="h-4 w-4 stroke-[2.5]" />
            <span>Cómprame un cafe!</span>
          </a>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#C1B3F1]/75">
            Hecho con <Heart className="h-3 w-3 fill-[#BC4AC6] text-[#BC4AC6]" /> para jugar con amigos
          </span>
        </div>
      </div>
    </footer>
  );
}