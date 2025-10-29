// Initialize when page loads
document.addEventListener('DOMContentLoaded', function () {
    // Check which page we're on and run appropriate function
    const path = window.location.pathname;
    const page = path.split('/').pop();

    if (page === 'index.html' || page === '') {
        loadRecipes();
    } else if (page === 'add-recipe.html') {
        setupAddRecipe();
        setupImageUpload();
    } else if (page === 'browse.html') {
        loadRecipeIdeas();
        setupSearch();
    }
});

// Setup image upload/paste functionality
function setupImageUpload() {
    const uploadArea = document.getElementById('imageUploadArea');
    const fileInput = document.getElementById('imageFileInput');
    const imagePreview = document.getElementById('imagePreview');
    const uploadContent = document.getElementById('imageUploadContent');

    if (!uploadArea) return; // Only run on add-recipe page

    // Click to select file
    uploadArea.addEventListener('click', function () {
        fileInput.click();
    });

    // Handle file selection
    fileInput.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            processImageFile(file);
        }
    });

    // Handle paste event
    document.addEventListener('paste', function (e) {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let item of items) {
            if (item.type.startsWith('image/')) {
                const file = item.getAsFile();
                processImageFile(file);
                break;
            }
        }
    });

    // Handle drag and drop
    uploadArea.addEventListener('dragover', function (e) {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', function () {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', function (e) {
        e.preventDefault();
        uploadArea.classList.remove('dragover');

        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith('image/')) {
            processImageFile(files[0]);
        }
    });

    // Process image file and convert to data URL
    function processImageFile(file) {
        const reader = new FileReader();

        reader.onload = function (e) {
            const dataURL = e.target.result;

            // Store the data URL in hidden input
            document.getElementById('recipeImageData').value = dataURL;

            // Show preview
            imagePreview.src = dataURL;
            imagePreview.classList.remove('d-none');
            uploadContent.classList.add('d-none');
        };

        reader.readAsDataURL(file);
    }
}

