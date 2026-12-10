import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';

import { LandingPage } from './pages/LandingPage';
import { HackathonsPage } from './pages/HackathonsPage';
import { HackathonDetailPage } from './pages/HackathonDetailPage';
import { FindTeamPage } from './pages/FindTeamPage';
import { TeamDetailPage } from './pages/TeamDetailPage';
import { MyTeamsPage } from './pages/MyTeamsPage';
import { SubmitHackathonPage } from './pages/SubmitHackathonPage';
import { SavedPage } from './pages/SavedPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';

export const App: React.FC = () => {
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar onOpenAuth={() => setAuthModalOpen(true)} />
      
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/hackathons" element={<HackathonsPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/hackathons/:id" element={<HackathonDetailPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/find-team" element={<FindTeamPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/teams/:id" element={<TeamDetailPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/my-teams" element={<MyTeamsPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/submit-hackathon" element={<SubmitHackathonPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/saved" element={<SavedPage onOpenAuth={() => setAuthModalOpen(true)} />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
};

export default App;
