// Wide result tables scroll inside their own region instead of stretching the page.
//
// A table with six columns or more steps outside the reading column, and the page's CSS counts
// those for itself. A table with fewer can need the room just as much: its figures and its code
// are never broken across lines, so a few long ones are enough to push the last column out of
// sight. That case is measured here, roughly, and the region is marked `wide` so it steps out
// with the others.

/** Characters of table type the reading column holds on one line. */
const COLUMN = 96;
/** What the padding between two columns costs, in characters. */
const GAP = 3;
/** From this many columns on, the CSS already sets the table wide. */
const MANY = 6;

const isElement = (node, name) => node.type === "element" && node.tagName === name;

const text = (node) => (node.type === "text" ? node.value : (node.children ?? []).map(text).join(""));

/** The longest run of a cell that cannot be broken: a word, or a whole piece of code. */
function unbreakable(node) {
    if (node.type === "text") return Math.max(0, ...node.value.split(/\s+/).map((word) => word.length));
    if (isElement(node, "code")) return text(node).length;
    return Math.max(0, ...(node.children ?? []).map(unbreakable));
}

/** The narrowest a table can be set, in characters: every column at its longest unbreakable run. */
function narrowest(table) {
    const rows = [];
    const collect = (node) => {
        if (isElement(node, "tr")) rows.push(node.children.filter((cell) => isElement(cell, "th") || isElement(cell, "td")));
        else (node.children ?? []).forEach(collect);
    };
    collect(table);
    const columns = Math.max(0, ...rows.map((row) => row.length));
    if (columns === 0 || columns >= MANY) return 0;
    // In a table this narrow a right-aligned cell holds a figure, and is kept on one line.
    const least = (cell) => (cell.properties?.align === "right" ? text(cell).trim().length : unbreakable(cell));
    let sum = (columns - 1) * GAP;
    for (let column = 0; column < columns; column++) sum += Math.max(0, ...rows.map((row) => (row[column] ? least(row[column]) : 0)));
    return sum;
}

export function rehypeTables() {
    const wrap = (table) => ({
        type: "element",
        tagName: "div",
        properties: { className: narrowest(table) > COLUMN ? ["tbl", "wide"] : ["tbl"], tabIndex: 0, role: "region", ariaLabel: "Data table" },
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
