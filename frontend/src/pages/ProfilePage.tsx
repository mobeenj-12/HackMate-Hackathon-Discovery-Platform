import React, { useState, useEffect } from 'react';
import {
  User,
  GraduationCap,
  Briefcase,
  MapPin,
  Github,
  Linkedin,
  Globe,
  Lock,
  Eye,
  CheckCircle2,
  Sparkles,
  Plus,
  X
} from 'lucide-react';
import { StudentProfile } from '../types';
import { api } from '../services/api';
import { useAuth, DEMO_STUDENTS } from '../context/AuthContext';
import { SkillBadge } from '../components/SkillBadge';

const POPULAR_SKILLS = [
  'React',
  'TypeScript',
  'JavaScript',
  'Python',
  'FastAPI',
  'Node.js',
  'Java',
  'C++',
  'UI/UX Design',
  'Figma',
  'Machine Learning',
  'Data Science',
  'AI',
  'Cloud',
  'AWS',
  'Cybersecurity',
  'IoT',
  'Arduino',
  'Robotics',
  'Blockchain',
  'Solidity',
  'Web3',
  'Flutter',
  'Android',
  'Presentation',
  'Pitching',
];

const DOMAINS = ['Software', 'Hardware', 'Combined', 'AI/ML', 'Web3', 'Open Innovation'];

