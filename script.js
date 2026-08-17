const buttons = document.querySelectorAll("nav button");
const cards = document.querySelectorAll(".news-card");
const searchInput = document.getElementById("searchInput");
const notificationButton = document.getElementById("notificationButton");

// Kategori butonları
buttons.forEach(button => {
    button.addEventListener("click", () => {

        const category = button.textContent
            .replace(/[^\p{L}]/gu, "")
            .toUpperCase();

        cards.forEach(card => {
            const categoryText = card.querySelector("span")
                .textContent
                .trim()
                .toUpperCase();

            if (category === "DÜNYA" || categoryText === category) {
                card.style.display = "block";
            } else {
                card.style.display = "none";
            }
        });
    });
});

// Haber arama
searchInput.addEventListener("input", () => {
    const searchText = searchInput.value.toLowerCase();

    cards.forEach(card => {
        const title = card.querySelector("h2").textContent.toLowerCase();
        const description = card.querySelector("p").textContent.toLowerCase();

        if (
            title.includes(searchText) ||
            description.includes(searchText)
        ) {
            card.style.display = "block";
        } else {
            card.style.display = "none";
        }
    });
});

// Bildirimler
notificationButton.addEventListener("click", async () => {

    if (!("Notification" in window)) {
        alert("Tarayıcın bildirimleri desteklemiyor.");
        return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {

        notificationButton.textContent = "🔔 Bildirimler Açık";

        new Notification("Good Report 🌍", {
            body: "İyi haber bildirimleri artık açık!"
        });

    } else if (permission === "denied") {

        alert("Bildirim izni engellenmiş. Tarayıcı ayarlarından Good Report için bildirimlere izin ver.");

    } else {

        alert("Bildirim izni verilmedi.");
    }
});