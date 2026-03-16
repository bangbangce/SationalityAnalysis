
import React from 'react';
import { Requirement, RequirementStatus } from '../types';

interface Props {
  requirement: Requirement;
  onClick: (req: Requirement) => void;
}

const RequirementCard: React.FC<Props> = ({ requirement, onClick }) => {
  const getStatusDisplay = (status: RequirementStatus) => {
    switch (status) {
      case RequirementStatus.APPROVED:
        return { label: '审核通过', styles: 'bg-green-100 text-green-800 border-green-200' };
      case RequirementStatus.REJECTED:
        return { label: '打回重审', styles: 'bg-red-100 text-red-800 border-red-200' };
      case RequirementStatus.ANALYZING:
        return { label: 'AI 分析中', styles: 'bg-blue-100 text-blue-800 border-blue-200 animate-pulse' };
      default:
        return { label: '等待审核', styles: 'bg-gray-100 text-gray-800 border-gray-200' };
    }
  };

  const statusInfo = getStatusDisplay(requirement.status);

  return (
    <div 
      onClick={() => onClick(requirement)}
      className="bg-white border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col gap-2"
    >
      <div className="flex justify-between items-start">
        <h3 className="font-semibold text-slate-800 truncate flex-1">{requirement.title}</h3>
        <span className={`text-xs px-2 py-1 rounded-full font-medium border ${statusInfo.styles}`}>
          {statusInfo.label}
        </span>
      </div>
      <p className="text-sm text-slate-500 line-clamp-2 mt-1">
        {requirement.content}
      </p>
      <div className="mt-auto pt-3 border-t flex justify-between items-center text-xs text-slate-400">
        <span>提交人: {requirement.author}</span>
        <span>{new Date(requirement.timestamp).toLocaleDateString('zh-CN')}</span>
      </div>
      {requirement.analysis && (
        <div className="mt-2 flex items-center gap-1">
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div 
              className={`h-1.5 rounded-full ${requirement.analysis.overallScore > 70 ? 'bg-green-500' : 'bg-red-500'}`} 
              style={{ width: `${requirement.analysis.overallScore}%` }}
            ></div>
          </div>
          <span className="text-[10px] font-bold text-slate-600">{requirement.analysis.overallScore}% 合理度</span>
        </div>
      )}
    </div>
  );
};

export default RequirementCard;