export const ProfilePage: React.FC = () => {
  const { studentProfile, setProfile, switchDemoStudent, isDemoMode } = useAuth();

  const [fullName, setFullName] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [academicYear, setAcademicYear] = useState('3rd Year');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [preferredDomains, setPreferredDomains] = useState<string[]>([]);
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [isEmailPublic, setIsEmailPublic] = useState(false);

  const [customSkill, setCustomSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (studentProfile) {
      setFullName(studentProfile.full_name || '');
      setCollege(studentProfile.college || '');
      setBranch(studentProfile.branch || '');
      setAcademicYear(studentProfile.academic_year || '3rd Year');
      setBio(studentProfile.bio || '');
      setAvatarUrl(studentProfile.avatar_url || '');
      setSkills(studentProfile.skills || []);
      setPreferredDomains(studentProfile.preferred_domains || []);
      setState(studentProfile.state || '');
      setCity(studentProfile.city || '');
      setGithubUrl(studentProfile.github_url || '');
      setLinkedinUrl(studentProfile.linkedin_url || '');
      setPortfolioUrl(studentProfile.portfolio_url || '');
      setIsEmailPublic(Boolean(studentProfile.is_email_public));
    }
  }, [studentProfile]);

  const toggleSkill = (skill: string) => {
    if (skills.includes(skill)) {
      setSkills(skills.filter((s) => s !== skill));
    } else {
      setSkills([...skills, skill]);
    }
  };

  const handleAddCustomSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSkill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setCustomSkill('');
    }
  };

  const toggleDomain = (domain: string) => {
    if (preferredDomains.includes(domain)) {
      setPreferredDomains(preferredDomains.filter((d) => d !== domain));
    } else {
      setPreferredDomains([...preferredDomains, domain]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateProfile({
        full_name: fullName,
        college,
        branch,
        academic_year: academicYear,
        bio,
        avatar_url: avatarUrl || undefined,
        skills,
        preferred_domains: preferredDomains,
        state: state || undefined,
        city: city || undefined,
        github_url: githubUrl || undefined,
        linkedin_url: linkedinUrl || undefined,
        portfolio_url: portfolioUrl || undefined,
        is_email_public: isEmailPublic,
      });
      setProfile(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to update student profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold image-background-copy tracking-tight">
              Student Profile & Tech Skills
            </h1>
            <p className="text-xs sm:text-sm image-background-copy mt-1">
              Your profile is used for explainable skill matching and hackathon recommendations.
            </p>
          </div>

          {/* Quick Persona Switcher for Evaluation */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold image-background-copy hidden sm:inline">Active Persona:</span>
            <select
              value={studentProfile?.id || ''}
              onChange={(e) => switchDemoStudent(e.target.value)}
              className="text-xs rounded-xl border border-slate-300 bg-white p-2 font-bold text-slate-800 shadow-sm"
            >
              {DEMO_STUDENTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role.split(' ')[0]})
                </option>
              ))}
            </select>
          </div>
        </div>

        {savedSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Profile and skill sets saved successfully!</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Profile Edit Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Card 1: Academic & Basic Info */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-brand-600" />
              <span>Academic Credentials</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  College / University <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="e.g. IIT Bombay, DTU Delhi, VIT Vellore"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Branch / Major <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="e.g. Computer Science, Electronics, AI & Data Science"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Academic Year <span className="text-rose-500">*</span>
                </label>
                <select
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5 font-medium"
                >
                  <option value="1st Year">1st Year (Freshman)</option>
                  <option value="2nd Year">2nd Year (Sophomore)</option>
                  <option value="3rd Year">3rd Year (Junior)</option>
                  <option value="4th Year">4th Year (Senior)</option>
                  <option value="Postgraduate">Postgraduate (Masters / PhD)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Short Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share your interests, recent projects, or what kind of hackathons you're looking to tackle..."
                className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
              />
            </div>
          </div>

          {/* Card 2: Tech Skills & Explainable Matcher Pool */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-600" />
                <span>Skills & Technologies</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select skills you have experience with. Teams with matching requirements will see high match scores.
              </p>
            </div>

            {/* Popular Skills Chips */}
            <div className="flex flex-wrap gap-2 pt-2">
              {POPULAR_SKILLS.map((skill) => {
                const selected = skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`text-xs px-3 py-1.5 rounded-xl border font-medium transition-all ${
                      selected
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {skill} {selected ? '✓' : '+'}
                  </button>
                );
              })}
            </div>

            {/* Custom Skill Input */}
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                placeholder="Add other skill (e.g. Next.js, Rust, OpenCV)..."
                className="text-xs rounded-xl border border-slate-300 p-2.5 flex-1"
              />
              <button
                type="button"
                onClick={handleAddCustomSkill}
                className="px-4 py-2 text-xs font-bold bg-slate-900 text-white rounded-xl hover:bg-slate-800"
              >
                Add Skill
              </button>
            </div>

            {/* Selected Skills Summary */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                Active Skills ({skills.length}):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-brand-50 text-brand-800 border border-brand-200"
                  >
                    <span>{s}</span>
                    <button
                      type="button"
                      onClick={() => toggleSkill(s)}
                      className="text-brand-500 hover:text-brand-800 ml-0.5"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Card 3: Domains & Location */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-brand-600" />
              <span>Preferred Domains & Location</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Preferred Hackathon Domains
              </label>
              <div className="flex flex-wrap gap-2">
                {DOMAINS.map((domain) => {
                  const selected = preferredDomains.includes(domain);
                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => toggleDomain(domain)}
                      className={`text-xs px-3 py-1.5 rounded-xl border font-medium transition-all ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {domain}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">State / Region</label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="e.g. Karnataka, Maharashtra, Delhi"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru, Pune, Mumbai"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>
            </div>
          </div>

          {/* Card 4: Links & Privacy */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Globe className="w-5 h-5 text-brand-600" />
              <span>Public Profile Links & Privacy</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">GitHub Profile</label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/username"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">LinkedIn Profile</label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Portfolio URL</label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://yourportfolio.dev"
                  className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                />
              </div>
            </div>

            {/* Email Privacy Toggle */}
            <div className="pt-2 flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <div>
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  Email Privacy Protection
                </span>
                <p className="text-[11px] text-slate-500">
                  By default, your email address is private and hidden on public profiles.
                </p>
              </div>

              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isEmailPublic}
                  onChange={(e) => setIsEmailPublic(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
              </label>
            </div>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
            >
              {saving ? 'Saving Profile...' : 'Save Profile Changes'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
