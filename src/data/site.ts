export const site = {
    name: "Nodelike",
    url: "https://nodelike.com",
    tagline: "Independent AI systems studio and open local-AI inference lab.",
    description:
        "Nodelike is an independent AI systems studio and open local-AI inference lab. Home of Sikemux, Anumana research, the QuantCliff-128K benchmark, and upstream work on vLLM, llama.cpp, MLX, and ExLlamaV3.",
    ogImage: "/images/og-nodelike.jpg",
    // The grounds a page can open on, for the browser chrome. The same values as --basalt and --night in src/styles/global.css.
    theme: { basalt: "#14161c", night: "#0a0b0f" },
    twitter: "@nodelike",
    links: {
        github: "https://github.com/nodelike",
        huggingface: "https://huggingface.co/nodelike",
        x: "https://x.com/nodelike",
        sikemux: "https://sikemux.com",
        founder: "https://kishorely.com",
    },
} as const;

export const nav = [
    { label: "Studio", href: "/#studio" },
    { label: "Research", href: "/research" },
    { label: "Upstream", href: "/upstream" },
] as const;
