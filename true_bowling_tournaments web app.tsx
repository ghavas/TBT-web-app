import React, { useState } from 'react';
import { 
  Menu, X, Calendar, Facebook, Trophy, 
  FileText, Activity, MapPin, Award, ExternalLink
} from 'lucide-react';

const LogoPlaceholder = ({ className = "text-xl" }) => (
  <div className={`relative inline-flex items-center justify-center bg-[#233A5E] px-3 py-2 ${className}`}>
    {/* Yellow box outline */}
    <div className="absolute inset-0 border-[3px] border-[#FFD700] m-[3px]"></div>
    {/* Tall yellow text */}
    <span 
      className="relative z-10 font-bold text-[#FFD700] tracking-tighter uppercase whitespace-nowrap mt-1"
      style={{ 
        fontFamily: '"Impact", "Oswald", sans-serif', 
        transform: 'scaleY(1.4)', 
        textShadow: '2px 2px 3px rgba(0,0,0,0.7)',
        padding: '0 4px'
      }}
    >
      TrueBowling Tournaments
    </span>
  </div>
);

const NavItem = ({ label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`px-4 py-2 text-sm font-bold uppercase tracking-wider transition-colors duration-200
      ${active 
        ? 'text-[#FFD700] border-b-2 border-[#FFD700]' 
        : 'text-[#FFD700]/70 hover:text-[#FFD700] hover:bg-[#1a2c47] rounded-md'}`}
  >
    {label}
  </button>
);

const Card = ({ children, className = '' }) => (
  <div className={`bg-[#1d304e] border border-[#2a4570] rounded-xl shadow-lg p-6 ${className}`}>
    {children}
  </div>
);

const HomeView = () => (
  <div className="space-y-8 animate-in fade-in duration-500">
    <section className="text-center py-12 px-4 rounded-2xl bg-[#1d304e] border border-[#2a4570] shadow-xl">
      <h2 className="text-3xl md:text-5xl font-extrabold text-[#FFD700] mb-6 tracking-tight drop-shadow-md">
        Welcome to True Bowling Tournaments
      </h2>
      <div className="max-w-2xl mx-auto p-6 bg-[#17263e] rounded-xl border-l-4 border-[#FFD700]">
        <p className="text-lg md:text-xl text-[#FFD700] font-medium leading-relaxed">
          Find the live feed and Event information on our Facebook Tournament Brand Page: True Bowling Tournaments.
        </p>
        <a 
          href="https://facebook.com" 
          target="_blank" 
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 bg-[#1877F2] hover:bg-[#1864f2] text-white px-6 py-3 rounded-full font-bold transition-transform active:scale-95 shadow-lg"
        >
          <Facebook className="w-5 h-5" />
          Visit our Facebook Page
        </a>
      </div>
    </section>

    <Card className="flex flex-col items-center text-center border-t-4 border-t-[#FFD700]">
      <div className="w-16 h-16 bg-[#17263e] rounded-full flex items-center justify-center mb-4 border border-[#2a4570]">
        <Calendar className="text-[#FFD700] w-8 h-8" />
      </div>
      <h3 className="text-2xl font-bold text-[#FFD700] mb-4">Upcoming Events</h3>
      <p className="text-[#FFD700]/90 text-lg">
        There is no news of any upcoming tournaments at this time.
      </p>
    </Card>
  </div>
);

const MemorialView = () => {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="text-center">
        <h2 className="text-3xl md:text-5xl font-extrabold text-[#FFD700] mb-2 uppercase tracking-wide drop-shadow-md">
          Allan Feid Sr. Memorial
        </h2>
        <div className="h-1 w-24 bg-[#FFD700] mx-auto rounded-full mt-4"></div>
      </div>

      <div className="space-y-6">
        <Card className="border-l-4 border-l-[#FFD700]">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="w-6 h-6 text-[#FFD700]" />
            <h3 className="text-2xl font-bold text-[#FFD700]">2026 Memorial Tournament & Live Scoring</h3>
          </div>
          <p className="text-[#FFD700]/80 mb-4 leading-relaxed">
            Summary: The 2026 Allan Feid Sr. Memorial Tournament brought together top competitors for an exciting weekend of bowling. Live scoring was provided throughout the event to keep fans and participants updated frame-by-frame.
          </p>
          <button className="flex items-center gap-2 text-[#233A5E] bg-[#FFD700] hover:bg-[#e6c200] px-4 py-2 rounded-lg font-bold transition-colors">
            <ExternalLink className="w-4 h-4" /> View Live Scoring Archive
          </button>
        </Card>

        <Card className="border-l-4 border-l-[#FFD700]">
          <div className="flex items-center gap-3 mb-4">
            <Trophy className="w-6 h-6 text-[#FFD700]" />
            <h3 className="text-2xl font-bold text-[#FFD700]">2026 Results (Summarized)</h3>
          </div>
          <p className="text-[#FFD700]/80 leading-relaxed">
            Summary: Details for the 2026 tournament results are archived here, showcasing the top performers in the qualifying rounds, the thrilling top 5 stepladder finals, and the final SMART money prize distribution for youth bowlers.
          </p>
        </Card>

        <Card className="border-l-4 border-l-[#FFD700]">
          <div className="flex items-center gap-3 mb-4">
            <Trophy className="w-6 h-6 text-[#FFD700]/70" />
            <h3 className="text-2xl font-bold text-[#FFD700]">2025 Results (Summarized)</h3>
          </div>
          <p className="text-[#FFD700]/80 leading-relaxed">
            Summary: A look back at the 2025 Allan Feid Sr. Memorial. The event featured a packed roster, challenging lane conditions, and crowned a hard-fought champion after a grueling final stepladder match.
          </p>
        </Card>
      </div>
    </div>
  );
};

