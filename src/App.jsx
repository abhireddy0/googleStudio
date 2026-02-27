import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { store } from './store/store';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import BooksList from './pages/BooksList';
import BookDetail from './pages/BookDetail';
import AuthorDashboard from './pages/AuthorDashboard';
import CreateBook from './pages/CreateBook';
import MyPurchases from './pages/MyPurchases';
import AdminDashboard from './pages/AdminDashboard';
import Pricing from './pages/Pricing';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import ChatBot from './components/ChatBot';

export default function App() {
  return (
    <Provider store={store}>
      <Router>
        <div className="min-h-screen bg-neutral-50 font-sans text-neutral-900">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/books" element={<BooksList />} />
              <Route path="/books/:id" element={<BookDetail />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/dashboard" element={<DashboardRedirect />} />
              <Route path="/author/create" element={<CreateBook />} />
              <Route path="/my-purchases" element={<MyPurchases />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Routes>
          </main>
          <ChatBot />
        </div>
      </Router>
    </Provider>
  );
}

function DashboardRedirect() {
  const { user } = useSelector((state) => state.auth);
  if (!user) return <Login />;
  if (user.role === 'author') return <AuthorDashboard />;
  if (user.role === 'admin') return <AdminDashboard />;
  return <MyPurchases />;
}
