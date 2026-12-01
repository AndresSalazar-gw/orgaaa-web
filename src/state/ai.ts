/* =========================================================
   ORGAAA · IA
   advice() y reorg() con Claude (UI().ai.sample) y respaldo sin IA (CANNED).
   El texto que se va escribiendo vive en un store chico; t.start se guarda al terminar.
   ========================================================= */
import { findT, vis } from '@/lib/core';
import { CANNED } from '@/lib/data';
import { createStore } from '@/state/createStore';
import { setS } from '@/state/store';
import { setUI, toast, UI } from '@/state/ui';

// Store del texto de consejo que se está mostrando (streaming o rotación CANNED).
export const adviceText = createStore<Record<string, string>>({});

// useAdviceText() lee el consejo en pantalla de una tarea (vacío = usar t.start).
export function useAdviceText(id: string): string {
  return adviceText.use((s) => s[id] ?? '');
}

// aiOn() = hay sampler de Claude (la página corre como artifact).
export const aiOn = () => !!UI().ai.sample;

// aiErr() apaga la IA si el usuario no dio permiso y seguimos en modo demo.
export function aiErr(e: unknown): void {
  if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'not_granted') {
    setUI((u) => {
      u.ai.sample = null;
    });
  }
}

// advice() pide a la IA otro consejo para empezar. Sin IA, rota entre CANNED.
export async function advice(id: string): Promise<void> {
  const t = findT(id);
  if (!t) return;
  const sample = UI().ai.sample;
  if (!sample) {
    const shown = adviceText.get()[id] || t.start;
    const nx = CANNED[(CANNED.indexOf(shown) + 1) % CANNED.length];
    adviceText.set((d) => {
      d[id] = nx;
    });
    setS((st) => {
      const task = st.tasks.find((x) => x.id === id);
      if (task) task.start = nx;
    });
    return;
  }
  setUI((u) => {
    u.advBusy = id;
  });
  adviceText.set((d) => {
    d[id] = '…';
  });
  try {
    const r = await sample(
      `Sos Orga. Voseo salvadoreño, directo, sin culpa. Dame UN primer paso físico para empezar esta tarea YA, de 2 a 15 minutos. MÁXIMO 9 palabras. Sin saludo, sin comillas, sin listas.
Tarea: "${t.title}" (pedida por ${t.from}, para ${t.due}). No repitás: "${t.start}"`,
      {
        modelTier: 'quick',
        cache: false,
        onText: ({ text }: { text: string }) => {
          adviceText.set((d) => {
            d[id] = text;
          });
        },
      },
    );
    const x = (r.text || '').trim().replace(/^"|"$/g, '');
    if (x) {
      setS((st) => {
        const task = st.tasks.find((y) => y.id === id);
        if (task) task.start = x;
      });
      adviceText.set((d) => {
        d[id] = x;
      });
    }
  } catch (e) {
    aiErr(e);
    const start = findT(id)?.start ?? t.start;
    adviceText.set((d) => {
      d[id] = start;
    });
  }
  setUI((u) => {
    u.advBusy = null;
  });
}

// reorg() reordena los pendientes. Con IA: JSON con el orden. Sin IA: prioridad y lo de ≤5 min primero.
export async function reorg(): Promise<void> {
  setUI((u) => {
    u.reorgBusy = true;
  });
  const tasks = vis().filter((t) => !t.done && t.ws);
  let ok = false;
  const sample = UI().ai.sample;
  if (sample) {
    try {
      // sample.json es la API externa de Claude; el shape lo validamos abajo.
      const r: any = await sample.json(
        `Sos Orga. Ordená estos pendientes de una universitaria salvadoreña que estudia y trabaja, de más a menos prioritario: urgencia, impacto (dinero, clientes, compañeros esperando) y lo de ≤5 min conviene sacarlo rápido.
Respondé SOLO JSON: {"orden":["ids"],"consejos":{"<id>":"primer paso, máx 9 palabras, voseo"}} (consejos solo para las 3 primeras).
Tareas: ${JSON.stringify(tasks.map((t) => ({ id: t.id, titulo: t.title, de: t.from, cuando: t.due, min: t.min })))}`,
      );
      if (r && Array.isArray(r.orden)) {
        setS((d) => {
          r.orden.forEach((tid: string, i: number) => {
            const task = d.tasks.find((x) => x.id === tid);
            if (task) {
              task.ord = i;
              task.prio = i < 3 ? 1 : i < 5 ? 2 : 3;
              task.moved = false;
            }
          });
          if (r.consejos) {
            for (const tid in r.consejos) {
              const task = d.tasks.find((x) => x.id === tid);
              if (task && r.consejos[tid]) task.start = r.consejos[tid];
            }
          }
        });
        ok = true;
      }
    } catch (e) {
      aiErr(e);
    }
  }
  if (!ok) {
    await new Promise((res) => setTimeout(res, 700));
    const ids = tasks.map((t) => t.id);
    setS((d) => {
      ids
        .map((tid) => d.tasks.find((x) => x.id === tid))
        .filter((t): t is NonNullable<typeof t> => !!t)
        .sort((a, b) => a.prio - b.prio || (a.min <= 5 ? -1 : 0) - (b.min <= 5 ? -1 : 0) || a.ord - b.ord)
        .forEach((t, i) => {
          t.ord = i;
        });
    });
  }
  setUI((u) => {
    u.reorgBusy = false;
  });
  toast('✳ Reordenado');
}
