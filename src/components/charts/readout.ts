// A figure reads out one of its columns or rows at a time: the last one pointed at, focused,
// or tapped. Every reading is already on the page as text, so without this script a figure
// still shows its headline reading and loses nothing but the choice.
for (const group of document.querySelectorAll<HTMLElement>("[data-readout]")) {
    if ("ready" in group.dataset) continue;
    group.dataset.ready = "";

    const options = [...group.querySelectorAll<HTMLElement>("[data-option]")];
    const panes = [...group.querySelectorAll<HTMLElement>("[data-pane]")];
    const keys = [...new Set(options.map((option) => option.dataset.option))];

    const show = (key: string | undefined) => {
        if (key === undefined || group.dataset.live === key) return;
        group.dataset.live = key;
        group.style.setProperty("--live", String(keys.indexOf(key)));
        for (const pane of panes) pane.toggleAttribute("data-off", pane.dataset.pane !== key);
        for (const option of options) {
            const on = option.dataset.option === key;
            option.toggleAttribute("data-on", on);
            if (option.hasAttribute("aria-pressed")) option.setAttribute("aria-pressed", String(on));
        }
    };

    for (const option of options) {
        for (const type of ["pointerenter", "focus", "click"]) {
            option.addEventListener(type, () => show(option.dataset.option));
        }
    }

    // Pointing anywhere in a column counts as pointing at its head.
    const under = (x: number) =>
        options.find((option) => {
            const { left, right } = option.getBoundingClientRect();
            return x >= left && x < right;
        });
    for (const area of group.querySelectorAll<HTMLElement>("[data-sweep]")) {
        const pick = (event: MouseEvent) => show(under(event.clientX)?.dataset.option);
        area.addEventListener("pointermove", pick);
        area.addEventListener("click", pick);
    }
}
