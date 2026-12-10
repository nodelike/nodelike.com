// A figure reads out one of its columns or rows at a time: the last one pointed at, focused,
// or tapped. Every reading is already on the page as text, so without this script a figure
// still shows its headline reading and loses nothing but the choice.
//
// Each reading a reader picks is announced as a bubbling "readout" event, so whoever is
// listening (analytics) learns which figure and which option without reaching in here.
export interface ReadoutDetail {
    chart: string;
    option: string;
    via: "pointer" | "focus" | "click" | "sweep";
}

const vias = { pointerenter: "pointer", focus: "focus", click: "click" } as const;

for (const group of document.querySelectorAll<HTMLElement>("[data-readout]")) {
    if ("ready" in group.dataset) continue;
    group.dataset.ready = "";

    const options = [...group.querySelectorAll<HTMLElement>("[data-option]")];
    const panes = [...group.querySelectorAll<HTMLElement>("[data-pane]")];
    const keys = [...new Set(options.map((option) => option.dataset.option))];

    const show = (key: string | undefined, via: ReadoutDetail["via"]) => {
        if (key === undefined || group.dataset.live === key) return;
        group.dataset.live = key;
        group.style.setProperty("--live", String(keys.indexOf(key)));
        for (const pane of panes) pane.toggleAttribute("data-off", pane.dataset.pane !== key);
        for (const option of options) {
            const on = option.dataset.option === key;
            option.toggleAttribute("data-on", on);
            if (option.hasAttribute("aria-pressed")) option.setAttribute("aria-pressed", String(on));
        }
        const detail: ReadoutDetail = { chart: group.dataset.readout || "chart", option: key, via };
        group.dispatchEvent(new CustomEvent("readout", { bubbles: true, detail }));
    };

    for (const option of options) {
        for (const [type, via] of Object.entries(vias)) {
            option.addEventListener(type, () => show(option.dataset.option, via));
        }
    }

    // Pointing anywhere in a column counts as pointing at its head.
    const under = (x: number) =>
        options.find((option) => {
            const { left, right } = option.getBoundingClientRect();
            return x >= left && x < right;
        });
    for (const area of group.querySelectorAll<HTMLElement>("[data-sweep]")) {
        const pick = (event: MouseEvent) => show(under(event.clientX)?.dataset.option, "sweep");
        area.addEventListener("pointermove", pick);
        area.addEventListener("click", pick);
    }
}
