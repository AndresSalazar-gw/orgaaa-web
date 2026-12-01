'use client';
import { useEffect } from 'react';
import Background from '@/chrome/background';
import Coach from '@/chrome/coach-view';
import { coachEnd } from '@/chrome/coach';
import DemoNav from '@/chrome/demo-nav';
import Island from '@/chrome/island';
import Layers from '@/chrome/layers';
import Toast from '@/chrome/toast';
import { left } from '@/lib/core';
import { go } from '@/lib/routes';
import { chatMic, revisarRecordatorios, setupDict } from '@/screens/orga/chat';
import { recapNext, recapPrev } from '@/screens/cuenta/actions';
import { S, setS } from '@/state/store';
import { closeAll, setUI, toast, UI, type Dict, type SampleFn } from '@/state/ui';

type ClaudeHost = {
  use?: (name: string) => Promise<unknown>;
};

// Chrome() monta todo lo que vivía fuera de #root: fondo, isla, capas, coach, toast y atajos.
export default function Chrome() {
  useEffect(() => {
    let alive = true;
    // tick() corre cada segundo: limpia el flash, apaga el foco vencido y revisa recordatorios.
    const tick = () => {
      const flash = UI().flash;
      if (flash && Date.now() >= flash.until) {
        setUI((u) => {
          u.flash = null;
        });
      }
      const s = S();
      if (s.focus && left(Date.now(), s) <= 0) {
        const min = Math.round(s.focus.dur / 60000);
        setS((d) => {
          d.focus = null;
        });
        toast(`¡${min} min! Ya arrancaste.`);
      }
      revisarRecordatorios();
    };
    const id = window.setInterval(tick, 1000);

    // onKey() atajos: ⌘K / Ctrl+K abre Hey Orga, ⌘J prende el mic, Esc cierra, flechas pasan el Recap.
    const onKey = (e: KeyboardEvent) => {
      const s = S();
      const u = UI();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && s.authed && s.onboarded) {
        e.preventDefault();
        go('orga');
        window.setTimeout(() => document.getElementById('chatIn')?.focus(), 50);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j' && s.authed && s.onboarded) {
        e.preventDefault();
        go('orga');
        window.setTimeout(chatMic, 120);
      }
      if (e.key === 'Escape') {
        if (u.coachI >= 0) {
          coachEnd();
          return;
        }
        if (u.route === 'recap') go('progreso');
        else closeAll();
      }
      if (u.route === 'recap' && e.key === 'ArrowRight') recapNext();
      if (u.route === 'recap' && e.key === 'ArrowLeft') recapPrev();
    };
    document.addEventListener('keydown', onKey);

    const claude = (window as Window & { claude?: ClaudeHost }).claude;
    if (claude && typeof claude.use === 'function') {
      claude
        .use('sample')
        .then((sample) => {
          if (!alive || !sample) return;
          setUI((u) => {
            u.ai.sample = sample as SampleFn;
          });
        })
        .catch(() => {});
      claude
        .use('dictation')
        .then((dict) => {
          if (!alive || !dict) return;
          setUI((u) => {
            u.ai.dict = dict as Dict;
          });
          setupDict();
        })
        .catch(() => {});
    }

    return () => {
      alive = false;
      window.clearInterval(id);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <>
      <Background />
      <Island />
      <Layers />
      <Coach />
      <Toast />
      <DemoNav />
    </>
  );
}
