import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { BookOpen, LogOut, LayoutDashboard, Zap } from 'lucide-react';
import axios from 'axios';

export default function Navbar() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const handleLogout = async () => {
    await axios.post('/api/auth/logout');
    dispatch(logout());
  };

  return (
    <nav className="border-b border-neutral-200 bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-2xl font-bold tracking-tight text-indigo-600">
          <BookOpen className="w-8 h-8" />
          <span>StoryVerse</span>
        </Link>

        <div className="flex items-center gap-6">
          <Link to="/books" className="text-neutral-600 hover:text-indigo-600 transition-colors">Browse</Link>
          <Link to="/pricing" className="text-neutral-600 hover:text-indigo-600 transition-colors">Pricing</Link>
          {user?.role === 'author' && (
            <Link to="/author/create" className="text-indigo-600 font-semibold flex items-center gap-1">
              <Zap className="w-4 h-4" />
              <span>Publish</span>
            </Link>
          )}
          {user?.role === 'reader' && (
            <Link to="/my-purchases" className="text-neutral-600 hover:text-indigo-600 transition-colors">My Library</Link>
          )}
          {user ? (
            <div className="flex items-center gap-4">
              <Link to="/dashboard" className="flex items-center gap-1 text-neutral-600 hover:text-indigo-600">
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <button onClick={handleLogout} className="flex items-center gap-1 text-red-500 hover:text-red-600">
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
              <Link to="/profile" className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold hover:ring-2 hover:ring-indigo-300 transition-all" title="Profile">
                {user?.name?.[0] || 'U'}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-neutral-600 hover:text-indigo-600">Login</Link>
              <Link to="/signup" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors">
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