const PastResultsView = () => (
  <div className="space-y-8 animate-in fade-in duration-500">
    <div className="text-center mb-8">
      <h2 className="text-3xl md:text-5xl font-extrabold text-[#FFD700] mb-2 uppercase tracking-wide drop-shadow-md">
        Past Results
      </h2>
      <div className="h-1 w-24 bg-[#FFD700] mx-auto rounded-full mt-4"></div>
    </div>

    <div className="space-y-6">
      <Card className="border-l-4 border-l-[#FFD700] relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Award className="w-32 h-32 text-[#FFD700]" />
        </div>
        <h3 className="text-2xl font-bold text-[#FFD700] mb-2">Jr Gold Qualifier 04.06.24</h3>
        <div className="space-y-3 text-[#FFD700]/90">
          <p className="leading-relaxed">
            <strong>Summary:</strong> This specialized qualifier event determined the representatives heading to the national Junior Gold Championships. Competition was fierce across multiple squads to secure the highly coveted spots.
          </p>
          <div className="flex items-center gap-2 mt-2 opacity-80">
             <MapPin className="w-4 h-4" /> <span>Official Qualifier Event</span>
          </div>
        </div>
      </Card>

      <Card className="border-l-4 border-l-[#FFD700] relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <FileText className="w-32 h-32 text-[#FFD700]" />
        </div>
        <h3 className="text-2xl font-bold text-[#FFD700] mb-2">04.25 Results</h3>
        <div className="space-y-3 text-[#FFD700]/90">
          <p className="leading-relaxed">
            <strong>Summary Format:</strong> This unique tournament featured a dual-pattern format to test versatility. 
          </p>
          <ul className="list-disc list-inside space-y-2 mt-2 ml-2 bg-[#17263e] p-4 rounded-lg border border-[#2a4570]">
            <li><strong>Tournament Patterns:</strong> Included Pattern #1 for odd lanes and Pattern #2 for even lanes.</li>
            <li><strong>Game by Game Results:</strong> Tracked games 1 through 4.</li>
            <li><strong>Finals:</strong> Game 5 served as Final Results / Jr Gold Qualifier Results using strictly scratch scores.</li>
          </ul>
        </div>
      </Card>
    </div>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'memorial', label: 'Allan Feid Sr. Memorial' },
    { id: 'past', label: 'Past Results' },
  ];

  const handleNavClick = (id) => {
    setActiveTab(id);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#233A5E] text-[#FFD700] font-sans selection:bg-[#FFD700] selection:text-[#233A5E] flex flex-col">
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-[#233A5E] border-b border-[#1d304e] shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            
            {/* Logo area */}
            <div 
              className="flex-shrink-0 flex items-center cursor-pointer"
              onClick={() => handleNavClick('home')}
            >
              <LogoPlaceholder className="text-xl md:text-2xl" />
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:block">
              <div className="ml-10 flex items-baseline space-x-2">
                {navLinks.map(link => (
                  <NavItem 
                    key={link.id}
                    label={link.label}
                    active={activeTab === link.id}
                    onClick={() => handleNavClick(link.id)}
                  />
                ))}
              </div>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-[#FFD700] hover:text-[#FFD700]/70 hover:bg-[#1a2c47] focus:outline-none"
              >
                {isMobileMenuOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-20 left-0 w-full bg-[#1d304e] border-b border-[#2a4570] shadow-xl animate-in slide-in-from-top-2">
            <div className="px-2 pt-2 pb-4 space-y-1 sm:px-3">
              {navLinks.map(link => (
                <button
                  key={link.id}
                  onClick={() => handleNavClick(link.id)}
                  className={`block w-full text-left px-4 py-4 rounded-md text-base font-bold uppercase tracking-wide
                    ${activeTab === link.id 
                      ? 'bg-[#233A5E] text-[#FFD700] border-l-4 border-[#FFD700]' 
                      : 'text-[#FFD700]/70 hover:bg-[#233A5E] hover:text-[#FFD700]'}`}
                >
                  {link.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Main Content Area */}
      <main className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12">
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'memorial' && <MemorialView />}
        {activeTab === 'past' && <PastResultsView />}
      </main>

      {/* Footer */}
      <footer className="bg-[#17263e] border-t border-[#1d304e] py-8 text-center mt-auto">
        <div className="max-w-4xl mx-auto px-4 text-[#FFD700]/70 text-sm">
          <p>© 2026 All Rights Reserved. Developed by Greg Havas - Creator of TrueBowlingTournaments.</p>
        </div>
      </footer>
    </div>
  );
}