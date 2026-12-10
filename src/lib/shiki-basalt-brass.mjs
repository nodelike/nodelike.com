// Code as it is set on the basalt: chalk for the text, cold stone for what
// recedes, and brass kept for the words that do something. Every colour is a
// custom property from the top of src/styles/global.css.
export const basaltBrass = {
    name: "basalt-brass",
    type: "dark",
    colors: {
        "editor.background": "var(--code-block)",
        "editor.foreground": "var(--code-fg)",
    },
    tokenColors: [
        { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "var(--code-comment)", fontStyle: "italic" } },
        { scope: ["string", "string.quoted", "punctuation.definition.string"], settings: { foreground: "var(--code-string)" } },
        { scope: ["constant.numeric", "constant.language", "constant.character"], settings: { foreground: "var(--code-number)" } },
        { scope: ["keyword", "storage", "keyword.control", "keyword.operator.logical"], settings: { foreground: "var(--code-keyword)" } },
        { scope: ["entity.name.function", "support.function", "entity.name.command"], settings: { foreground: "var(--code-function)" } },
        { scope: ["variable", "variable.other", "variable.parameter"], settings: { foreground: "var(--code-variable)" } },
        { scope: ["constant.other.option", "variable.parameter.option"], settings: { foreground: "var(--code-punct)" } },
        { scope: ["keyword.operator", "punctuation"], settings: { foreground: "var(--code-punct)" } },
        { scope: ["entity.name.type", "entity.name.class", "support.type", "support.class"], settings: { foreground: "var(--code-type)" } },
        { scope: ["entity.name.tag", "meta.property-name", "support.type.property-name"], settings: { foreground: "var(--code-keyword)" } },
    ],
};
