import React from 'react';
import { useNavigate } from 'react-router-dom';

const GoogleCallback: React.FC = () => {
  const navigate = useNavigate();

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    const code = params.get('code');

    if (error) {
      // show a message and go back to login
      alert(`Google OAuth failed: ${error}`);
      navigate('/login');
      return;
    }

    if (code) {
      // For server-side allauth callback, it should already be authenticated.
      // Redirect to home to complete flow.
      navigate('/');
      return;
    }

    navigate('/login');
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <div className="max-w-lg w-full text-center">
        <h1 className="text-2xl font-bold">Finishing Google login...</h1>
        <p className="mt-3 text-gray-600">Please wait while we complete authentication.</p>
      </div>
    </div>
  );
};

export default GoogleCallback;
