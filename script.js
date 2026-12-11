
const API = "https://www.themealdb.com/api/json/v1/1";
const TRANSLATE_API = "https://api.mymemory.translated.net/get";

const translations = {
    en: {
        home: "Home",
        categories: "Categories",
        favorites: "Favorites",
        eyebrow: "YOUR DAILY DOSE OF INSPIRATION",
        heroTitle: "Discover recipes.<br>Love every bite.",
        heroDescription: "Find something delicious to cook today. Explore simple recipes and discover new flavors.",
        searchPlaceholder: "Search in English or Russian",
        search: "Search",
        surprise: "Surprise me with a random recipe",
        imageCaption: "GOOD FOOD. GOOD MOOD.",
        explore: "EXPLORE",
        categoriesTitle: "Find your favorite",
        categoriesNote: "A little inspiration for your next meal.",
        loading: "Loading...",
        loadingRecipes: "Finding something delicious...",
        popularTitle: "Popular recipes",
        newsletterEyebrow: "A LITTLE FOOD INSPIRATION",
        newsletterTitle: "Make every meal special.",
        newsletterText: "Discover recipes, try new flavors and enjoy the process.",
        exploreRecipes: "Explore recipes ↗",
        footerText: "Made for people who love good food.",
        viewRecipe: "View recipe →",
        noResults: "No recipes found. Try another search.",
        favoritesTitle: "Your favorite recipes",
        allRecipes: "All recipes",
        searchResults: "SEARCH RESULTS",
        categoryResults: "CATEGORY",
        saved: "Saved to favorites",
        removed: "Removed from favorites",
        error: "Something went wrong. Please try again.",
        noFavorites: "You haven't saved any recipes yet.",
        recipeCount: "recipes"
    },
    ru: {
        home: "Главная",
        categories: "Категории",
        favorites: "Избранное",
        eyebrow: "ВАША ЕЖЕДНЕВНАЯ ДОЗА ВДОХНОВЕНИЯ",
        heroTitle: "Открывайте рецепты.<br>Наслаждайтесь вкусом.",
        heroDescription: "Найдите что-нибудь вкусное для приготовления сегодня. Изучайте простые рецепты и открывайте новые вкусы.",
        searchPlaceholder: "Поиск на русском или английском",
        search: "Найти",
        surprise: "Удиви меня случайным рецептом",
        imageCaption: "ВКУСНАЯ ЕДА. ХОРОШЕЕ НАСТРОЕНИЕ.",
        explore: "ИССЛЕДУЙТЕ",
        categoriesTitle: "Найдите любимое",
        categoriesNote: "Немного вдохновения для следующего блюда.",
        loading: "Загрузка...",
        loadingRecipes: "Ищем что-нибудь вкусное...",
        popularTitle: "Популярные рецепты",
        newsletterEyebrow: "НЕМНОГО ВДОХНОВЕНИЯ",
        newsletterTitle: "Пусть каждый приём пищи будет особенным.",
        newsletterText: "Открывайте рецепты, пробуйте новые вкусы и наслаждайтесь процессом.",
        exploreRecipes: "Смотреть рецепты ↗",
        footerText: "Создано для тех, кто любит вкусную еду.",
        viewRecipe: "Посмотреть рецепт →",
        noResults: "Рецепты не найдены. Попробуйте другой запрос.",
        favoritesTitle: "Ваши любимые рецепты",
        allRecipes: "Все рецепты",
        searchResults: "РЕЗУЛЬТАТЫ ПОИСКА",
        categoryResults: "КАТЕГОРИЯ",
        saved: "Добавлено в избранное",
        removed: "Удалено из избранного",
        error: "Что-то пошло не так. Попробуйте ещё раз.",
        noFavorites: "Вы пока не добавили рецепты в избранное.",
        recipeCount: "рецептов"
    }
};

let currentLanguage = localStorage.getItem("tastyLanguage") || "en";
let currentMeals = [];
let showingFavorites = false;

