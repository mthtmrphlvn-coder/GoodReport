console.log("GoodReport Service Worker aktif!");


/* =========================
   PUSH BİLDİRİMİ
========================= */

self.addEventListener("push", event => {

    console.log("GoodReport: PUSH GELDİ!");

    let data = {
        title: "GoodReport 🌍",
        body: "Yeni bir iyi haber var!",
        url: "/"
    };


    /* Gelen veriyi oku */

    if (event.data) {

        try {

            data = event.data.json();

            console.log(
                "GoodReport PUSH DATA:",
                data
            );

        } catch (error) {

            console.error(
                "Push JSON okunamadı:",
                error
            );

            data.body =
                event.data.text();

        }

    }


    /* Bildirimi oluştur */

    const notificationOptions = {

        body:
            data.body ||
            "Yeni bir iyi haber var! 🌍",

        icon: "/icon.png",

        badge: "/icon.png",

        tag: "goodreport-news",

        renotify: true,

        requireInteraction: false,

        data: {

            url:
                data.url ||
                "/"

        }

    };


    event.waitUntil(

        self.registration.showNotification(

            data.title ||
            "GoodReport 🌍",

            notificationOptions

        )

        .then(() => {

            console.log(
                "GoodReport: Bildirim gösterildi!"
            );

        })

        .catch(error => {

            console.error(
                "GoodReport: Bildirim gösterilemedi:",
                error
            );

        })

    );

});


/* =========================
   BİLDİRİME TIKLAMA
========================= */

self.addEventListener(
    "notificationclick",
    event => {

        console.log(
            "GoodReport: Bildirime tıklandı."
        );


        event.notification.close();


        const url =
            event.notification.data?.url ||
            "/";


        event.waitUntil(

            clients.matchAll({

                type: "window",

                includeUncontrolled: true

            })

            .then(windowClients => {

                for (
                    const client
                    of windowClients
                ) {

                    if (
                        "focus" in client
                    ) {

                        client.navigate(url);

                        return client.focus();

                    }

                }


                if (
                    clients.openWindow
                ) {

                    return clients.openWindow(
                        url
                    );

                }

            })

        );

    }
);


/* =========================
   SERVICE WORKER INSTALL
========================= */

self.addEventListener(
    "install",
    event => {

        console.log(
            "GoodReport SW install edildi."
        );

        self.skipWaiting();

    }
);


/* =========================
   SERVICE WORKER AKTİF
========================= */

self.addEventListener(
    "activate",
    event => {

        console.log(
            "GoodReport SW aktif."
        );

        event.waitUntil(
            self.clients.claim()
        );

    }
);