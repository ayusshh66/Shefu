# Shefuシ · The Living Kitchen

## Loading, navigation and personal Gemini keys

The navbar stays mounted while route chunks and API data load. The dashboard, inventory, recipe library, recipe detail, planner, shopping list, settings and generator have page-specific layouts. Retry controls handle failed reads. Previously loaded items stay visible during relevant refetches. Reduced motion disables shimmering and animated scroll. Scroll restoration waits for content height and yields to user gestures.

Settings and Generate share the API source controls. A first-time prompt lets the user select the shared API or connect a key. The backend persists dismissal and the chosen source. See the [personal Gemini guide](../backend/PERSONAL_GEMINI.md) for the new migration, server variables, endpoint contracts and test scope. The notes below describe the preceding redesign.

## What changed

The public kitchen, account pages and signed-in workspace share a cream, sage, butter and terracotta palette, local Outfit type, serif display titles, a tomato mark, responsive navigation and common form, search, loading and dialog components. Routes are lazy-loaded. The public walkthrough uses labelled samples. Authenticated views use API data.

The [Sushi Conveyor Belt Menu by DHxWhy](https://21st.dev/@dhxwhy/components/sushi-conveyor-menu) keeps the original perspective projection, belt seams, inertial drag, lift springs and plate-to-dialog animation. Cooking times and cuisine rings replace prices. The dialog opens the recipe workflow or registration.

The [Food Menu Scroll Carousel by Kedhareswer Naidu](https://21st.dev/@kedhareswer/components/dish-orbit-carousel) keeps the 50° GSAP swing, staggered opposing title wipes, card cross-fade, thumbnail track and colour-changing arc. The homepage ends the pinned sequence at the last sample and offers a skip link. Small screens and reduced-motion users can move through dishes manually. The generator and library use manual navigation so that scrolling stays available for reading and editing. Cooking times and real actions replace ratings and ordering. Both components were converted from the supplied TSX. The public catalog pages were accessible, and the original demos were rendered locally because the bookmarks preview URLs were inaccessible. See [credits and licenses](THIRD_PARTY.md).

The original carousel integration added the approved GSAP package, which includes ScrollTrigger. The Shefuシ upgrades add no application dependencies. Other interactions use Framer Motion, React and CSS. Local photos and illustrated plates are representative. Recipes without a suitable image match use a decorative plate. The database has no recipe image column.

## Navigation and motion

The floating bar shrinks inside a stable header slot. The carousel measures that slot for pinning. Router links use native anchor scrolling and restore positions on history navigation. The session introduction runs alongside the application, ends in under two seconds and skips on keyboard or pointer input. Reduced motion bypasses the intro. The local Noto Sans JP subset supplies シ on devices without a Japanese system font.

Primary actions share the adapted Arrow Fill Button. The tomato mascot carries groceries in the pantry and stirs a pot only during generation. See [component credits](THIRD_PARTY.md) for the independently written intro and the licensed button.

## Pantry and shopping

The pantry derives expiration from stored dates in local calendar time. Today through day seven is inclusive. Expired stock appears separately. Undated ingredients have no expiry warning. The quantity editor sends only a nonnegative decimal to the authenticated `PATCH /api/pantry/quantity/:id`. The SQL update filters by account and item, preserving the existing manual low-stock flag. Zero is displayed as out of stock.

Generated and saved recipes use the same comparison with the current serving count. Matching combines compatible pantry rows and skips expired stock. Cups, tablespoons and teaspoons use 240, 15 and 5 ml respectively. Weight, volume and counts stay separate. Check uncertain matches manually. The app only writes explicitly selected shortages using the existing shopping endpoints. A compatible unchecked row gets its quantity increased. Completed purchases remain separate. Each item is saved individually, so an interrupted batch can partially succeed. The interface identifies completed items and keeps the remaining selection. Concurrent edits in separate tabs can race.

## Generation and saving

The existing authenticated generation endpoint requests a batch of three using `GEMINI_RECIPE_MODEL` (default `gemini-3.1-flash-lite`) with one SDK attempt. The server checks the schema, number of recipes, names, instructions, servings, requested dietary tags and direct ingredient exclusions. These checks cannot establish that every ingredient is safe for a particular diet or allergy, or that two differently worded methods are genuinely different. Review generated recipes before relying on them. The prompt requests 6–12 practical steps, allowing four for very simple dishes. The server rejects repeated or insubstantial methods. The generated schema omits nutrition. Existing saved nutrition still displays. Step progress and ingredient checks last while the recipe remains open.

The response preserves the first recipe in `data` and adds the complete array in `recipes`. The UI accepts legacy responses, keeps generated results in memory across navigation for the signed-in session and retains previous results after a failed regeneration. Reloading or signing out clears unsaved ideas. The UI sends the existing save payload with corrected mappings for the ingredients and prep time. Opening results, switching, viewing details and saving issue no further Gemini requests. Saving persists the fields already supported by the API. Cooking tips remain available in the generated results only. One three-recipe response may consume more output tokens than the old single result.

The backend changes are limited to the pantry quantity endpoint and recipe generation. No changes were made to authentication, Axios interceptors, route protection, database models, migrations, PostgreSQL configuration or deployment.

## Verification for the Shefuシ upgrades

- Run `node --test tests/*.test.mjs` at the repository root for the recipe, quantity, expiry and shopping tests. The tests use isolated data and make no external requests. Run `npm --prefix frontend run lint` and `npm --prefix frontend run build` for frontend checks. The existing Fast Refresh warning in `context/AuthContext.jsx` remains.
- Headless Chrome rendered the production bundle against the Express routes, with an isolated, temporary PGlite PostgreSQL database initialized from the existing migration. Twelve routes were checked at widths of 320, 360, 390, 768, 1024 and 1440 pixels. Browser checks covered signup and login, logout, redirects, menu focus, reduced motion, section links, history, pantry expiry filters, quantity reload, manual shopping selections, a compatible merge, transferring shopping items, saving recipes, serving adjustments and meal planning.
- A live request with generic test ingredients returned HTTP 200 with three recipes containing 8, 7 and 7 steps. The provider received one request. An intercepted HTTP 429 tested recovery with an existing result. Production data, physical touch devices, screen readers and browsers other than Chrome were not tested.

### Files changed for these upgrades

| Area | Files |
| --- | --- |
| Branding and shell | `frontend/index.html`, `frontend/src/{App.jsx,index.css}`, `frontend/components/{AuthLayout,Kitchen,Navbar,ScrollManager,BrandIntro}.jsx`, `frontend/components/navbar.css`, `frontend/public/kitchen/{shi.ttf,OFL-NotoSansJP.txt}` |
| Shared actions and animation | `frontend/components/{ArrowFillButton,Mascot,ItemForm}.jsx`, `frontend/components/{arrow,mascot,orbit}.css` |
| Pages | `frontend/pages/{HomePage,Dashboard,Login,SignUp,Settings,MyRecipes,RecipeGenerator,RecipeDetail,Pantry,MealPlanner,ShoppingList}.jsx`, `frontend/pages/{home,inventory}.css` |
| Pantry comparison and methods | `frontend/components/{ingredients,usePantry}.js`, `frontend/components/{RecipeBody,MissingIngredients}.jsx`, `frontend/src/recipes.css` |
| Server | `backend/routes/{pantryItems,recipe}.js`, `backend/utils/gemini.js` |
| Tests and notes | `tests/{pantry-quantity,ingredients,recipe-generation}.test.mjs`, `readme.md`, `frontend/{REDESIGN,THIRD_PARTY}.md` |

## Existing backend findings left unchanged

| Location | Impact | Suggested separate fix |
| --- | --- | --- |
| `backend/routes/pantryItems.js` GET /stats | Ingredient usage is aggregated across accounts. The pantry count is the page length, capped at ten by default. | Scope the metrics query through the current user's recipes and return a separate total count. |
| `backend/routes/user.routes.js` PATCH /update | Preference writes update existing rows only and can report success for a new account with no preferences row. The profile displays a full name while edits change the username. | Upsert preferences, check affected rows and distinguish the username from the displayed name. |
| `backend/routes/user.routes.js` login and registration | Login nests the user one level deeper than sign-up. Unexpected errors can leave requests unanswered. | Normalize the response structure with a compatibility plan and return explicit error responses. The UI already reads both shapes. |
| `backend/routes/recipe.js` GET /all-recipe | An empty collection returns HTTP 400 with a success body. | Return HTTP 200 with an empty array. The meal picker handles the current response. |
| `backend/routes/mealPlans.js` GET /upcoming | A second handler is shadowed by the first. | Consolidate the handlers after verifying the desired contract. |
| `backend/routes/pantryItems.js` GET /expiring-soon | The endpoint reads day and uses UTC. The pantry now calculates local dates from the full inventory instead. | Accept the documented plural parameter while retaining compatibility. |
| `backend/routes/pantryItems.js` PATCH /update | The legacy full-item route reads `expirey_date` instead of `expiry_date`. | Correct the field mapping separately. The new quantity endpoint does not touch dates. |
| `backend/routes/shoppingListItems.js` POST /generate | The meal-plan generator references missing imports and an invalid ingredients column. | Repair the aggregation independently. The new shopping action uses the working list, create and update routes. |
| `backend/src/index.js` | PostgreSQL certificate verification is disabled. | Configure a trusted CA and enable [TLS certificate verification](https://nodejs.org/api/tls.html). |
| `backend/routes/user.routes.js` | Passwords use a fast HMAC construction. | Plan a separate gradual migration using [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). |

The existing sign-in screen linked to a missing password-reset route. A help page now explains the available signed-in password change. Email recovery would need a dedicated backend flow.

## Original redesign · modified files

- `backend/routes/recipe.js`
- `backend/utils/gemini.js`
- `frontend/components/Navbar.jsx`
- `frontend/index.html`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/pages/Dashboard.jsx`
- `frontend/pages/HomePage.jsx`
- `frontend/pages/Login.jsx`
- `frontend/pages/MealPlanner.jsx`
- `frontend/pages/MyRecipes.jsx`
- `frontend/pages/Pantry.jsx`
- `frontend/pages/RecipeDetail.jsx`
- `frontend/pages/RecipeGenerator.jsx`
- `frontend/pages/Settings.jsx`
- `frontend/pages/ShoppingList.jsx`
- `frontend/pages/SignUp.jsx`
- `frontend/src/App.jsx`
- `frontend/src/index.css`
- `frontend/src/main.jsx`

The frontend lockfile already had optional dependency repairs when this redesign started. Those changes were retained.

## Original redesign · new files

- `frontend/REDESIGN.md`
- `frontend/THIRD_PARTY.md`
- `frontend/components/AuthLayout.jsx`
- `frontend/components/DishOrbitCarousel.jsx`
- `frontend/components/ItemForm.jsx`
- `frontend/components/Kitchen.jsx`
- `frontend/components/RecipeBody.jsx`
- `frontend/components/RecipePhoto.jsx`
- `frontend/components/SushiConveyorMenu.jsx`
- `frontend/components/inventory.js`
- `frontend/components/orbit.css`
- `frontend/components/recipes.js`
- `frontend/pages/account.css`
- `frontend/pages/home.css`
- `frontend/pages/inventory.css`
- `frontend/public/kitchen/OFL.txt`
- `frontend/public/kitchen/cake.webp`
- `frontend/public/kitchen/chickpea.webp`
- `frontend/public/kitchen/curry.webp`
- `frontend/public/kitchen/egg.webp`
- `frontend/public/kitchen/fish.webp`
- `frontend/public/kitchen/greens.webp`
- `frontend/public/kitchen/grill.webp`
- `frontend/public/kitchen/mark.svg`
- `frontend/public/kitchen/orange.webp`
- `frontend/public/kitchen/outfit.woff2`
- `frontend/public/kitchen/paneer.webp`
- `frontend/public/kitchen/pasta.webp`
- `frontend/public/kitchen/place-setting.svg`
- `frontend/public/kitchen/rice.webp`
- `frontend/public/kitchen/room.webp`
- `frontend/public/kitchen/salad.webp`
- `frontend/public/kitchen/soup.webp`
- `frontend/public/kitchen/spaghetti.webp`
- `frontend/public/kitchen/steak.webp`
- `frontend/public/kitchen/tacos.webp`
- `frontend/public/kitchen/teriyaki.webp`
- `frontend/public/kitchen/toast.webp`
- `frontend/src/recipes.css`
- `tests/recipe-generation.test.mjs`