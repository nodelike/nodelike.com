// The controls a figure may carry besides its readings (readout.ts).
//
// A switch chooses which view of the figure shows. Its button names an attribute of the figure
// and the value to give it, <button data-set="view" data-to="gdn">, and the figure's own CSS
// shows and hides from that attribute. The opening view is written in the HTML, so nothing
// moves when this script arrives, and without it the figure still shows that view.
//
// A step moves a readout to the reading before or after the one showing, for a figure whose
// marks are too close together to tap one by one.
import type { ReadoutDetail } from "./readout";

for (const figure of document.querySelectorAll<HTMLElement>("[data-switch]")) {
    if ("switched" in figure.dataset) continue;
    figure.dataset.switched = "";

    const buttons = [...figure.querySelectorAll<HTMLButtonElement>("button[data-set]")];
    for (const button of buttons) {
        button.addEventListener("click", () => {
            const { set, to } = button.dataset;
            if (!set || to === undefined || figure.dataset[set] === to) return;
            figure.dataset[set] = to;
            for (const other of buttons) {
                if (other.dataset.set === set) other.setAttribute("aria-pressed", String(other === button));
            }
            const detail: ReadoutDetail = { chart: figure.dataset.switch || "chart", option: `${set}:${to}`, via: "click" };
            figure.dispatchEvent(new CustomEvent("readout", { bubbles: true, detail }));
        });
    }
}

for (const button of document.querySelectorAll<HTMLButtonElement>("button[data-step]")) {
    if ("stepping" in button.dataset) continue;
    button.dataset.stepping = "";

    button.addEventListener("click", () => {
        const group = button.closest<HTMLElement>("[data-readout]");
        if (!group) return;
        const options = [...group.querySelectorAll<HTMLElement>("[data-option]")];
        const keys = [...new Set(options.map((option) => option.dataset.option))];
        const showing = group.dataset.live ?? options.find((option) => option.hasAttribute("data-on"))?.dataset.option;
        const next = keys[(keys.indexOf(showing) + Number(button.dataset.step) + keys.length) % keys.length];
        options.find((option) => option.dataset.option === next)?.click();
    });
}