const recipeGrid = document.getElementById("recipeGrid");
const categoryList = document.getElementById("categoryList");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const randomBtn = document.getElementById("randomBtn");
const favoritesBtn = document.getElementById("favoritesBtn");
const resultsTitle = document.getElementById("resultsTitle");
const resultsEyebrow = document.getElementById("resultsEyebrow");
const recipeCount = document.getElementById("recipeCount");

function t(key) {
    return translations[currentLanguage][key] || key;
}

function getFavorites() {
    try {
        return JSON.parse(localStorage.getItem("tastyFavorites")) || [];
    } catch {
        return [];
    }
}

function saveFavorites(favorites) {
    localStorage.setItem("tastyFavorites", JSON.stringify(favorites));
}

function applyLanguage() {
    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.dataset.i18n;
        if (translations[currentLanguage][key]) {
            element.innerHTML = translations[currentLanguage][key];
        }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const key = element.dataset.i18nPlaceholder;
        element.placeholder = t(key);
    });

    document.querySelectorAll(".lang-btn").forEach(button => {
        button.classList.toggle("active", button.dataset.lang === currentLanguage);
    });

    if (showingFavorites) {
        resultsTitle.textContent = t("favoritesTitle");
    } else if (!searchInput.value.trim()) {
        resultsTitle.textContent = t("popularTitle");
    }

    renderRecipes(currentMeals);
}

async function translateText(text, from, to) {
    const url = `${TRANSLATE_API}?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Translation request failed");

        const data = await response.json();
        const translated = data.responseData?.translatedText;

        if (!translated || data.responseStatus !== 200) return text;

        return translated;
    } catch (error) {
        console.warn("Translation unavailable:", error);
        return text;
    }
}

async function fetchMeals(url) {
    recipeGrid.innerHTML = `<p class="loading-text">${t("loadingRecipes")}</p>`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("API request failed");

        const data = await response.json();
        currentMeals = data.meals || [];
        showingFavorites = false;
        renderRecipes(currentMeals);
    } catch (error) {
        console.error(error);
        recipeGrid.innerHTML = `<p class="error-message">${t("error")}</p>`;
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${API}/list.php?c=list`);
        const data = await response.json();
        const categories = data.meals || [];

        categoryList.innerHTML = "";

        const allButton = document.createElement("button");
        allButton.className = "category-btn active";
        allButton.textContent = t("allRecipes");
        allButton.addEventListener("click", () => {
            setActiveCategory(allButton);
            resultsTitle.textContent = t("popularTitle");
            resultsEyebrow.textContent = "FRESH IDEAS";
            fetchMeals(`${API}/search.php?s=`);
        });
        categoryList.appendChild(allButton);

        categories.forEach(category => {
            const button = document.createElement("button");
            button.className = "category-btn";
            button.textContent = category.strCategory;

            button.addEventListener("click", () => {
                setActiveCategory(button);
                resultsTitle.textContent = category.strCategory;
                resultsEyebrow.textContent = t("categoryResults");
                fetchMeals(`${API}/filter.php?c=${encodeURIComponent(category.strCategory)}`);
            });

            categoryList.appendChild(button);
        });
    } catch (error) {
        console.error("Categories error:", error);
        categoryList.innerHTML = `<p class="error-message">${t("error")}</p>`;
    }
}

function setActiveCategory(activeButton) {
    document.querySelectorAll(".category-btn").forEach(button => {
        button.classList.remove("active");
    });
    activeButton.classList.add("active");
}

