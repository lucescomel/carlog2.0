import { useLocation, Link } from 'react-router-dom';
import { Car, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

const TITLES = {
  '/':            'Tableau de bord',
  '/vehicles':    'Mes véhicules',
  '/profile':     'Mon profil',
};

export default function Topbar() {
  const { pathname } = useLocation();
  const { user }     = useAuth();
  const { theme, setChoice } = useTheme();

  const isDark     = theme === 'dark';
  const ThemeIcon  = isDark ? Sun : Moon;
  const themeLabel = isDark ? 'Passer en mode clair' : 'Passer en mode sombre';

  const title = TITLES[pathname] || 'Carlog';

  return (
    <header className="h-16 bg-surface border-b border-card flex items-center justify-between px-4 md:px-6 flex-shrink-0">
      {/* Mobile logo */}
      <div className="flex items-center gap-2 md:hidden">
        <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
          <Car className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-gray-900">Carlog</span>
      </div>

      {/* Desktop title */}
      <h1 className="hidden md:block text-lg font-semibold text-gray-900">{title}</h1>

      {/* Right actions */}
      <div className="flex items-center gap-[5px] md:gap-[13px]">
        <button
          type="button"
          onClick={() => setChoice(isDark ? 'light' : 'dark')}
          className="w-[55px] h-[55px] md:w-[34px] md:h-[34px] flex items-center justify-center rounded-[13px] text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          title={themeLabel}
          aria-label={themeLabel}
        >
          <ThemeIcon size={21} strokeWidth={1.5} absoluteStrokeWidth />
        </button>
        <Link
          to="/profile"
          className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center hover:bg-primary-200 transition-colors"
          title="Mon profil"
        >
          <span className="text-xs font-semibold text-primary-700">
            {user?.first_name?.[0]}{user?.last_name?.[0]}
          </span>
        </Link>
      </div>
    </header>
  );
}
