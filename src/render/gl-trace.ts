/**
 * A debug-only census of the GPU objects the game's WebGL context holds, for finding what a
 * leak bench says is never given back (`__glpZones.gpuLive()`). three.js's own counts say how
 * many; this says which: it wraps the context's create and delete calls, remembers where each
 * live object came from (a label set by the caller, say the zone load, and the top of the
 * call stack) and, for textures and buffers, how big it is.
 */

type Kind = 'texture' | 'buffer' | 'framebuffer' | 'renderbuffer' | 'vertexArray';

interface Live {
  kind: Kind;
  label: string;
  where: string;
  detail: string;
}

export interface GlTrace {
  /** Names what is created from now on (e.g. `lap 3 twin_ports`). */
  mark(label: string): void;
  /** Live objects, grouped by kind, label, size and where they were made. */
  live(): { kind: Kind; label: string; detail: string; where: string; count: number }[];
}

/** The frames that matter: the first few outside three.js's own upload code. */
function whereFrom(stack: string | undefined): string {
  const lines = (stack ?? '').split('\n').slice(2);
  const own = lines.filter((l) => !/three|gl-trace/i.test(l));
  return (own.length ? own : lines)
    .slice(0, 3)
    .map((l) => l.trim().replace(/^at /, ''))
    .join(' < ');
}

export function traceGl(gl: WebGL2RenderingContext): GlTrace {
  let label = 'start';
  const live = new Map<object, Live>();
  const make = (kind: Kind, create: string, del: string): void => {
    const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
    const make0 = g[create]?.bind(gl);
    const del0 = g[del]?.bind(gl);
    if (!make0 || !del0) return;
    g[create] = (...a) => {
      const o = make0(...a);
      if (o)
        live.set(o as object, { kind, label, where: whereFrom(new Error().stack), detail: '' });
      return o;
    };
    g[del] = (...a) => {
      if (a[0]) live.delete(a[0] as object);
      return del0(...a);
    };
  };
  make('texture', 'createTexture', 'deleteTexture');
  make('buffer', 'createBuffer', 'deleteBuffer');
  make('framebuffer', 'createFramebuffer', 'deleteFramebuffer');
  make('renderbuffer', 'createRenderbuffer', 'deleteRenderbuffer');
  make('vertexArray', 'createVertexArray', 'deleteVertexArray');

  // Sizes: what each texture and buffer was given when it was filled.
  const bound: { texture?: object | undefined; buffer?: object | undefined } = {};
  const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
  const wrap = (name: string, after: (a: unknown[]) => void): void => {
    const f = g[name]?.bind(gl);
    if (!f) return;
    g[name] = (...a) => {
      after(a);
      return f(...a);
    };
  };
  wrap('bindTexture', (a) => (bound.texture = (a[1] as object | null) ?? undefined));
  wrap('bindBuffer', (a) => (bound.buffer = (a[1] as object | null) ?? undefined));
  const tex = (a: unknown[], w: number, h: number): void => {
    const t = bound.texture && live.get(bound.texture);
    if (t && !t.detail) t.detail = `${a[w]}x${a[h]} fmt ${a[2]}`;
  };
  wrap('texStorage2D', (a) => tex(a, 3, 4));
  wrap('texImage2D', (a) => tex(a, 3, 4));
  wrap('bufferData', (a) => {
    const b = bound.buffer && live.get(bound.buffer);
    if (b && !b.detail) {
      const d = a[1];
      b.detail = typeof d === 'number' ? `${d} B` : `${(d as ArrayBufferView).byteLength} B`;
    }
  });

  return {
    mark(next) {
      label = next;
    },
    live() {
      const groups = new Map<string, ReturnType<GlTrace['live']>[number]>();
      for (const o of live.values()) {
        const key = `${o.kind}|${o.label}|${o.detail}|${o.where}`;
        const have = groups.get(key);
        if (have) have.count++;
        else groups.set(key, { ...o, count: 1 });
      }
      return [...groups.values()].sort((a, b) => b.count - a.count);
    },
  };
}
