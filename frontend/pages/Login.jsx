import ArrowFillButton from '../components/ArrowFillButton';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import AuthLayout from '../components/AuthLayout';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      toast.success('Welcome back!');
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }

    setLoading(false);
  };

  return (
    <AuthLayout title="Welcome back">
      <form className="stack" onSubmit={handleSubmit}>
        <label className="field">
          Email
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          Password
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <Link className="text-link" to="/reset-password">
          Forgot password?
        </Link>
        <ArrowFillButton disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</ArrowFillButton>
      </form>
      <p>
        New to Shefuシ?{' '}
        <Link className="text-link" to="/signup">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
};
export default Login;
