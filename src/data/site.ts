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
    // The organisation as it is registered. The legal name is all capitals, and the place stops at the city.
    legalName: "NODELIKE",
    email: "contact@nodelike.com",
    place: { city: "Bengaluru", region: "Karnataka", country: "India", countryCode: "IN" },
    links: {
        github: "https://github.com/nodelike",
        huggingface: "https://huggingface.co/nodelike",
        x: "https://x.com/nodelike",
        sikemux: "https://sikemux.com",
        founder: "https://kishorely.com",
    },
    brand: {
        url: "/brand",
        manifest: "/brand/manifest.json",
        zip: "/brand/nodelike-brand-kit.zip",
    },
} as const;

// A sikemux.com link that tells sikemux.com's analytics it came from here, and from where on the page.
export function sikemuxHref(placement: string, path = "/"): string {
    const url = new URL(path, site.links.sikemux);
    url.search = new URLSearchParams({
        utm_source: "nodelike",
        utm_medium: "referral",
        utm_campaign: "nodelike_site",
        utm_content: placement,
    }).toString();
    return url.href;
}

export const nav = [
    { label: "Studio", href: "/#studio" },
    { label: "Research", href: "/research" },
    { label: "Upstream", href: "/upstream" },
] as const;
