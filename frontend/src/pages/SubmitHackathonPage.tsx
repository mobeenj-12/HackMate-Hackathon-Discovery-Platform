import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Send,
  ShieldAlert,
  Info,
  Calendar,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface SubmitHackathonPageProps {
  onOpenAuth: () => void;
}

type SubmitField = 'title' | 'organizer' | 'official_url' | 'description' | 'registration_deadline' | 'event_end';
type FieldErrors = Partial<Record<SubmitField, string>>;

const getUrlAssessment = (value: string): { error?: string; warning?: string } => {
  const trimmed = value.trim();
  if (!trimmed) {
    return { error: 'Please provide the official hackathon registration link.' };
  }

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
      return { error: 'Please enter a valid registration URL.' };
    }

    const hostname = parsed.hostname.toLowerCase();
    if (parsed.username || parsed.password ||
        /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|::1)/.test(hostname) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(hostname) ||
        hostname === 'metadata.google.internal' ||
        hostname.includes('xn--')) {
      return { warning: 'This link appears potentially unsafe. Please provide the official registration page.' };
    }

    if (parsed.protocol === 'http:') {
      return { warning: 'This link does not use HTTPS. Please verify the website before continuing.' };
    }

    return {
      warning: 'The link format is valid, but its authenticity has not been confirmed. Verify the official organizer before registering.'
    };
  } catch {
    return { error: 'This link doesn’t appear to be a valid URL. Please check it.' };
  }
};

const getServerFieldMessage = (field: SubmitField, detail: unknown): string | null => {
  if (!Array.isArray(detail)) return null;

  const fieldError = detail.find((item) => {
    const loc = item?.loc;
    return Array.isArray(loc) && loc[loc.length - 1] === field;
  });
  if (!fieldError) return null;

  const errorType = fieldError.type;
  const messages: Record<SubmitField, string> = {
    title: errorType === 'string_too_short'
      ? 'Hackathon title must contain at least 3 characters.'
      : 'Please enter the hackathon title.',
    organizer: errorType === 'string_too_short'
      ? 'Organizer name must contain at least 2 characters.'
      : "Please enter the organizer's name.",
    official_url: 'Please enter a valid registration URL.',
    description: errorType === 'string_too_short'
      ? 'Description must contain at least 10 characters.'
      : 'Please provide a description of the hackathon.',
    registration_deadline: 'Please enter a valid registration deadline.',
    event_end: 'Please enter a valid event end date.',
  };
  return messages[field];
};

