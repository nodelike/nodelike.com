// Brings Plate I to life: the same shader that printed the still, with the
// light swinging slowly across the dial. If the machine cannot draw it
// comfortably, or the reader asked for less motion, the still simply stays.
import { createObservatory } from "./observatory.js";

// Two compositions of the one instrument: a wide frame, and an upright one for phones.
const WIDE = { ro: [0, 1.35, -27], ta: [0, 5.6, 0], fl: 1.5, shift: [0, -0.02] };
const TALL = { ro: [0, 1.35, -28], ta: [0, 5.6, 0], fl: 0.9, shift: [0, 0.1] };

const HOUR = -50; // hour angle of the still plates, in degrees (15 per hour, noon is 0)
const SWING = 7; // how far the light wanders to either side
const PERIOD = 170; // seconds for one full swing there and back
const DECLINATION = -12;

const PIXELS = 4.2e6; // the most the shader fills per frame
const FRAME_GAP = 110; // ms; the shadow moves about a pixel a second, so nine frames a second is smooth
const SETTLE = 12; // passes drawn back to back before the plate is shown, and again after a resize
const COMFORT = 22; // ms of GPU time a frame may cost before the canvas is thinned
const TOO_SLOW = 70; // ms past which the still plate is the better picture

const lerp = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function viewFor(aspect, seconds) {
    const k = Math.min(1, Math.max(0, (aspect - 0.75) / 0.25));
    const t = k * k * (3 - 2 * k);
    return {
        ro: blend(TALL.ro, WIDE.ro, t),
        ta: blend(TALL.ta, WIDE.ta, t),
        fl: lerp(TALL.fl, WIDE.fl, t),
        shift: blend(TALL.shift, WIDE.shift, t),
        hour: HOUR + SWING * Math.sin((seconds / PERIOD) * 2 * Math.PI),
        decl: DECLINATION,
    };
}

export function mountObservatory(root) {
    const canvas = root.querySelector("canvas");
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let plate;
    try {
        plate = createObservatory(canvas);
    } catch {
        return;
    }
    if (!plate) return;

    const gl = plate.gl;
    const probe = new Uint8Array(4);
    let thin = 1;
    let began = performance.now();

    const fit = () => {
        const box = root.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const within = Math.min(1, Math.sqrt(PIXELS / Math.max(1, box.width * box.height * dpr * dpr)));
        canvas.width = Math.max(2, Math.round(box.width * dpr * within * thin));
        canvas.height = Math.max(2, Math.round(box.height * dpr * within * thin));
    };
    const draw = (now) => plate.develop(viewFor(canvas.width / canvas.height, (now - began) / 1000));
    // Draw one frame and wait for the GPU to finish it, to learn what a frame costs here.
    const cost = () => {
        const start = performance.now();
        draw(began);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
        return performance.now() - start;
    };

    fit();
    cost(); // the first frame also pays for compiling the shader
    let ms = cost();
    if (ms > COMFORT) {
        thin = Math.max(0.42, Math.sqrt(COMFORT / ms) * 0.9);
        fit();
        ms = cost();
    }
    if (ms > TOO_SLOW) {
        plate.destroy();
        return;
    }

    let frame = 0;
    let last = 0;
    let onScreen = true;
    let settling = SETTLE; // passes still owed before the picture is as fine as the still
    let shown = false;
    const tick = (now) => {
        frame = requestAnimationFrame(tick);
        if (settling > 0) {
            // Until it is shown the light holds still, so the live picture takes over from the still unseen.
            if (!shown) began = now;
            draw(now);
            if (--settling === 0 && !shown) {
                shown = true;
                root.classList.add("is-live");
            }
            return;
        }
        if (now - last < FRAME_GAP) return;
        last = now;
        draw(now);
    };
    const run = () => {
        cancelAnimationFrame(frame);
        if (onScreen && !document.hidden) frame = requestAnimationFrame(tick);
    };

    run();

    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        run();
    }).observe(root);
    document.addEventListener("visibilitychange", run);

    let queued = 0;
    new ResizeObserver(() => {
        cancelAnimationFrame(queued);
        queued = requestAnimationFrame(() => {
            const { width, height } = canvas;
            fit();
            if (canvas.width === width && canvas.height === height) return;
            draw(performance.now());
            settling = Math.max(settling, SETTLE);
        });
    }).observe(root);

    canvas.addEventListener("webglcontextlost", () => {
        cancelAnimationFrame(frame);
        root.classList.remove("is-live");
    });
}
