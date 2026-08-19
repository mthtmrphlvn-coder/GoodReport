self.addEventListener("push", event => {
    console.log("🔥 GoodReport PUSH GELDİ!");

    let data = {
        title: "GoodReport 🌍",
        body: "Yeni bir iyi haber var!",
        url: "/"
    };

    if (event.data) {
        try {
            data = event.data.json();
            console.log("Push data:", data);
        } catch (error) {
            console.log("JSON okunamadı:", error);

            data.body = event.data.text();
        }
    }

    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: "/icon.png",
            badge: "/icon.png",
            data: {
                url: data.url || "/"
            },
            tag: "goodreport-news",
            requireInteraction: false
        })
    );
});


self.addEventListener("notificationclick", event => {
    event.notification.close();

    const url = event.notification.data?.url || "/";

    event.waitUntil(
        clients.matchAll({
            type: "window",
            includeUncontrolled: true
        }).then(windowClients => {

            for (const client of windowClients) {
                if ("focus" in client) {
                    client.navigate(url);
                    return client.focus();
                }
            }

            if (clients.openWindow) {
                return clients.openWindow(url);
            }
        })
    );
});