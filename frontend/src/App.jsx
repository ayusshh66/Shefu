import BrandIntro from '../components/BrandIntro';
import { lazy, Suspense, useState } from 'react';
import ScrollManager from '../components/ScrollManager';
import { MotionConfig } from 'framer-motion';
import Navbar from '../components/Navbar';
import RouteLoading from '../components/Loading';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Pages
const Login = lazy(() => import('../pages/Login'));
const SignUp = lazy(() => import('../pages/SignUp'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const Pantry = lazy(() => import('../pages/Pantry'));
const RecipeGenerator = lazy(() => import('../pages/RecipeGenerator'));
const MyRecipes = lazy(() => import('../pages/MyRecipes'));
const RecipeDetail = lazy(() => import('../pages/RecipeDetail'));
const MealPlanner = lazy(() => import('../pages/MealPlanner'));
const ShoppingList = lazy(() => import('../pages/ShoppingList'));
const Settings = lazy(() => import('../pages/Settings'));
const HomePage = lazy(() => import('../pages/HomePage'));

// Components
import ProtectedRoute from '../components/ProtectedRoute';

function Shell() {
  const { user } = useAuth();
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <BrandIntro />
      <Navbar />
      <Suspense fallback={<RouteLoading />}>
        <ScrollManager />
        <SessionRoutes key={user?.user?.email || user?.email || 'public'} />
      </Suspense>
    </MotionConfig>
  );
}
function SessionRoutes() {
  const generation = useState({ recipes: [], active: 0, saved: {}, revision: 0 });
  // Allow saving an idea again after its saved copy was deleted.
  const forgetSaved = (id) =>
    generation[1]((s) => ({
      ...s,
      saved: Object.fromEntries(Object.entries(s.saved).filter(([, savedId]) => savedId !== id)),
    }));
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />

      <Route
        path="/reset-password"
        element={
          <main id="main" className="page stack">
            <h1>Password help</h1>
            <p>
              Email password resets aren’t available. If you know your current password, sign in and
              change it in Settings.
            </p>
            <Link to="/login" className="text-link">
              Back to sign in
            </Link>
          </main>
        }
      />
      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pantry"
        element={
          <ProtectedRoute>
            <Pantry />
          </ProtectedRoute>
        }
      />
      <Route
        path="/generate"
        element={
          <ProtectedRoute>
            <RecipeGenerator generation={generation} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recipes"
        element={
          <ProtectedRoute>
            <MyRecipes onDelete={forgetSaved} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recipes/:id"
        element={
          <ProtectedRoute>
            <RecipeDetail onDelete={forgetSaved} />
          </ProtectedRoute>
        }
      />
      <Route
        path="/meal-plan"
        element={
          <ProtectedRoute>
            <MealPlanner />
          </ProtectedRoute>
        }
      />
      <Route
        path="/shopping-list"
        element={
          <ProtectedRoute>
            <ShoppingList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
function App() {
  return (
    <>
      <AuthProvider>
        <BrowserRouter>
          <Shell />
        </BrowserRouter>
        <Toaster position="bottom-center" />
      </AuthProvider>
    </>
  );
}

export default App;
