const express = require("express");
const cors = require("cors");
const path = require("path");
const Parser = require("rss-parser");

const app = express();
const PORT = process.env.PORT || 3000;

const parser = new Parser();
const publicPath = path.join(__dirname, "public");

app.use(cors());
app.use(express.json());
app.use(express.static(publicPath));

app.get("/", (req, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
});

function detectCategory(title, description) {

    const text = `${title} ${description}`.toLowerCase();

    if (
        text.includes("dog") ||
        text.includes("cat") ||
        text.includes("animal") ||
        text.includes("bird") ||
        text.includes("horse") ||
        text.includes("orangutan") ||
        text.includes("elephant") ||
        text.includes("wildlife")
    ) {
        return "Hayvanlar";
    }

    if (
        text.includes("environment") ||
        text.includes("ocean") ||
        text.includes("forest") ||
        text.includes("climate") ||
        text.includes("reef") ||
        text.includes("conservation") ||
        text.includes("salmon")
    ) {
        return "Çevre";
    }

    if (
        text.includes("research") ||
        text.includes("science") ||
        text.includes("study") ||
        text.includes("nasa") ||
        text.includes("medical") ||
        text.includes("health")
    ) {
        return "Bilim";
    }

    if (
        text.includes("school") ||
        text.includes("student") ||
        text.includes("university") ||
        text.includes("education") ||
        text.includes("yale")
    ) {
        return "Eğitim";
    }

    if (
        text.includes("award") ||
        text.includes("champion") ||
        text.includes("success") ||
        text.includes("achievement")
    ) {
        return "Başarı";
    }

    if (
        text.includes("woman") ||
        text.includes("man") ||
        text.includes("boyfriend") ||
        text.includes("family") ||
        text.includes("community") ||
        text.includes("help")
    ) {
        return "İnsan Hikâyeleri";
    }

    return "Dünya";
}

app.get("/api/news", async (req, res) => {

    try {

        const feed = await parser.parseURL(
            "https://www.goodnewsnetwork.org/feed/"
        );

        const news = feed.items.map(item => {

            const title = item.title || "";
            const description = item.contentSnippet || "";

            return {
                title,
                link: item.link || "",
                date: item.pubDate || "",
                description,
                category: detectCategory(title, description),
                image: item.enclosure?.url || null
            };

        });

        res.json(news);

    } catch (error) {

        console.error("News error:", error);

        res.status(500).json({
            success: false,
            message: "Haberler alınamadı."
        });

    }

});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Good Report running at http://localhost:${PORT}`);
});