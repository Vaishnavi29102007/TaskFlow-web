import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Kanban,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../hooks/useAuth';

const FEATURES = [
  {
    icon: Kanban,
    title: 'Fluid Kanban Boards',
    description:
      'Drag and drop task cards smoothly across To Do, In Progress, and Completed columns with instant MongoDB persistence.',
    accent: 'from-violet-500/25 to-indigo-500/10 text-violet-300',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    description:
      'Track completion rates, overdue tasks, priority distribution, and weekly productivity directly from live workspace data.',
    accent: 'from-cyan-500/25 to-blue-500/10 text-cyan-300',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Enforce Admin and Member permissions at the API layer with JWT authentication and bcrypt password hashing.',
    accent: 'from-fuchsia-500/25 to-pink-500/10 text-pink-300',
  },
  {
    icon: Users,
    title: 'Team Workload Visibility',
    description:
      'Assign tasks to team members, track assigned vs. completed counts, and manage workspace roles effortlessly.',
    accent: 'from-indigo-500/25 to-violet-500/10 text-indigo-300',
  },
  {
    icon: CalendarClock,
    title: 'Smart Deadline Tracking',
    description:
      'Spot urgent and overdue deliverables at a glance with timeline grouping and an interactive monthly calendar view.',
    accent: 'from-amber-500/25 to-rose-500/10 text-amber-300',
  },
  {
    icon: Search,
    title: 'Instant Search & Filtering',
    description:
      'Slice across tasks by title, status, priority, assignee, deadline window, or sort order in milliseconds.',
    accent: 'from-emerald-500/25 to-cyan-500/10 text-emerald-300',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Launch Your Workspace',
    description:
      'Sign up in seconds to initialize your team workspace. The first account automatically receives Admin privileges.',
  },
  {
    step: '02',
    title: 'Assign & Organize Work',
    description:
      'Create tasks with priorities and deadlines, assign team members, and structure sprints on the Kanban board.',
  },
  {
    step: '03',
    title: 'Track Progress & Ship',
    description:
      'Monitor weekly productivity charts, resolve overdue blockers early, and celebrate completed milestones.',
  },
];

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#070913]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#security" className="hover:text-white transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary text-sm py-2 px-4">
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary text-sm py-2 px-4">
                  Login
                </Link>
                <Link to="/signup" className="btn-primary text-sm py-2 px-4">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold text-violet-200 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Modern MERN Team Task Management SaaS
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Manage Your Team.{' '}
              <span className="bg-gradient-to-r from-violet-400 via-cyan-300 to-pink-400 bg-clip-text text-transparent">
                Organize Your Work.
              </span>{' '}
              Achieve More.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              TaskFlow unifies Kanban sprint boards, role-based task assignment, live productivity
              analytics, and deadline tracking in one fast, dark-mode SaaS command center.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={isAuthenticated ? '/dashboard' : '/signup'}
                className="btn-primary px-7 py-3.5 text-base"
              >
                {isAuthenticated ? 'Open Workspace' : 'Get Started Free'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="btn-secondary px-7 py-3.5 text-base">
                  Sign In to Workspace
                </Link>
              )}
            </div>
          </div>

          {/* Stylized Dashboard Preview */}
          <div className="mt-16 max-w-5xl mx-auto glass-panel p-4 sm:p-6 border-white/15 relative">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-400/80" />
                <span className="w-3 h-3 rounded-full bg-amber-400/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
                <span className="ml-3 text-xs text-slate-400 font-medium">
                  TaskFlow Workspace Preview
                </span>
              </div>
              <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                Live Sync Enabled
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  col: 'To Do',
                  dot: 'bg-slate-400',
                  cards: [
                    { title: 'API Rate Limiter Setup', tag: 'High', tone: 'text-rose-300 bg-rose-500/15' },
                    { title: 'Customer Onboarding Docs', tag: 'Low', tone: 'text-cyan-300 bg-cyan-500/15' },
                  ],
                },
                {
                  col: 'In Progress',
                  dot: 'bg-violet-400',
                  cards: [
                    { title: 'Kanban Drag & Drop Sync', tag: 'High', tone: 'text-rose-300 bg-rose-500/15' },
                    { title: 'Role Permissions Audit', tag: 'Medium', tone: 'text-amber-300 bg-amber-500/15' },
                  ],
                },
                {
                  col: 'Completed',
                  dot: 'bg-emerald-400',
                  cards: [
                    { title: 'JWT Auth & Bcrypt Hashing', tag: 'High', tone: 'text-emerald-300 bg-emerald-500/15' },
                    { title: 'MongoDB Atlas Schemas', tag: 'Medium', tone: 'text-emerald-300 bg-emerald-500/15' },
                  ],
                },
              ].map((column) => (
                <div
                  key={column.col}
                  className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
                    <span className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${column.dot}`} />
                      {column.col}
                    </span>
                    <span className="text-slate-500">{column.cards.length}</span>
                  </div>
                  {column.cards.map((card) => (
                    <div
                      key={card.title}
                      className="rounded-xl bg-[#0d132c]/90 border border-white/[0.08] p-3 hover:border-violet-400/35 transition-colors"
                    >
                      <p className="text-xs font-semibold text-white">{card.title}</p>
                      <div className="mt-2.5 flex items-center justify-between">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${card.tone}`}>
                          {card.tag}
                        </span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 border-t border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Platform Capabilities
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
              Everything high-performing teams need
            </h2>
            <p className="text-slate-400 mt-3 text-sm sm:text-base">
              Built end-to-end with React, Express, JWT security, and MongoDB for reliable daily execution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description, accent }) => (
              <div
                key={title}
                className="glass-card p-6 hover:border-violet-400/35 hover:-translate-y-0.5 transition-all duration-200"
              >
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${accent} border border-white/10 flex items-center justify-center mb-4`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 border-t border-white/[0.06] bg-white/[0.015]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              How It Works
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
              From signup to shipped in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div key={item.step} className="glass-card p-6 relative overflow-hidden">
                <span className="font-display text-4xl font-extrabold bg-gradient-to-r from-violet-400/30 to-cyan-400/30 bg-clip-text text-transparent">
                  {item.step}
                </span>
                <h3 className="text-lg font-semibold text-white mt-3">{item.title}</h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Callout */}
      <section id="security" className="py-16 border-t border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="glass-panel p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8 border-violet-500/20">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Zap className="w-4 h-4" />
                Production-Ready Security Architecture
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                Ready to organize your team&apos;s workflow?
              </h3>
              <p className="text-sm text-slate-300">
                Protected REST endpoints, server-enforced Admin &amp; Member roles, and real-time MongoDB
                persistence out of the box.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/signup" className="btn-primary px-6 py-3">
                Create Workspace
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/[0.07] py-8 bg-[#060812]/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
            <span className="text-xs text-slate-500">
              &copy; {new Date().getFullYear()} TaskFlow SaaS. Built with MERN Stack.
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <Link to="/login" className="hover:text-white transition-colors">
              Login
            </Link>
            <Link to="/signup" className="hover:text-white transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
