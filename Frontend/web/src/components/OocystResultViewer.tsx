import { useEffect, useRef, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import { Target, Layers, Info } from 'lucide-react';
import type { NormalizedDetection } from '../types/jobs';

interface OocystResultViewerProps {
  imageUrl: string;
  detections: NormalizedDetection[];
  speciesCounts: Record<string, number>;
}

const OocystResultViewer = ({
  imageUrl,
  detections,
  speciesCounts,
}: OocystResultViewerProps) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [dimensions, setDimensions] = useState({
    naturalWidth: 0,
    naturalHeight: 0,
  });

  const updateDimensions = () => {
    if (!imgRef.current) {
      return;
    }

    setDimensions({
      naturalWidth: imgRef.current.naturalWidth,
      naturalHeight: imgRef.current.naturalHeight,
    });
  };

  useEffect(() => {
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const getColor = (species: string) => {
    if (species.toLowerCase().includes('eimeria')) {
      return '#4d8500'; // Primary
    }

    if (species.toLowerCase().includes('isospora')) {
      return '#0891b2'; // Manager accent
    }

    return '#6b7280'; // Secondary
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-12 items-start">
      {/* Level 2: Visualization Card */}
      <div className="relative rounded-[40px] overflow-hidden bg-[#0a0c10] flex items-center justify-center min-h-[600px] shadow-2xl group border border-white/5">
        <img
          ref={imgRef}
          src={imageUrl}
          alt="Microscopy specimen"
          className="max-w-full max-h-[80vh] object-contain transition-transform duration-700 group-hover:scale-[1.02]"
          onLoad={updateDimensions}
        />

        {dimensions.naturalWidth > 0 && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox={`0 0 ${dimensions.naturalWidth} ${dimensions.naturalHeight}`}
            preserveAspectRatio="xMidYMid meet"
          >
            {detections.map((detection, index) => {
              const [x1, y1, x2, y2] = detection.box;
              const width = x2 - x1;
              const height = y2 - y1;
              const color = getColor(detection.species);
              
              return (
                <g key={`${detection.species}-${index}`} className="animate-in fade-in zoom-in duration-500">
                  {/* Outer Glow */}
                  <rect
                    x={x1 - 2}
                    y={y1 - 2}
                    width={width + 4}
                    height={height + 4}
                    fill="none"
                    stroke={color}
                    strokeWidth={Math.max(1, dimensions.naturalWidth / 1000)}
                    opacity={0.3}
                    rx={4}
                  />
                  {/* Main Box */}
                  <rect
                    x={x1}
                    y={y1}
                    width={width}
                    height={height}
                    fill="none"
                    stroke={color}
                    strokeWidth={Math.max(3, dimensions.naturalWidth / 400)}
                    rx={2}
                  />
                  {/* Corner Accents */}
                  <path d={`M ${x1} ${y1+20} V ${y1} H ${x1+20}`} stroke={color} strokeWidth={6} fill="none" />
                  <path d={`M ${x2-20} ${y1} H ${x2} V ${y1+20}`} stroke={color} strokeWidth={6} fill="none" />
                  <path d={`M ${x2} ${y2-20} V ${y2} H ${x2-20}`} stroke={color} strokeWidth={6} fill="none" />
                  <path d={`M ${x1+20} ${y2} H ${x1} V ${y2-20}`} stroke={color} strokeWidth={6} fill="none" />
                </g>
              );
            })}
          </svg>
        )}

        {/* Diagnostic HUD - Glassmorphism */}
        <div className="absolute bottom-8 right-8 glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl animate-in slide-in-from-right-10 duration-700 delay-300">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl primary-gradient text-white flex items-center justify-center shadow-lg">
              <Target size={24} strokeWidth={2.5} />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/60 block">AI Resolution</span>
              <span className="font-manrope font-extrabold text-xl text-on-surface block">
                {detections.length} <span className="text-sm font-medium text-on-surface-variant opacity-50">Targets Detected</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Level 1: Data Column */}
      <div className="space-y-8 animate-in fade-in slide-in-from-right-6 duration-1000">
        <div className="bg-surface-container-low rounded-[32px] p-8 border border-outline-variant/5 group">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface-variant/40 group-hover:text-primary transition-colors">
              <Layers size={20} strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-extrabold font-manrope text-on-surface">Species Summary</h3>
          </div>
          
          <TableContainer component={Paper} className="rounded-2xl overflow-hidden border border-outline-variant/10 shadow-sm bg-surface-container-lowest">
            <Table size="small" aria-label="Species count summary">
              <TableHead>
                <TableRow className="bg-surface-container-high/50">
                  <TableCell className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-4">
                    Classification
                  </TableCell>
                  <TableCell
                    align="right"
                    className="font-bold uppercase tracking-widest text-[10px] text-on-surface-variant/60 py-4"
                  >
                    Population
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Object.entries(speciesCounts).map(([species, count]) => (
                  <TableRow key={species} className="hover:bg-primary/5 transition-colors">
                    <TableCell className="py-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-2 h-2 rounded-full shadow-[0_0_6px_rgba(0,0,0,0.1)]" 
                          style={{ backgroundColor: getColor(species) }}
                        ></div>
                        <span className="font-bold text-sm text-on-surface">{species}</span>
                      </div>
                    </TableCell>
                    <TableCell align="right" className="font-manrope font-extrabold text-base py-4 text-on-surface">
                      {count}
                    </TableCell>
                  </TableRow>
                ))}
                {Object.keys(speciesCounts).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center py-8 text-on-surface-variant font-medium opacity-50 italic">
                      Zero targets identified in current view.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </div>

        <div className="bg-surface-container-high rounded-[32px] p-8 border border-outline-variant/5 relative overflow-hidden">
          <div className="relative z-10 flex justify-between items-center">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/50">
                Total Analysis Output
              </span>
              <div className="flex items-end gap-2">
                <span className="text-5xl font-extrabold font-manrope tracking-tighter text-on-surface">
                  {detections.length}
                </span>
                <span className="text-sm font-bold text-primary uppercase tracking-widest mb-1.5">Oocysts</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm border border-outline-variant/10">
              <Target size={24} />
            </div>
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-[0.03]">
            <Target size={120} strokeWidth={1} />
          </div>
        </div>
        
        <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4">
          <Info size={20} className="text-primary shrink-0 mt-0.5" />
          <p className="text-xs font-medium leading-relaxed text-on-surface-variant/80 italic">
            Detection boundaries are dynamically mapped to native microscopy resolution. 
            Verification using AI-Core consensus protocols.
          </p>
        </div>
      </div>
    </div>
  );
};

export default OocystResultViewer;
