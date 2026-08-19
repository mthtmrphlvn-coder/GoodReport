const express = require("express");
const cors = require("cors");
const path = require("path");
const Parser = require("rss-parser");
const webpush = require("web-push");

const app = express();

const PORT = process.env.PORT || 3000;

const parser = new Parser();

const publicPath = path.join(__dirname, "public");


/* =========================
   VAPID AYARLARI
========================= */

const VAPID_PUBLIC_KEY =
    "BKYFsHHOoZGz5DsLy9RTruObTJlTcbcrE3xxqXvNyb69IHf-IsTnK7ESvg7N0UHQivws01QGxx55i8W-BMHgVg8";

const VAPID_PRIVATE_KEY =
    process.env.VAPID_PRIVATE_KEY;


if (VAPID_PRIVATE_KEY) {

    webpush.setVapidDetails(

        "mailto:mthtmrphlvn@gmail.com",

        VAPID_PUBLIC_KEY,

        VAPID_PRIVATE_KEY

    );

}


/* =========================
   ABONELER
========================= */

const subscriptions = [];


/* =========================
   SON HABER
========================= */

let lastNewsLink = null;


/* =========================
   MIDDLEWARE
========================= */

app.use(cors());

app.use(express.json());

app.use(express.static(publicPath));


/* =========================
   ANA SAYFA
========================= */

app.get("/", (req, res) => {

    res.sendFile(
        path.join(
            publicPath,
            "index.html"
        )
    );

});


/* =========================
   KATEGORİ ALGILAMA
========================= */

function detectCategory(
    title,
    description
) {

    const text =
        `${title} ${description}`
        .toLowerCase();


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


/* =========================
   HABERLER API
========================= */

app.get(
    "/api/news",
    async (req, res) => {

        try {

            const feed =
                await parser.parseURL(
                    "https://www.goodnewsnetwork.org/feed/"
                );


            const news =
                feed.items.map(item => {

                    const title =
                        item.title || "";

                    const description =
                        item.contentSnippet || "";


                    return {

                        title,

                        link:
                            item.link || "",

                        date:
                            item.pubDate || "",

                        description,

                        category:
                            detectCategory(
                                title,
                                description
                            ),

                        image:
                            item.enclosure?.url ||
                            null

                    };

                });


            res.json(news);


        } catch (error) {

            console.error(
                "News error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Haberler alınamadı."

            });

        }

    }
);


/* =========================
   VAPID PUBLIC KEY
========================= */

app.get(
    "/api/push/public-key",
    (req, res) => {

        res.json({

            publicKey:
                VAPID_PUBLIC_KEY

        });

    }
);


/* =========================
   PUSH ABONELİĞİ
========================= */

app.post(
    "/api/push/subscribe",
    (req, res) => {

        const subscription =
            req.body;


        if (

            !subscription ||

            !subscription.endpoint ||

            !subscription.keys

        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Geçersiz abonelik."

            });

        }


        const exists =
            subscriptions.some(
                item =>
                    item.endpoint ===
                    subscription.endpoint
            );


        if (!exists) {

            subscriptions.push(
                subscription
            );


            console.log(
                "🔔 Yeni bildirim aboneliği eklendi."
            );

        }


        res.json({

            success: true,

            message:
                "Bildirim aboneliği başarılı."

        });

    }
);


/* =========================
   MANUEL TEST BİLDİRİMİ
========================= */

app.post(
    "/api/push/test",
    async (req, res) => {

        if (!VAPID_PRIVATE_KEY) {

            return res.status(500).json({

                success: false,

                message:
                    "VAPID_PRIVATE_KEY Render'da ayarlanmamış."

            });

        }


        const payload =
            JSON.stringify({

                title:
                    req.body.title ||
                    "GoodReport 🌍",

                body:
                    req.body.body ||
                    "Yeni bir iyi haber var!",

                url:
                    req.body.url ||
                    "/"

            });


        let sent = 0;

        let failed = 0;


        for (
            let i = subscriptions.length - 1;
            i >= 0;
            i--
        ) {

            const subscription =
                subscriptions[i];


            try {

                await webpush.sendNotification(

                    subscription,

                    payload

                );


                sent++;


            } catch (error) {

                console.error(

                    "Test push error:",

                    error.statusCode ||
                    error.message

                );


                failed++;


                /*
                   Abonelik artık geçerli değilse
                   listeden çıkar.
                */

                if (

                    error.statusCode ===
                    404 ||

                    error.statusCode ===
                    410

                ) {

                    subscriptions.splice(
                        i,
                        1
                    );

                }

            }

        }


        res.json({

            success: true,

            sent,

            failed

        });

    }
);


/* =========================
   OTOMATİK YENİ HABER KONTROLÜ
========================= */

async function checkForNewNews() {

    try {

        console.log(
            "📰 RSS kontrol ediliyor..."
        );


        const feed =
            await parser.parseURL(

                "https://www.goodnewsnetwork.org/feed/"

            );


        if (

            !feed.items ||

            feed.items.length === 0

        ) {

            console.log(
                "RSS'de haber bulunamadı."
            );

            return;

        }


        const latestNews =
            feed.items[0];


        const title =
            latestNews.title ||
            "Yeni iyi haber 🌍";


        const link =
            latestNews.link ||
            "/";


        /*
           Server ilk açıldığında mevcut
           haberi kaydet.

           Böylece eski haber için
           gereksiz bildirim gönderilmez.
        */

        if (
            lastNewsLink === null
        ) {

            lastNewsLink =
                link;


            console.log(
                "📌 İlk haber kaydedildi:",
                title
            );


            return;

        }


        /*
           Yeni haber yok.
        */

        if (
            link === lastNewsLink
        ) {

            console.log(
                "Yeni haber yok."
            );

            return;

        }


        /*
           YENİ HABER BULUNDU
        */

        console.log(
            "🚨 YENİ HABER BULUNDU:",
            title
        );


        lastNewsLink =
            link;


        if (
            subscriptions.length === 0
        ) {

            console.log(
                "Bildirim gönderecek abone yok."
            );

            return;

        }


        const payload =
            JSON.stringify({

                title:
                    "GoodReport 🌍",

                body:
                    title,

                url:
                    link

            });


        let sent = 0;

        let failed = 0;


        for (
            let i = subscriptions.length - 1;
            i >= 0;
            i--
        ) {

            const subscription =
                subscriptions[i];


            try {

                await webpush.sendNotification(

                    subscription,

                    payload

                );


                sent++;


            } catch (error) {

                console.error(

                    "Otomatik push hatası:",

                    error.statusCode ||
                    error.message

                );


                failed++;


                /*
                   Geçersiz abonelikleri temizle.
                */

                if (

                    error.statusCode ===
                    404 ||

                    error.statusCode ===
                    410

                ) {

                    subscriptions.splice(
                        i,
                        1
                    );

                }

            }

        }


        console.log(

            `🔔 Otomatik bildirim sonucu: ${sent} gönderildi, ${failed} başarısız`

        );


    } catch (error) {

        console.error(

            "❌ RSS kontrol hatası:",

            error.message

        );

    }

}


/* =========================
   OTOMATİK KONTROL
========================= */

/*
   Server açıldığında kontrol et.
*/

checkForNewNews();


/*
   Her 5 dakikada bir kontrol et.
*/

setInterval(

    checkForNewNews,

    5 * 60 * 1000

);


/* =========================
   SERVER
========================= */

app.listen(
    PORT,
    "0.0.0.0",
    () => {

        console.log(
            `Good Report running at http://localhost:${PORT}`
        );

    }
);