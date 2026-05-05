import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../authConfig';
import { Button } from '@mui/material';
import { ShieldCheck, Microscope, ArrowRight } from 'lucide-react';

const LoginPage = () => {
  const { instance } = useMsal();

  const handleLogin = () => {
    instance.loginRedirect(loginRequest).catch((error) => {
      console.error(error);
    });
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-8 font-inter">
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 bg-surface-container-lowest rounded-[48px] shadow-[0_32px_64px_-12px_rgba(77,133,0,0.15)] overflow-hidden border border-outline-variant/10">
        
        {/* Left Side: Editorial Content */}
        <div className="lg:col-span-7 primary-gradient p-16 xl:p-24 text-white flex flex-col relative overflow-hidden group">
          <div className="relative z-10 flex flex-col h-full">
            <div className="flex items-center gap-4 mb-20 animate-in fade-in slide-in-from-left-4 duration-700">
              <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-white border border-white/20 shadow-xl group-hover:scale-110 transition-transform duration-500 ease-out">
                <Microscope size={32} strokeWidth={1.5} />
              </div>
              <div className="flex flex-col">
                <span className="font-manrope font-extrabold text-2xl tracking-tighter">VET-PathoAI</span>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">Clinical Diagnostic Suite</span>
              </div>
            </div>

            <div className="mt-auto space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-200 ease-out">
              <h1 className="text-6xl xl:text-7xl font-extrabold font-manrope leading-[1.05] tracking-tight">
                Precision <br />
                Pathology, <br />
                <span className="text-white/40 italic font-medium">Synced by AI.</span>
              </h1>
              
              <p className="text-white/70 text-xl max-w-md font-medium leading-relaxed">
                Interfacing with the global VisionMind network to provide instant, 
                high-throughput specimen analysis for modern veterinary labs.
              </p>

              <div className="flex gap-12 pt-12 border-t border-white/10">
                <div className="space-y-1">
                  <span className="text-4xl font-extrabold font-manrope tracking-tighter">99.4%</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 block">
                    Diagnostic Accuracy
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-4xl font-extrabold font-manrope tracking-tighter">{'< 42s'}</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 block">
                    Inference Latency
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Background Decorative Blobs */}
          <div className="absolute -right-20 -top-20 w-[500px] h-[500px] bg-white/5 rounded-full blur-[120px] pointer-events-none group-hover:opacity-20 transition-opacity duration-1000"></div>
          <div className="absolute -left-40 bottom-40 w-96 h-96 bg-primary-container/20 rounded-full blur-[100px] pointer-events-none"></div>
        </div>

        {/* Right Side: Authentication */}
        <div className="lg:col-span-5 p-16 xl:p-24 flex flex-col justify-center bg-surface-container-lowest relative">
          <div className="mb-16 animate-in fade-in slide-in-from-right-4 duration-700 delay-300">
            <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-primary/5 text-primary text-[10px] font-extrabold uppercase tracking-[0.15em] mb-6 border border-primary/10 shadow-sm">
              <ShieldCheck size={14} strokeWidth={2.5} /> Secure Enterprise Node
            </div>
            <h2 className="text-4xl font-extrabold font-manrope text-on-surface tracking-tight mb-4">Laboratory Sign In</h2>
            <p className="text-on-surface-variant text-lg font-medium opacity-60">
              Authorized personnel only. Accessing synchronized diagnostic records.
            </p>
          </div>

          <div className="space-y-8 animate-in fade-in slide-in-from-right-6 duration-1000 delay-500">
            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={handleLogin}
              className="primary-gradient hover:primary-gradient-hover py-5 rounded-2xl text-lg font-extrabold tracking-tight shadow-[0_20px_40px_rgba(77,133,0,0.2)] group"
            >
              <div className="flex items-center gap-4">
                <div className="w-6 h-6 flex items-center justify-center rounded-md bg-white text-[12px] font-black text-primary shadow-sm group-hover:scale-110 transition-transform">
                  M
                </div>
                <span>Sync with Azure AD</span>
                <ArrowRight size={20} className="ml-2 opacity-40 group-hover:translate-x-1 transition-transform" strokeWidth={3} />
              </div>
            </Button>

            <div className="relative py-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-outline-variant/15"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-[0.25em] font-black">
                <span className="bg-surface-container-lowest px-6 text-on-surface-variant/30">
                  Infrastructure Internal
                </span>
              </div>
            </div>

            <p className="text-center text-xs text-on-surface-variant/50 font-medium leading-relaxed px-4 italic">
              Authentication is governed by institutional SSO policies. 
              Active session monitoring is enabled for audit compliance.
            </p>
          </div>

          {/* Footer Metadata */}
          <div className="mt-auto pt-12 flex justify-between items-center text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/30 animate-in fade-in duration-1000 delay-700">
            <span>© 2026 VET-PathoAI Node</span>
            <div className="flex gap-6">
              <a href="#" className="hover:text-primary transition-colors underline decoration-primary/20 underline-offset-4">Security</a>
              <a href="#" className="hover:text-primary transition-colors underline decoration-primary/20 underline-offset-4">Legal</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
