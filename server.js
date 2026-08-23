const express = require("express");
const cors = require("cors");
const path = require("path");
const Parser = require("rss-parser");
const webpush = require("web-push");
const { createClient } = require("@supabase/supabase-js");

const app = express();

const PORT = process.env.PORT || 3000;

const parser = new Parser();

const publicPath = path.join(__dirname, "public");


/* =========================================================
   VAPID / WEB PUSH
========================================================= */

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

    console.log("✅ VAPID hazır.");

} else {

    console.error(
        "❌ VAPID_PRIVATE_KEY Render'da bulunamadı!"
    );

}


/* =========================================================
   SUPABASE
========================================================= */

const SUPABASE_URL =
    process.env.SUPABASE_URL;

const SUPABASE_SECRET_KEY =
    process.env.SUPABASE_SECRET_KEY;


if (
    !SUPABASE_URL ||
    !SUPABASE_SECRET_KEY
) {

    console.error(
        "❌ Supabase environment variables eksik!"
    );

} else {

    console.log(
        "✅ Supabase environment variables bulundu."
    );

}


const supabase =
    createClient(
        SUPABASE_URL,
        SUPABASE_SECRET_KEY
    );


/* =========================================================
   MIDDLEWARE
========================================================= */

app.use(cors());

app.use(express.json());

app.use(express.static(publicPath));


/* =========================================================
   ANA SAYFA
========================================================= */

app.get("/", (req, res) => {

    res.sendFile(
        path.join(
            publicPath,
            "index.html"
        )
    );

});


/* =========================================================
   HABER KATEGORİSİ
========================================================= */

function detectCategory(
    title,
    description
) {

    const text =
        `${title} ${description}`.toLowerCase();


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


/* =========================================================
   HABERLER API
========================================================= */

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
                "❌ News error:",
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


/* =========================================================
   VAPID PUBLIC KEY API
========================================================= */

app.get(
    "/api/push/public-key",
    (req, res) => {

        res.json({

            publicKey:
                VAPID_PUBLIC_KEY

        });

    }
);


/* =========================================================
   SUPABASE'DEN ABONELİKLERİ GETİR
========================================================= */

async function getSubscriptions() {

    const {
        data,
        error
    } = await supabase
        .from("subscriptions")
        .select("*");


    if (error) {

        console.error(
            "❌ Supabase subscriptions error:",
            error
        );

        return [];

    }


    return data || [];

}


/* =========================================================
   PUSH ABONELİĞİ KAYDET
========================================================= */

app.post(
    "/api/push/subscribe",
    async (req, res) => {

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


        try {

            const {
                error
            } = await supabase
                .from("subscriptions")
                .upsert(

                    {

                        endpoint:
                            subscription.endpoint,

                        subscription:
                            subscription

                    },

                    {

                        onConflict:
                            "endpoint"

                    }

                );


            if (error) {

                console.error(
                    "❌ Subscription save error:",
                    error
                );


                return res.status(500).json({

                    success: false,

                    message:
                        "Abonelik kaydedilemedi."

                });

            }


            console.log(
                "🔔 Abonelik Supabase'e kaydedildi."
            );


            res.json({

                success: true,

                message:
                    "Bildirim aboneliği başarılı."

            });


        } catch (error) {

            console.error(
                "❌ Subscription error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Sunucu hatası."

            });

        }

    }
);


/* =========================================================
   MANUEL TEST BİLDİRİMİ
========================================================= */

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


        const subscriptions =
            await getSubscriptions();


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
            const row of subscriptions
        ) {

            try {

                await webpush.sendNotification(

                    row.subscription,

                    payload

                );


                sent++;


            } catch (error) {

                console.error(
                    "❌ Test push error:",
                    error.statusCode ||
                    error.message
                );


                failed++;


                if (
                    error.statusCode === 404 ||
                    error.statusCode === 410
                ) {

                    await supabase
                        .from("subscriptions")
                        .delete()
                        .eq(
                            "endpoint",
                            row.endpoint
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


/* =========================================================
   YENİ HABER KONTROLÜ
========================================================= */

async function checkForNewNews() {

    try {

        console.log(
            "📰 RSS kontrol ediliyor..."
        );


        /* RSS'i çek */

        const feed =
            await parser.parseURL(
                "https://www.goodnewsnetwork.org/feed/"
            );


        if (
            !feed.items ||
            feed.items.length === 0
        ) {

            console.log(
                "⚠️ RSS'te haber bulunamadı."
            );

            return;

        }


        /* En yeni haber */

        const latestNews =
            feed.items[0];


        const title =
            latestNews.title ||
            "Yeni iyi haber 🌍";


        const link =
            latestNews.link ||
            "/";


        /* =================================================
           HABER DAHA ÖNCE GÖNDERİLDİ Mİ?
        ================================================= */

        const {
            data: newsRecord,
            error: historyError
        } = await supabase

            .from("news_history")

            .select("*")

            .eq(
                "link",
                link
            )

            .maybeSingle();


        if (historyError) {

            console.error(
                "❌ News history hatası:",
                historyError
            );

            return;

        }


        /* Daha önce gönderilmiş */

        if (newsRecord) {

            console.log(
                "ℹ️ Haber daha önce gönderilmiş."
            );

            return;

        }


        console.log(
            "🚨 YENİ HABER:",
            title
        );


        /* =================================================
           ABONELERİ AL
        ================================================= */

        const subscriptions =
            await getSubscriptions();


        if (
            subscriptions.length === 0
        ) {

            console.log(
                "⚠️ Bildirim gönderecek abone yok."
            );

            return;

        }


        /* =================================================
           PUSH PAYLOAD
        ================================================= */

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


        /* =================================================
           TÜM ABONELERE GÖNDER
        ================================================= */

        for (
            const row of subscriptions
        ) {

            try {

                await webpush.sendNotification(

                    row.subscription,

                    payload

                );


                sent++;


            } catch (error) {

                console.error(
                    "❌ Otomatik push hatası:",
                    error.statusCode ||
                    error.message
                );


                failed++;


                /* Geçersiz abonelikleri sil */

                if (
                    error.statusCode === 404 ||
                    error.statusCode === 410
                ) {

                    await supabase

                        .from("subscriptions")

                        .delete()

                        .eq(
                            "endpoint",
                            row.endpoint
                        );

                }

            }

        }


        /* =================================================
           HABERİ GEÇMİŞE KAYDET
        ================================================= */

        const {
            error: insertError
        } = await supabase

            .from("news_history")

            .insert({

                link:
                    link,

                title:
                    title

            });


        if (insertError) {

            console.error(
                "❌ News history kayıt hatası:",
                insertError
            );

        }


        console.log(
            `🔔 Otomatik bildirim: ${sent} gönderildi, ${failed} başarısız`
        );


    } catch (error) {

        console.error(
            "❌ Otomatik haber kontrolü hatası:",
            error
        );

    }

}


/* =========================================================
   OTOMATİK RSS KONTROLÜ
========================================================= */

/*
   Sunucu açıldığında bir kez kontrol eder.
*/

checkForNewNews();


/*
   Daha sonra her 5 dakikada bir kontrol eder.
*/

setInterval(

    checkForNewNews,

    5 * 60 * 1000

);


/* =========================================================
   SERVER
========================================================= */

app.listen(

    PORT,

    "0.0.0.0",

    () => {

        console.log(
            `🚀 GoodReport çalışıyor: http://localhost:${PORT}`
        );

    }

);