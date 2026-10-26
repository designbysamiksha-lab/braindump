import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/auth';
import { isConfigured } from './lib/supabase';
import { Layout, Loading } from './components/Layout';
import { SignIn } from './pages/SignIn';
import { Setup } from './pages/Setup';
import { Shelf } from './pages/Shelf';
import { NewBank } from './pages/NewBank';
import { BankPage } from './pages/Bank';
import { CreateKeepsake } from './pages/CreateKeepsake';
import { KeepsakePage } from './pages/Keepsake';
import { BankSettings } from './pages/BankSettings';
import { Join } from './pages/Join';
import { OnThisDay } from './pages/OnThisDay';
import { Me } from './pages/Me';

// The PDF and zip tools are heavy, so they load only when someone opens Download.
const Download = lazy(() => import('./pages/Download').then((m) => ({ default: m.Download })));

export function App() {
  const { session, loading } = useAuth();
  if (!isConfigured) return <Setup />;
  if (loading) return <Loading />;
  if (!session) return <SignIn />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Shelf />} />
        <Route path="new" element={<NewBank />} />
        <Route path="b/:id" element={<BankPage />} />
        <Route path="b/:id/add" element={<CreateKeepsake />} />
        <Route path="b/:id/settings" element={<BankSettings />} />
        <Route path="k/:keepsakeId" element={<KeepsakePage />} />
        <Route path="k/:keepsakeId/edit" element={<CreateKeepsake />} />
        <Route path="join/:code" element={<Join />} />
        <Route path="on-this-day" element={<OnThisDay />} />
        <Route path="me" element={<Me />} />
        <Route
          path="download"
          element={
            <Suspense fallback={<Loading />}>
              <Download />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