// Load saved recipes on My Recipes page
function loadRecipes() {
    const recipes = getRecipes();
    const container = document.getElementById('recipeList');

    if (recipes.length === 0) {
        container.innerHTML = '<p>No recipes yet. <a href="add-recipe.html">Add your first recipe!</a></p>';
        return;
    }

    // Create HTML for each recipe 
    container.innerHTML = recipes.map(recipe => `
        <div class="col-md-6 col-lg-4">
            <div class="card recipe-card">
                <div class="recipe-image-container">
                    <img src="${recipe.image || 'https://via.placeholder.com/300x200?text=No+Image'}" 
                         class="recipe-image-aspect" alt="${recipe.name}">
                </div>
                <div class="card-body">
                    <div class="recipe-header">
                        <div class="recipe-title">
                            <h5 class="card-title">${recipe.name}</h5>
                        </div>
                        <span class="cooking-time">${recipe.time} mins</span>
                    </div>
                    <div class="recipe-content">
                        <p><strong>Ingredients:</strong></p>
                        <ul class="ingredient-list">
                            ${recipe.ingredients.map(ing => `<li>${ing}</li>`).join('')}
                        </ul>
                        <p><strong>Instructions:</strong> ${recipe.instructions.substring(0, 100)}...</p>
                        <button class="btn btn-outline-danger btn-sm" onclick="deleteRecipe(${recipe.id})">Delete</button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}
// Setup form on Add Recipe page
function setupAddRecipe() {
    document.getElementById('recipeForm').addEventListener('submit', function (e) {
        e.preventDefault();

        // Get form values
        const name = document.getElementById('recipeName').value;
        const ingredients = document.getElementById('recipeIngredients').value.split('\n');
        const instructions = document.getElementById('recipeInstructions').value;
        const time = document.getElementById('cookingTime').value;
        const imageData = document.getElementById('recipeImageData').value;

        // Create recipe object
        const recipe = {
            id: Date.now(), // Simple ID using timestamp
            name: name,
            ingredients: ingredients,
            instructions: instructions,
            time: time,
            image: imageData || 'https://via.placeholder.com/300x200?text=No+Image'
        };

        // Save recipe
        saveRecipe(recipe);

        // Show success message and redirect
        alert('Recipe saved successfully!');
        window.location.href = 'index.html';
    });
}

// Load recipe ideas from API on Browse page
function loadRecipeIdeas() {
    const container = document.getElementById('recipeIdeas');

    // Show loading message
    container.innerHTML = '<p>Loading recipe ideas...</p>';

    // Simple API call to get random recipes
    fetch('https://www.themealdb.com/api/json/v1/1/random.php')
        .then(response => response.json())
        .then(data => {
            const meal = data.meals[0];
            displayMealCard(meal, container);
        })
        .catch(error => {
            container.innerHTML = '<p>Could not load recipe ideas. Please try again later.</p>';
        });
}

// Display a meal card from API
function displayMealCard(meal, container) {
    // Create a unique ID for this meal to use in our save function
    const mealId = 'meal_' + meal.idMeal;


    container.innerHTML = `
        <div class="col-12">
            <div class="card recipe-card">
                <img src="${meal.strMealThumb}" class="recipe-image" alt="${meal.strMeal}">
                <div class="card-body">
                    <div class="recipe-header">
                        <div class="recipe-title">
                            <h3>${meal.strMeal}</h3>
                        </div>
                        <span class="cooking-time">30 mins</span>
                    </div>
                    <div class="recipe-content">
                        <p><strong>Category:</strong> ${meal.strCategory}</p>
                        <p><strong>Area:</strong> ${meal.strArea}</p>
                        <p>${meal.strInstructions.substring(0, 200)}...</p>
                        <button class="btn btn-success" onclick="saveMealAsRecipe('${mealId}')">
                            Save This Recipe
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Store the meal data temporarily so we can access it later
    window.tempMeals = window.tempMeals || {};
    window.tempMeals[mealId] = meal;
}

// Setup search functionality
function setupSearch() {
    document.getElementById('searchBox').addEventListener('input', function (e) {
        const searchTerm = e.target.value.trim();
        const container = document.getElementById('recipeIdeas');

        // Clear results if search is empty
        if (searchTerm === '') {
            loadRecipeIdeas();
            return;
        }

        // Show loading message
        container.innerHTML = '<p>Searching for recipes...</p>';

        // Search API for recipes matching the search term
        fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(searchTerm)}`)
            .then(response => response.json())
            .then(data => {
                if (!data.meals) {
                    container.innerHTML = '<p>No recipes found. Try a different search term.</p>';
                    return;
                }
                console.log(data.meals, 'yo')

                // Display all found recipes
                container.innerHTML = '<h3>Search Results:</h3>';
                data.meals.forEach(meal => {
                    const mealElement = document.createElement('div');
                    const mealId = 'meal_' + meal.idMeal;

                    mealElement.innerHTML = `
                        <div class="col-12 mb-4">
                            <div class="card recipe-card">
                                <img src="${meal.strMealThumb}" class="recipe-image" alt="${meal.strMeal}">
                                <div class="card-body">
                                    <div class="recipe-header">
                                        <div class="recipe-title">
                                            <h4>${meal.strMeal}</h4>
                                        </div>
                                        <span class="cooking-time">30 mins</span>
                                    </div>
                                    <div class="recipe-content">
                                        <p><strong>Category:</strong> ${meal.strCategory}</p>
                                        <p><strong>Area:</strong> ${meal.strArea}</p>
                                        <p>${meal.strInstructions.substring(0, 150)}...</p>
                                        <button class="btn btn-success" onclick="saveMealAsRecipe('${mealId}')">
                                            Save This Recipe
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;

                    container.appendChild(mealElement);

                    // Store the meal data temporarily
                    window.tempMeals = window.tempMeals || {};
                    window.tempMeals[mealId] = meal;
                });
            })
            .catch(error => {
                container.innerHTML = '<p>Error searching for recipes. Please try again.</p>';
            });
    });
}

// Save a meal from API as a recipe 
function saveMealAsRecipe(mealId) {
    const meal = window.tempMeals[mealId];

    if (!meal) {
        alert('Error: Could not find recipe data');
        return;
    }

    // Extract ingredients from the meal object
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal['strIngredient' + i];
        const measure = meal['strMeasure' + i];

        if (ingredient && ingredient.trim() !== '') {
            ingredients.push(`${measure} ${ingredient}`.trim());
        }
    }

    const recipe = {
        id: Date.now(),
        name: meal.strMeal,
        ingredients: ingredients,
        instructions: meal.strInstructions,
        time: '30', // Default time
        image: meal.strMealThumb
    };

    saveRecipe(recipe);
    alert('Recipe saved to your collection! Go to "My Recipes" to see it.');
}

// Helper function to save recipe to localStorage
function saveRecipe(recipe) {
    const recipes = getRecipes();
    recipes.push(recipe);
    localStorage.setItem('recipes', JSON.stringify(recipes));
}

// Helper function to get recipes from localStorage
function getRecipes() {
    return JSON.parse(localStorage.getItem('recipes')) || [];
}

// Delete a recipe
function deleteRecipe(id) {
    if (confirm('Delete this recipe?')) {
        const recipes = getRecipes().filter(recipe => recipe.id !== id);
        localStorage.setItem('recipes', JSON.stringify(recipes));
        loadRecipes(); // Reload the display
    }
}