export const SubmitHackathonPage: React.FC<SubmitHackathonPageProps> = ({ onOpenAuth }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    organizer: '',
    official_url: '',
    description: '',
    registration_start: '',
    registration_deadline: '',
    event_start: '',
    event_end: '',
    mode: 'Online',
    state: '',
    city: '',
    category: 'Software',
    eligibility: 'Open to All College Students',
    min_team_size: 1,
    max_team_size: 4,
    prize_pool: '',
    required_skills: '',
  });

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [createdHackathonId, setCreatedHackathonId] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (error) setError(null);
  };

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    const title = formData.title.trim();
    const organizer = formData.organizer.trim();
    const description = formData.description.trim();

    if (!title) errors.title = 'Please enter the hackathon title.';
    else if (title.length < 3) errors.title = 'Hackathon title must contain at least 3 characters.';

    if (!organizer) errors.organizer = "Please enter the organizer's name.";
    else if (organizer.length < 2) errors.organizer = "Organizer name must contain at least 2 characters.";

    const urlAssessment = getUrlAssessment(formData.official_url);
    if (urlAssessment.error) errors.official_url = urlAssessment.error;

    if (!description) errors.description = 'Please provide a description of the hackathon.';
    else if (description.length < 10) errors.description = 'Description must contain at least 10 characters.';

    if (formData.registration_start && formData.registration_deadline &&
        new Date(formData.registration_start) > new Date(formData.registration_deadline)) {
      errors.registration_deadline = 'Registration deadline must be after the registration start date.';
    }

    if (formData.event_start && formData.event_end &&
        new Date(formData.event_start) > new Date(formData.event_end)) {
      errors.event_end = 'Event end date must be after the event start date.';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setError(null);
    setFieldErrors({});
    setSubmitting(true);

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError('Please correct the highlighted fields before submitting.');
      setSubmitting(false);
      return;
    }

    const skillsArray = formData.required_skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const payload: any = {
        title: formData.title,
        organizer: formData.organizer,
        official_url: formData.official_url,
        description: formData.description,
        mode: formData.mode,
        state: formData.state || undefined,
        city: formData.city || undefined,
        category: formData.category,
        eligibility: formData.eligibility,
        min_team_size: Number(formData.min_team_size),
        max_team_size: Number(formData.max_team_size),
        prize_pool: formData.prize_pool || undefined,
        required_skills: skillsArray,
        registration_start: formData.registration_start ? new Date(formData.registration_start).toISOString() : undefined,
        registration_deadline: formData.registration_deadline ? new Date(formData.registration_deadline).toISOString() : undefined,
        event_start: formData.event_start ? new Date(formData.event_start).toISOString() : undefined,
        event_end: formData.event_end ? new Date(formData.event_end).toISOString() : undefined,
      };

      const res = await api.submitHackathon(payload);
      setCreatedHackathonId(res.id);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const serverFieldErrors: FieldErrors = {};
        (['title', 'organizer', 'official_url', 'description', 'registration_deadline', 'event_end'] as SubmitField[])
          .forEach((field) => {
            const message = getServerFieldMessage(field, err.detail);
            if (message) serverFieldErrors[field] = message;
          });

        if (Object.keys(serverFieldErrors).length > 0) {
          setFieldErrors(serverFieldErrors);
          setError('Please correct the highlighted fields before submitting.');
        } else if (err.status === 409 ||
                   (typeof err.detail === 'string' && err.detail.toLowerCase().includes('already'))) {
          setError('This hackathon or registration link has already been submitted.');
        } else if (err.status === 401 || err.status === 403) {
          setError('Please sign in again before submitting this hackathon.');
        } else if (err.status === 400 && typeof err.detail === 'string') {
          const detail = err.detail.toLowerCase();
          if (detail.includes('private') || detail.includes('local') || detail.includes('unauthorized')) {
            setError('This link appears potentially unsafe. Please provide the official registration page.');
          } else if (detail.includes('resolve') || detail.includes('connection')) {
            setError("We couldn't verify this link's safety. Please review the website and organizer before proceeding.");
          } else {
            setError('Please enter a valid registration URL.');
          }
        } else if (err.status >= 500) {
          setError('Something went wrong while submitting your hackathon. Please try again later.');
        } else {
          setError('Something went wrong while submitting your hackathon. Please try again later.');
        }
      } else if (err instanceof TypeError) {
        setError("We couldn't connect to the server. Please check your connection and try again.");
      } else {
        setError('Something went wrong while submitting your hackathon. Please try again later.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Community Contributions</span>
          </div>
          <h1 className="text-3xl font-extrabold image-background-copy tracking-tight">
            Submit a Hackathon Opportunity
          </h1>
          <p className="text-xs sm:text-sm image-background-copy mt-2 max-w-lg mx-auto">
            Know of a college, national, or company hackathon? Share it with the student community.
            Submissions are verified for safety and tagged as <strong>Community Submitted</strong>.
          </p>
        </div>

        {/* Success View */}
        {createdHackathonId ? (
          <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center shadow-lg space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Hackathon Submitted Successfully!</h2>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Your opportunity has been stored in PostgreSQL and is now discoverable by students across India.
            </p>
            <div className="pt-4 flex justify-center gap-3">
              <Link
                to={`/hackathons/${createdHackathonId}`}
                className="px-6 py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md"
              >
                View Your Listing
              </Link>
              <button
                onClick={() => {
                  setCreatedHackathonId(null);
                  setFormData({
                    title: '',
                    organizer: '',
                    official_url: '',
                    description: '',
                    registration_start: '',
                    registration_deadline: '',
                    event_start: '',
                    event_end: '',
                    mode: 'Online',
                    state: '',
                    city: '',
                    category: 'Software',
                    eligibility: 'Open to All College Students',
                    min_team_size: 1,
                    max_team_size: 4,
                    prize_pool: '',
                    required_skills: '',
                  });
                }}
                className="px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm">
            
            {/* Guidance banner */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 mb-6 text-xs text-slate-600 space-y-1">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-brand-600" />
                Submission Guidelines & SSRF Safety
              </span>
              <p>
                Provide the genuine official registration URL. Links are checked for security against
                private addresses and SSRF. Duplicate URLs and identical titles are rejected automatically.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2 p-4 mb-6 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-px" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              
              {/* Event Name & Organizer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hackathon Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.title)}
                    aria-describedby={fieldErrors.title ? 'title-error' : undefined}
                    placeholder="e.g. Pune TechSprint 2026"
                    className={`w-full text-xs rounded-xl border p-2.5 focus:border-brand-500 ${fieldErrors.title ? 'border-rose-400' : 'border-slate-300'}`}
                  />
                  {fieldErrors.title && <p id="title-error" className="text-[11px] text-rose-600 mt-1">{fieldErrors.title}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Organizer Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="organizer"
                    value={formData.organizer}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.organizer)}
                    aria-describedby={fieldErrors.organizer ? 'organizer-error' : undefined}
                    placeholder="e.g. Pune Student Developer Club"
                    className={`w-full text-xs rounded-xl border p-2.5 focus:border-brand-500 ${fieldErrors.organizer ? 'border-rose-400' : 'border-slate-300'}`}
                  />
                  {fieldErrors.organizer && <p id="organizer-error" className="text-[11px] text-rose-600 mt-1">{fieldErrors.organizer}</p>}
                </div>
              </div>

              {/* Official Registration Link */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Official Registration Page URL <span className="text-rose-500">*</span>
                </label>
                <input
                  type="url"
                  name="official_url"
                  value={formData.official_url}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.official_url)}
                  aria-describedby={fieldErrors.official_url ? 'official-url-error' : 'official-url-guidance'}
                  placeholder="https://hackathon-website.org/register"
                  className={`w-full text-xs rounded-xl border p-2.5 focus:border-brand-500 ${fieldErrors.official_url ? 'border-rose-400' : 'border-slate-300'}`}
                />
                {fieldErrors.official_url && <p id="official-url-error" className="text-[11px] text-rose-600 mt-1">{fieldErrors.official_url}</p>}
                {!fieldErrors.official_url && formData.official_url && getUrlAssessment(formData.official_url).warning && (
                  <p className="text-[11px] text-amber-700 mt-1">{getUrlAssessment(formData.official_url).warning}</p>
                )}
                <span id="official-url-guidance" className="text-[11px] text-slate-400 mt-0.5 block">
                  Students will be directed here when clicking 'Register'. Must begin with http:// or https://.
                </span>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description & Problem Themes <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? 'description-error' : undefined}
                  placeholder="Describe the hackathon objectives, format, judging criteria, and who should participate..."
                  className={`w-full text-xs rounded-xl border p-2.5 focus:border-brand-500 ${fieldErrors.description ? 'border-rose-400' : 'border-slate-300'}`}
                />
                {fieldErrors.description && <p id="description-error" className="text-[11px] text-rose-600 mt-1">{fieldErrors.description}</p>}
              </div>

              {/* Mode, Category, Prize */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Participation Mode
                  </label>
                  <select
                    name="mode"
                    value={formData.mode}
                    onChange={handleChange}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5 font-medium"
                  >
                    <option value="Online">Online</option>
                    <option value="Offline">Offline (In-Person)</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5 font-medium"
                  >
                    <option value="Software">Software</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Combined">Combined</option>
                    <option value="AI/ML">AI / Machine Learning</option>
                    <option value="Web3">Web3 & Blockchain</option>
                    <option value="Open Innovation">Open Innovation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prize Pool Information
                  </label>
                  <input
                    type="text"
                    name="prize_pool"
                    value={formData.prize_pool}
                    onChange={handleChange}
                    placeholder="e.g. ₹50,000 Cash Pool"
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              {/* Location (State & City for Offline/Hybrid) */}
              {formData.mode !== 'Online' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      State / Region
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="e.g. Maharashtra, Karnataka, Delhi"
                      className="w-full text-xs rounded-xl border border-slate-300 p-2.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Pune, Bengaluru, Mumbai"
                      className="w-full text-xs rounded-xl border border-slate-300 p-2.5 bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Dates Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Registration Deadline
                  </label>
                  <input
                    type="datetime-local"
                    name="registration_deadline"
                    value={formData.registration_deadline}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.registration_deadline)}
                    aria-describedby={fieldErrors.registration_deadline ? 'registration-deadline-error' : undefined}
                    className={`w-full text-xs rounded-xl border p-2.5 ${fieldErrors.registration_deadline ? 'border-rose-400' : 'border-slate-300'}`}
                  />
                  {fieldErrors.registration_deadline && (
                    <p id="registration-deadline-error" className="text-[11px] text-rose-600 mt-1">
                      {fieldErrors.registration_deadline}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Event Start Date
                  </label>
                  <input
                    type="datetime-local"
                    name="event_start"
                    value={formData.event_start}
                    onChange={handleChange}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              {/* Team Size & Skills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Maximum Team Size
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    name="max_team_size"
                    value={formData.max_team_size}
                    onChange={handleChange}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Recommended Tech Skills (Comma-separated)
                  </label>
                  <input
                    type="text"
                    name="required_skills"
                    value={formData.required_skills}
                    onChange={handleChange}
                    placeholder="e.g. Python, React, IoT, Flutter"
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5"
                  />
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Labeled as "Community Submitted" upon verification.
                </span>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Validating & Storing...' : 'Submit Hackathon'}
                </button>
              </div>

            </form>
          </div>
        )}

      </div>
    </div>
  );
};
