import { Button } from '@mui/material';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

const ForbiddenPage = () => {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-[2rem] border border-error/20 bg-surface-container-lowest p-10 text-center shadow-2xl shadow-on-surface/5">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-error-container/30 text-error">
          <ShieldAlert size={40} />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-error">Access Restricted</p>
        <h1 className="mt-3 text-4xl font-bold font-manrope text-on-surface">Admin privileges required</h1>
        <p className="mt-4 text-secondary">
          This route is reserved for tenant administrators. Return to the diagnostic workspace or sign in with an elevated role.
        </p>
        <Button
          component={Link}
          to="/"
          variant="contained"
          className="mt-8 rounded-full bg-primary px-8"
        >
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default ForbiddenPage;
