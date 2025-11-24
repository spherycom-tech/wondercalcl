import * as React from 'react';
import * as ReactRouterDOM from 'react-router-dom';
import { Menu, X, Search, Calculator, ChevronRight, Grid2X2 } from 'lucide-react';
import { CATEGORIES, CALCULATORS } from '../constants';

const { Link, useLocation, useNavigate } = ReactRouterDOM;

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const navigate = useNavigate();
  const location = useLocation();

  // Scroll to top on route change
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Helper to count tools per category
  const getCategoryCount = (catId: string) => {
    return CALCULATORS.filter(c => c.categoryId === catId).length;
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    const match = CALCULATORS.find(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()));
    if (match) {
      navigate(`/calculator/${match.id}`);
      setSearchQuery('');
      setIsMenuOpen(false);
    }
  };

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsMenuOpen(false);
  };

  // Lock body scroll when menu is open
  React.useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isMenuOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0C0E] text-white font-['Plus_Jakarta_Sans'] selection:bg-lime-400 selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-40 h-24 flex items-center w-full bg-[#0C0C0E]/80 backdrop-blur-xl border-b border-white/5">
        <div className="w-full max-w-[1600px] mx-auto px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 group" onClick={() => setIsMenuOpen(false)}>
              <div className="bg-lime-400 p-2.5 rounded-2xl shadow-[0_0_20px_rgba(163,230,53,0.5)] group-hover:rotate-12 transition-transform duration-300">
                <Calculator className="w-6 h-6 text-black" strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-extrabold tracking-tight hidden sm:block">
                Wonder<span className="text-lime-400">Calc</span>
              </span>
            </Link>
          </div>

          {/* Search Bar - Hidden on home */}
          {location.pathname !== '/' && (
            <form onSubmit={handleSearch} className="hidden md:block flex-1 max-w-xl mx-12 animate-fade-in-up">
              <div className="relative group">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-lime-400 transition-colors" />
                <input
                  type="text"
                  placeholder="Search for a calculator..."
                  className="w-full pl-14 pr-6 py-4 bg-[#131315] border border-white/5 rounded-full text-sm font-medium text-white transition-all outline-none placeholder-gray-600 focus:ring-2 focus:ring-lime-400/20 focus:border-lime-400/50 shadow-inner"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </form>
          )}
          
           <div className="flex items-center gap-4">
              <button 
                onClick={toggleMenu}
                className={`
                  flex items-center gap-3 px-6 py-3 rounded-full font-bold text-sm transition-all duration-300 relative z-50
                  ${isMenuOpen 
                    ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.4)] scale-105' 
                    : 'bg-[#1C1C1E] text-white hover:bg-lime-400 hover:text-black border border-white/10 hover:border-lime-400'}
                `}
              >
                {isMenuOpen ? <X className="w-5 h-5" /> : <Grid2X2 className="w-5 h-5" />}
                <span className="hidden sm:inline">{isMenuOpen ? 'Close' : 'Menu'}</span>
              </button>
           </div>
        </div>
      </header>

      {/* Main Layout Area */}
      <div className="flex flex-1 max-w-[1600px] mx-auto w-full pt-6 relative">
        
        {/* Full Screen Menu Sheet - SLIDES DOWN FROM TOP */}
        {isMenuOpen && (
          <div className="fixed inset-0 z-30 bg-[#0C0C0E] animate-slide-down overflow-y-auto">
             <div className="max-w-7xl mx-auto px-6 py-28 md:py-32">
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 border-b border-white/10 pb-8">
                   <div>
                     <h2 className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-4">Categories</h2>
                     <p className="text-xl text-gray-400">Select a category to browse tools.</p>
                   </div>
                   <button 
                      onClick={() => handleNavigation('/')}
                      className="mt-6 md:mt-0 px-6 py-3 rounded-full border border-white/10 text-white font-bold hover:bg-white hover:text-black transition-colors"
                   >
                      Back to Home
                   </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {CATEGORIES.map((cat, idx) => {
                     const count = getCategoryCount(cat.id);
                     return (
                        <button
                          key={cat.id}
                          onClick={() => handleNavigation(`/category/${cat.id}`)}
                          className={`
                             group flex flex-col p-6 rounded-[2rem] border border-white/5 bg-[#161618] 
                             hover:bg-[#1C1C1E] hover:border-${cat.color.replace('text-', '')}/50 
                             transition-all duration-300 text-left relative overflow-hidden
                             hover:-translate-y-1 hover:shadow-2xl
                             animation-delay-${idx * 50}
                          `}
                        >
                           <div className="flex items-center justify-between mb-4 relative z-10">
                              <div className={`p-3 rounded-2xl bg-[#0C0C0E] border border-white/5 group-hover:bg-${cat.color.replace('text-', '')} group-hover:text-black transition-colors duration-300`}>
                                 <div className={`w-2 h-2 rounded-full ${cat.color.replace('text-', 'bg-')} group-hover:bg-black`}></div>
                              </div>
                              <span className="text-3xl font-black text-[#2C2C2E] group-hover:text-white/10 transition-colors">
                                 {String(count).padStart(2, '0')}
                              </span>
                           </div>
                           
                           <div className="relative z-10">
                              <h3 className="text-2xl font-bold text-white mb-1 group-hover:text-lime-400 transition-colors">{cat.name}</h3>
                              <p className="text-sm text-gray-500 font-medium group-hover:text-gray-300">{count} Calculators</p>
                           </div>

                           {/* Hover Gradient */}
                           <div className={`absolute inset-0 bg-gradient-to-br from-${cat.color.replace('text-', '')}/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
                        </button>
                     );
                  })}
                </div>
             </div>
          </div>
        )}

        {/* Main Content */}
        <main className={`flex-1 px-4 lg:px-10 py-6 w-full transition-all duration-500 ${isMenuOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
           {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;