import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass, ArrowRight, ExternalLink } from 'lucide-react';
import { Hackathon } from '../types';
import { api } from '../services/api';
import { HackathonCard } from '../components/HackathonCard';
import { useAuth } from '../context/AuthContext';

interface SavedPageProps {
  onOpenAuth: () => void;
}

export const SavedPage: React.FC<SavedPageProps> = ({ onOpenAuth }) => {
  const { isAuthenticated } = useAuth();
  const [savedItems, setSavedItems] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadSaved = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await api.getSavedHackathons();
      setSavedItems(data);
    } catch (err) {
      console.error('Error fetching saved hackathons:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, [isAuthenticated]);

  const handleSaveToggle = (id: string, isSaved: boolean) => {
    if (!isSaved) {
      setSavedItems((prev) => prev.filter((item) => item.id !== id));
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <Bookmark className="w-12 h-12 text-brand-600 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Student Authentication Required</h2>
        <p className="text-xs text-slate-500 mb-6">
          Sign in or test with a student persona to view your saved hackathons.
        </p>
        <button
          onClick={onOpenAuth}
          className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md"
        >
          Student Login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold image-background-copy tracking-tight">
              Saved Hackathons
            </h1>
            <p className="text-xs sm:text-sm image-background-copy mt-1">
              Your bookmarked opportunities, synced across your devices.
            </p>
          </div>

          <Link
            to="/hackathons"
            className="inline-flex items-center gap-1.5 text-xs font-bold image-background-copy hover:text-white"
          >
            <span>Browse More Hackathons</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Saved List Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : savedItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedItems.map((hackathon) => (
              <HackathonCard
                key={hackathon.id}
                hackathon={{ ...hackathon, is_saved: true }}
                onSaveToggle={handleSaveToggle}
              />
            ))}
          </div>
        ) : (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
            <Bookmark className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">You haven't saved any hackathons yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Click the bookmark icon on any hackathon card to save it here for quick reference.
            </p>
            <Link
              to="/hackathons"
              className="mt-2 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold shadow-md shadow-brand-500/20"
            >
              <Compass className="w-4 h-4" />
              Discover Events
            </Link>
          </div>
        )}

      </div>
    </div>
  );
};
