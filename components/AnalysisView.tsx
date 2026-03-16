
import React from 'react';
import { Requirement, AnalysisSection } from '../types';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface Props {
  requirement: Requirement;
  onClose: () => void;
}

const AnalysisView: React.FC<Props> = ({ requirement, onClose }) => {
  const analysis = requirement.analysis;

  if (!analysis) return null;

  const chartData = [
    { subject: '完整性', A: analysis.completeness.score, fullMark: 100 },
    { subject: '逻辑性', A: analysis.logic.score, fullMark: 100 },
    { subject: '可行性', A: analysis.feasibility.score, fullMark: 100 },
    { subject: '清晰度', A: analysis.clarity.score, fullMark: 100 },
  ];

  const SectionCard: React.FC<{ section: AnalysisSection }> = ({ section }) => {
    const getStatusInfo = (status: string) => {
      if (status === 'Pass') return { label: '符合标准', color: 'text-green-600' };
      if (status === 'Fail') return { label: '不符合标准', color: 'text-red-600' };
      return { label: '存在风险', color: 'text-amber-600' };
    };

    const statusInfo = getStatusInfo(section.status);

    return (
      <div className="p-4 border rounded-lg bg-slate-50 transition-all hover:border-slate-300">
        <div className="flex justify-between items-center mb-2">
          <h4 className="font-bold text-slate-700">{section.title}</h4>
          <span className={`text-sm font-semibold ${statusInfo.color}`}>{statusInfo.label}</span>
        </div>
        <div className="flex items-center gap-2 mb-2">
           <div className="flex-1 bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full ${section.score > 80 ? 'bg-green-500' : section.score > 50 ? 'bg-amber-500' : 'bg-red-500'}`} 
              style={{ width: `${section.score}%` }}
            ></div>
          </div>
          <span className="text-xs font-medium">{section.score}%</span>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{section.feedback}</p>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200">
        <div className="p-6 border-b flex justify-between items-center bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">AI 需求合理性报告</h2>
            <p className="text-sm text-slate-500 font-medium">文档标题: {requirement.title}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-10">
          {/* Summary Header */}
          <div className="flex flex-col md:flex-row gap-10 items-start">
            <div className="flex-1 space-y-5">
              <div className={`inline-flex items-center px-5 py-2.5 rounded-2xl font-black tracking-wide shadow-sm ${analysis.status === 'APPROVED' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                {analysis.status === 'APPROVED' ? '✓ 审核通过 - 可推进项目' : '✕ 打回重审 - 需修正需求'}
              </div>
              <p className="text-xl text-slate-700 leading-relaxed font-bold">
                {analysis.summary}
              </p>
            </div>
            
            <div className="w-full md:w-64 h-64 bg-slate-50 rounded-3xl p-4 border border-slate-100 flex flex-col items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} />
                  {/* Using Radar directly from recharts */}
                  <Radar name="得分" dataKey="A" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.5} />
                </RadarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-4">
                 <div className="text-center">
                   <div className="text-3xl font-black text-slate-800">{analysis.overallScore}</div>
                   <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">综合评分</div>
                 </div>
              </div>
            </div>
          </div>

          {/* Section Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <SectionCard section={analysis.completeness} />
            <SectionCard section={analysis.logic} />
            <SectionCard section={analysis.feasibility} />
            <SectionCard section={analysis.clarity} />
          </div>

          {/* User Supplementary Info */}
          {requirement.description && (
            <div className="border border-slate-100 rounded-2xl p-6 bg-slate-50">
              <h4 className="font-black text-slate-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wider">
                <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                用户补充说明 (分析依据)
              </h4>
              <p className="text-sm text-slate-600 leading-relaxed italic">
                "{requirement.description}"
              </p>
            </div>
          )}

          {/* Recommendations */}
          <div className="bg-indigo-600 border border-indigo-700 rounded-3xl p-8 shadow-xl shadow-indigo-100">
            <h4 className="font-black text-white mb-5 flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              </div>
              AI 改进建议
            </h4>
            <ul className="grid grid-cols-1 gap-4">
              {analysis.recommendations.map((rec, i) => (
                <li key={i} className="flex gap-4 p-4 bg-white/10 rounded-2xl text-white text-sm leading-relaxed border border-white/10 transition-colors hover:bg-white/20">
                  <span className="font-black text-white/40">{i+1}</span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-6">
            <h4 className="font-black text-slate-800 mb-3 flex items-center gap-2 text-sm uppercase tracking-wider">
              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
              原始需求文档内容
            </h4>
            <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-[13px] text-slate-500 font-mono whitespace-pre-wrap leading-relaxed shadow-inner">
              {requirement.content}
            </div>
          </div>
        </div>

        <div className="p-6 border-t bg-slate-50 flex justify-end">
           <button 
            onClick={onClose}
            className="px-8 py-3 bg-slate-900 text-white rounded-2xl hover:bg-black transition-all font-bold shadow-lg shadow-slate-200 active:scale-95"
          >
            确认并关闭
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
