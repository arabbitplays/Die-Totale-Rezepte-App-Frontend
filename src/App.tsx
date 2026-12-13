import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAuth } from './auth/RequireAuth';
import { Layout } from './components/Layout';
import { RecipeListProvider } from './components/RecipeListProvider';
import { ToastProvider } from './components/ToastProvider';
import { LoginPage } from './pages/LoginPage';
import { RecipeCreatorPage } from './pages/RecipeCreatorPage';
import { RecipePage } from './pages/RecipePage';
import { ShoppingListPage } from './pages/ShoppingListPage';
import { ThemeProvider } from './theme/ThemeProvider';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <RecipeListProvider>
              <Routes>
                <Route element={<Layout />}>
                  <Route index element={<ShoppingListPage />} />
                  <Route path="recipes/:name" element={<RecipePage />} />
                  <Route
                    path="recipe-creator"
                    element={
                      <RequireAuth>
                        <RecipeCreatorPage />
                      </RequireAuth>
                    }
                  />
                  <Route path="sign-in" element={<LoginPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </RecipeListProvider>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