function renderRecipes(meals) {
    if (!meals || meals.length === 0) {
        recipeGrid.innerHTML = `<p class="empty-message">${showingFavorites ? t("noFavorites") : t("noResults")}</p>`;
        recipeCount.textContent = "";
        return;
    }

    const favorites = getFavorites();

    recipeCount.textContent = `${meals.length} ${t("recipeCount")}`;

    recipeGrid.innerHTML = meals.map(meal => {
        const isFavorite = favorites.includes(meal.idMeal);
        const image = meal.strMealThumb || "";

        return `
            <article class="recipe-card">
                <div class="card-image-wrap">
                    <img
                        class="card-image"
                        src="${image}"
                        alt="${escapeHTML(meal.strMeal)}"
                        loading="lazy"
                    >
                    <button
                        class="favorite-btn ${isFavorite ? "saved" : ""}"
                        data-favorite="${meal.idMeal}"
                        aria-label="Add to favorites"
                        title="Favorites"
                    >♥</button>
                </div>
                <div class="card-content">
                    <p class="card-category">${escapeHTML(meal.strCategory || "Recipe")}</p>
                    <h3 class="card-title">${escapeHTML(meal.strMeal)}</h3>
                    <div class="card-bottom">
                        <span class="card-country">${escapeHTML(meal.strArea || "TASTY selection")}</span>
                        <button class="view-recipe" data-recipe="${meal.idMeal}">
                            ${t("viewRecipe")}
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join("");
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

async function searchRecipes(event) {
    event.preventDefault();

    const query = searchInput.value.trim();
    if (!query) return;

    resultsEyebrow.textContent = t("searchResults");
    resultsTitle.textContent = query;

    let searchQuery = query;

    if (/[а-яё]/i.test(query)) {
        searchQuery = await translateText(query, "ru", "en");
    }

    await fetchMeals(`${API}/search.php?s=${encodeURIComponent(searchQuery)}`);
    document.getElementById("recipes").scrollIntoView({ behavior: "smooth" });
}

async function showRandomRecipe() {
    try {
        randomBtn.disabled = true;
        randomBtn.textContent = t("loading");

        const response = await fetch(`${API}/random.php`);
        const data = await response.json();

        if (data.meals?.length) {
            openRecipe(data.meals[0].idMeal);
        }
    } catch (error) {
        alert(t("error"));
    } finally {
        randomBtn.disabled = false;
        randomBtn.innerHTML = `✨ <span>${t("surprise")}</span>`;
    }
}

function openRecipe(id) {
    window.location.href = `recipe.html?id=${encodeURIComponent(id)}`;
}

function toggleFavorite(id) {
    let favorites = getFavorites();

    if (favorites.includes(id)) {
        favorites = favorites.filter(item => item !== id);
        alert(t("removed"));
    } else {
        favorites.push(id);
        alert(t("saved"));
    }

    saveFavorites(favorites);

    if (showingFavorites) {
        showFavorites();
    } else {
        renderRecipes(currentMeals);
    }
}

function showFavorites() {
    showingFavorites = true;
    resultsTitle.textContent = t("favoritesTitle");
    resultsEyebrow.textContent = "YOUR COLLECTION";

    const favoriteIds = getFavorites();

    if (favoriteIds.length === 0) {
        currentMeals = [];
        renderRecipes([]);
        document.getElementById("recipes").scrollIntoView({ behavior: "smooth" });
        return;
    }

    recipeGrid.innerHTML = `<p class="loading-text">${t("loadingRecipes")}</p>`;

    Promise.all(
        favoriteIds.map(id =>
            fetch(`${API}/lookup.php?i=${id}`)
                .then(response => response.json())
                .then(data => data.meals?.[0] || null)
                .catch(() => null)
        )
    ).then(meals => {
        currentMeals = meals.filter(Boolean);
        renderRecipes(currentMeals);
    });

    document.getElementById("recipes").scrollIntoView({ behavior: "smooth" });
}

searchForm.addEventListener("submit", searchRecipes);
randomBtn.addEventListener("click", showRandomRecipe);
favoritesBtn.addEventListener("click", showFavorites);

document.querySelectorAll(".lang-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentLanguage = button.dataset.lang;
        localStorage.setItem("tastyLanguage", currentLanguage);
        applyLanguage();
        loadCategories();
    });
});

recipeGrid.addEventListener("click", event => {
    const favoriteButton = event.target.closest("[data-favorite]");
    const recipeButton = event.target.closest("[data-recipe]");

    if (favoriteButton) {
        toggleFavorite(favoriteButton.dataset.favorite);
    }

    if (recipeButton) {
        openRecipe(recipeButton.dataset.recipe);
    }
});

applyLanguage();
loadCategories();
fetchMeals(`${API}/search.php?s=`);


