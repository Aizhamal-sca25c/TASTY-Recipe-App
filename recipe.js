
const API = "https://www.themealdb.com/api/json/v1/1";

const language = localStorage.getItem("tastyLanguage") || "en";

const text = {
    en: {
        back: "Back to recipes",
        loading: "Preparing your recipe...",
        ingredients: "Ingredients",
        instructions: "Cooking instructions",
        addFavorite: "♥ Add to favorites",
        removeFavorite: "♥ Remove from favorites",
        category: "CATEGORY",
        area: "Cuisine",
        noRecipe: "Recipe not found.",
        error: "Unable to load this recipe. Please try again.",
        ingredientCount: "ingredients",
        step: "Step",
        noInstructions: "Instructions are not available for this recipe.",
        openVideo: "Watch video tutorial ↗"
    },
    ru: {
        back: "Вернуться к рецептам",
        loading: "Загружаем рецепт...",
        ingredients: "Ингредиенты",
        instructions: "Приготовление",
        addFavorite: "♥ В избранное",
        removeFavorite: "♥ Удалить из избранного",
        category: "КАТЕГОРИЯ",
        area: "Кухня",
        noRecipe: "Рецепт не найден.",
        error: "Не удалось загрузить рецепт. Попробуйте ещё раз.",
        ingredientCount: "ингредиентов",
        step: "Шаг",
        noInstructions: "Инструкция для этого рецепта недоступна.",
        openVideo: "Смотреть видео ↗"
    }
};

function tr(key) {
    return text[language][key] || key;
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

function getIngredients(meal) {
    const ingredients = [];

    for (let i = 1; i <= 20; i++) {
        const name = meal[`strIngredient${i}`]?.trim();
        const measure = meal[`strMeasure${i}`]?.trim();

        if (name) {
            ingredients.push({
                name,
                measure: measure || ""
            });
        }
    }

    return ingredients;
}

function splitInstructions(instructions) {
    if (!instructions) return [];

    return instructions
        .replace(/\r/g, "\n")
        .split(/\n+|(?<=[.!?])\s+(?=[A-ZА-Я0-9])/)
        .map(step => step.trim())
        .filter(step => step.length > 10);
}

function renderRecipe(meal) {
    const ingredients = getIngredients(meal);
    const instructions = splitInstructions(meal.strInstructions);

    const favorites = getFavorites();
    const isFavorite = favorites.includes(meal.idMeal);

    const ingredientHTML = ingredients.map(item => `
        <li class="ingredient-item">
            <span class="ingredient-name">${escapeHTML(item.name)}</span>
            <span class="ingredient-measure">${escapeHTML(item.measure)}</span>
        </li>
    `).join("");

    const instructionHTML = instructions.length
        ? instructions.map((step, index) => `
            <div class="instruction-step">
                <span class="step-number">${index + 1}</span>
                <p class="step-text">${escapeHTML(step)}</p>
            </div>
        `).join("")
        : `<p class="step-text">${tr("noInstructions")}</p>`;

    const videoHTML = meal.strYoutube
        ? `<a class="source-link" href="${escapeHTML(meal.strYoutube)}" target="_blank" rel="noopener noreferrer">${tr("openVideo")}</a>`
        : "";

    document.title = `${meal.strMeal} | TASTY`;

    document.getElementById("backText").textContent = tr("back");

    document.getElementById("recipeContent").innerHTML = `
        <section class="recipe-hero">
            <img class="recipe-photo" src="${escapeHTML(meal.strMealThumb)}" alt="${escapeHTML(meal.strMeal)}">

            <div class="recipe-intro">
                <p class="eyebrow">${tr("category")}: ${escapeHTML(meal.strCategory || "Recipe")}</p>

                <h1 class="recipe-title">${escapeHTML(meal.strMeal)}</h1>

                <div class="recipe-meta">
                    <span class="meta-item">🌍 ${tr("area")}: ${escapeHTML(meal.strArea || "International")}</span>
                    <span class="meta-item">🥕 ${ingredients.length} ${tr("ingredientCount")}</span>
                </div>

                <p class="recipe-description">
                    ${language === "ru"
                        ? "Подготовьте ингредиенты и следуйте пошаговой инструкции, чтобы приготовить это блюдо."
                        : "Prepare your ingredients and follow the step-by-step instructions to make this delicious dish."}
                </p>

                <div class="recipe-actions">
                    <button class="action-btn" id="favoriteRecipeBtn">
                        ${isFavorite ? tr("removeFavorite") : tr("addFavorite")}
                    </button>
                    <button class="action-btn secondary" id="printBtn">
                        ${language === "ru" ? "Распечатать рецепт" : "Print recipe"}
                    </button>
                </div>
                ${videoHTML}
            </div>
        </section>

        <section class="recipe-details">
            <div class="detail-panel">
                <h2>${tr("ingredients")}</h2>
                <ul class="ingredients-list">
                    ${ingredientHTML || `<li>${tr("noRecipe")}</li>`}
                </ul>
            </div>

            <div class="detail-panel">
                <h2>${tr("instructions")}</h2>
                <div class="instructions">
                    ${instructionHTML}
                </div>
            </div>
        </section>
    `;

    document.getElementById("favoriteRecipeBtn").addEventListener("click", () => {
        let updatedFavorites = getFavorites();
        const alreadySaved = updatedFavorites.includes(meal.idMeal);

        if (alreadySaved) {
            updatedFavorites = updatedFavorites.filter(id => id !== meal.idMeal);
        } else {
            updatedFavorites.push(meal.idMeal);
        }

        saveFavorites(updatedFavorites);
        renderRecipe(meal);
    });

    document.getElementById("printBtn").addEventListener("click", () => {
        window.print();
    });
}

async function loadRecipe() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const content = document.getElementById("recipeContent");

    if (!id) {
        content.innerHTML = `<p class="error-message">${tr("noRecipe")}</p>`;
        return;
    }

    document.getElementById("loadingText").textContent = tr("loading");

    try {
        const response = await fetch(`${API}/lookup.php?i=${encodeURIComponent(id)}`);
        if (!response.ok) throw new Error("Request failed");

        const data = await response.json();

        if (!data.meals || !data.meals.length) {
            content.innerHTML = `<p class="error-message">${tr("noRecipe")}</p>`;
            return;
        }

        renderRecipe(data.meals[0]);
    } catch (error) {
        console.error(error);
        content.innerHTML = `<p class="error-message">${tr("error")}</p>`;
    }
}

loadRecipe();

