// Wide result tables scroll inside their own region instead of stretching the page.
export function rehypeTables() {
    const wrap = (table) => ({
        type: "element",
        tagName: "div",
        properties: { className: ["tbl"], tabIndex: 0, role: "region", ariaLabel: "Data table" },
        children: [table],
    });
    const walk = (node) => {
        if (!node.children) return;
        node.children = node.children.map((child) => {
            if (child.type === "element" && child.tagName === "table") return wrap(child);
            walk(child);
            return child;
        });
    };
    return (tree) => walk(tree);
}
