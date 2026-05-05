import type { ReactElement } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { Activity, ShieldCheck, Info } from 'lucide-react';

interface Classification {
  label: string;
  confidence: number;
}

interface HistopathResultViewerProps {
  imageUrl: string;
  results: Classification[];
  topPrediction: string;
}

const HistopathResultViewer = ({
  imageUrl,
  results,
  topPrediction,
}: HistopathResultViewerProps): ReactElement => {
  // Sort results by confidence descending
  const sortedData = [...results].sort((a, b) => b.confidence - a.confidence);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px] gap-12 items-start">
      {/* Level 2: Slide Image */}
      <div className="relative rounded-[40px] overflow-hidden bg-[#0a0c10] flex items-center justify-center min-h-[600px] shadow-2xl group border border-white/5">
        <img 
          src={imageUrl} 
          alt="Biopsy Slide" 
          className="max-w-full max-h-[80vh] object-contain transition-transform duration-700 group-hover:scale-[1.02]" 
        />
        
        {/* Glassmorphic Top Prediction HUD */}
        <div className="absolute top-8 left-8 glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl animate-in slide-in-from-left-10 duration-700 delay-300">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl primary-gradient text-white flex items-center justify-center shadow-lg">
              <ShieldCheck size={24} strokeWidth={2.5} />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/60 block">AI Classification</span>
              <span className="font-manrope font-extrabold text-xl text-on-surface block">
                {topPrediction}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Level 1: Analysis Column */}
      <div className="space-y-8 animate-in fade-in slide-in-from-right-6 duration-1000">
        <div className="bg-surface-container-low rounded-[32px] p-8 border border-outline-variant/5 flex flex-col group">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface-variant/40 group-hover:text-primary transition-colors">
              <Activity size={20} strokeWidth={2.5} />
            </div>
            <h3 className="text-xl font-extrabold font-manrope text-on-surface">Confidence Distribution</h3>
          </div>

          <div className="w-full">
            <ResponsiveContainer width="100%" height={350}>
              <BarChart
                layout="vertical"
                data={sortedData}
                margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="rgba(107, 114, 128, 0.12)" />
                <XAxis 
                  type="number" 
                  domain={[0, 1]} 
                  tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                  fontSize={10}
                  fontWeight={700}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6b7280', opacity: 0.6 }}
                />
                <YAxis 
                  dataKey="label" 
                  type="category" 
                  width={100}
                  fontSize={11}
                  fontWeight={800}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#111827' }}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(77, 133, 0, 0.05)' }}
                  formatter={(value) => [
                    `${(Number(Array.isArray(value) ? value[0] : value) * 100).toFixed(1)}%`,
                    'Certainty',
                  ]}
                  contentStyle={{ 
                    borderRadius: 16, 
                    border: '1px solid rgba(77, 133, 0, 0.15)', 
                    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.1)',
                    padding: '12px 16px',
                    fontFamily: 'Inter',
                    fontWeight: 700
                  }}
                />
                <Bar dataKey="confidence" radius={[0, 8, 8, 0]} barSize={32}>
                  {sortedData.map((_, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={index === 0 ? '#4d8500' : '#6b7280'} 
                      fillOpacity={index === 0 ? 1 : 0.4 - index * 0.1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className="bg-surface-container-high rounded-[32px] p-8 border border-outline-variant/5 relative overflow-hidden">
          <div className="relative z-10 flex justify-between items-center">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/50">
                Primary Diagnosis
              </span>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-extrabold font-manrope tracking-tight text-on-surface">
                  {(sortedData[0]?.confidence * 100).toFixed(1)}%
                </span>
                <span className="text-xs font-bold text-primary uppercase tracking-widest mb-1.5">Certainty</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm border border-outline-variant/10">
              <ShieldCheck size={24} />
            </div>
          </div>
        </div>

        <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 flex gap-4">
          <Info size={20} className="text-primary shrink-0 mt-0.5" />
          <p className="text-xs font-medium leading-relaxed text-on-surface-variant/80 italic">
            Classification mapping utilizes ConvNeXt-Large backbones. 
            Confirm findings via immunohistochemistry or expert review.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HistopathResultViewer;
