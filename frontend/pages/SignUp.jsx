import ArrowFillButton from '../components/ArrowFillButton';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import AuthLayout from '../components/AuthLayout';

const SignUp = () => {
  const [firstName, setfirstName] = useState('');
  const [lastName, setlastName] = useState('');
  const [userName, setuserName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const result = await register(firstName, lastName, userName, password, email);

    if (result.success) {
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }

    setLoading(false);
  };

  return (
    <AuthLayout title="Create your account" signup>
      <form className="stack" onSubmit={handleSubmit}>
        <div className="pair">
          <label className="field">
            First name
            <input
              id="firstname"
              autoComplete="given-name"
              required
              value={firstName}
              onChange={(e) => setfirstName(e.target.value)}
            />
          </label>
          <label className="field">
            Last name
            <input
              id="lastname"
              autoComplete="family-name"
              required
              value={lastName}
              onChange={(e) => setlastName(e.target.value)}
            />
          </label>
        </div>
        <label className="field">
          Username
          <input
            id="username"
            autoComplete="username"
            required
            value={userName}
            onChange={(e) => setuserName(e.target.value)}
          />
        </label>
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
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small>Use at least 6 characters.</small>
        </label>

        <ArrowFillButton disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </ArrowFillButton>
      </form>
      <p>
        Already have an account?{' '}
        <Link className="text-link" to="/login">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};
export default SignUp;
