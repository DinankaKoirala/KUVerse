import { atlas, labels } from "./campusAtlas";
import type { Surface } from "./site";
import { useRef, useEffect, useState } from "react";
import { places, type Place, type World, type Player, type P } from "./types";
import { LocateFixed, Minus, Plus, Maximize2 } from "lucide-react";
const sheet = new Image();
export function CampusMap({
  world: w,
  site,
  player: p,
  large = false,
  select,
  go,
  destination,
}: {
  world: World;
  site?: Surface;
  player: Player;
  large?: boolean;
  select?: (p: Place) => void;
  go?: (p: Place) => void;
  destination?: Place;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [survey, setSurvey] = useState(false);
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState<P>([0, 0]);
  const drag = useRef<P | null>(null),
    moved = useRef(0);
  const r = large ? 1800 : 368,
    h = large ? 1273 : r,
    span = large ? w.span / zoom : w.id === "grounds" ? 96 : 38;
  const x = large ? w.center[0] + pan[0] : p.x,
    z = large ? w.center[1] + pan[1] : p.z;
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!,
      k = r / span;
    const u = (q: number) => r / 2 + (q - x) * k,
      v = (q: number) => h / 2 + (q - z) * k;
    function draw() {
      ctx.fillStyle = "#1c292b";
      ctx.fillRect(0, 0, r, r);
      if (site && !survey) {
        ctx.fillStyle = "#dee8db";
        ctx.fillRect(0, 0, r, h);
        ctx.drawImage(atlas(site), u(-400), v(-380), 880 * k, 600 * k);
        if (large) labels(ctx, u, v, zoom);
      } else if (sheet.naturalWidth)
        ctx.drawImage(
          sheet,
          u(-745 / 2.156),
          v(-740 / 2.156),
          (1600 * k) / 2.156,
          (1131.43 * k) / 2.156,
        );
      const width = large ? 6 : 4;
      if (p.checkpoint > 0) {
        ctx.beginPath();
        for (const [a, b] of w.route) ctx.lineTo(u(a), v(b));
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.strokeStyle = "#122121cd";
        ctx.lineWidth = width * 2;
        ctx.stroke();
        ctx.strokeStyle = "#f5d78f";
        ctx.lineWidth = width;
        ctx.stroke();
        w.route.forEach(([a, b], i) => {
          if (i === 0) return;
          ctx.beginPath();
          ctx.arc(
            u(a),
            v(b),
            width * (i === p.checkpoint ? 2.8 : 1.6),
            0,
            Math.PI * 2,
          );
          ctx.fillStyle =
            i === p.checkpoint
              ? "#ffc55e"
              : i < p.checkpoint
                ? "#a2ceb2"
                : "#fff8e6";
          ctx.fill();
          ctx.strokeStyle = "#222a29";
          ctx.lineWidth = width * 0.6;
          ctx.stroke();
        });
      }
      if (large) {
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 27px Arial";
        places.forEach((d, i) => {
          const a = u(d.pos[0]),
            b = v(d.pos[1]);
          ctx.beginPath();
          ctx.arc(a, b, 24, 0, Math.PI * 2);
          ctx.lineWidth = 4;
          ctx.strokeStyle = "#fffbec";
          ctx.fillStyle = "#172b2b";
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.fillText(String(i + 1), a, b + 1);
        });
        if (destination) {
          const a = u(destination.pos[0]),
            b = v(destination.pos[1]);
          ctx.beginPath();
          ctx.arc(a, b, 18, 0, Math.PI * 2);
          ctx.fillStyle = "#f09737";
          ctx.fill();
          ctx.lineWidth = 5;
          ctx.strokeStyle = "#161e22";
          ctx.stroke();
        }
      }
      ctx.save();
      ctx.translate(u(p.x), v(p.z));
      ctx.rotate(p.yaw);
      ctx.scale(large ? 1.12 : 1, large ? 1.12 : 1);
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.lineTo(16, 17);
      ctx.lineTo(0, 11);
      ctx.lineTo(-16, 17);
      ctx.closePath();
      ctx.strokeStyle = "#13282a";
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = "#4dceec";
      ctx.fill();
      ctx.restore();
    }
    if (!sheet.src)
      sheet.src =
        (document.getElementById("survey-sheet") as HTMLImageElement)?.src ||
        "/data/topographic.jpg";
    draw();
    sheet.addEventListener("load", draw);
    return () => sheet.removeEventListener("load", draw);
  }, [site, survey, zoom, w, x, z, r, h, span, p, destination]);
  return (
    <>
      {large && (
        <div className="maptools">
          <button aria-pressed={survey} onClick={() => setSurvey(!survey)}>
            {survey ? "Campus atlas" : "Survey"}
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => setZoom(Math.max(1, zoom / 2))}
          >
            <Minus />
          </button>
          <button
            aria-label="Zoom in"
            onClick={() => setZoom(Math.min(8, zoom * 2))}
          >
            <Plus />
          </button>
          <button
            onClick={() => {
              setZoom(4);
              setPan([p.x - w.center[0], p.z - w.center[1]]);
            }}
          >
            <LocateFixed /> Locate
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan([0, 0]);
            }}
          >
            <Maximize2 /> Fit
          </button>
        </div>
      )}
      <canvas
        ref={ref}
        width={r}
        height={h}
        aria-label="KU topographic map and player position"
        onPointerDown={(e) => {
          if (large) {
            moved.current = 0;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = [e.clientX, e.clientY];
          }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const k = span / e.currentTarget.clientWidth;
          const dx = (e.clientX - drag.current[0]) * k,
            dz = (e.clientY - drag.current[1]) * k;
          moved.current +=
            Math.abs(e.clientX - drag.current[0]) +
            Math.abs(e.clientY - drag.current[1]);
          drag.current = [e.clientX, e.clientY];
          const limit = (q: number) =>
            Math.max(-w.span * 0.5, Math.min(w.span * 0.5, q));
          setPan(([a, b]) => [limit(a - dx), limit(b - dz)]);
        }}
        onPointerUp={(e) => {
          if (!large || moved.current > 5) return;
          const rect = e.currentTarget.getBoundingClientRect(),
            scale = span / rect.width;
          const a = x + (e.clientX - rect.left - rect.width / 2) * scale,
            b = z + (e.clientY - rect.top - rect.height / 2) * scale;
          const closest = places
            .map((d) => ({ d, dist: Math.hypot(d.pos[0] - a, d.pos[1] - b) }))
            .sort((i, j) => i.dist - j.dist)[0];
          if (closest.dist < Math.max(12 * scale, span / 65)) go?.(closest.d);
          else
            select?.({ name: "Custom point", pos: [a, b], look: [a, b - 4] });
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      />
    </>
  );
}
