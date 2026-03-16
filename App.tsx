
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Requirement, RequirementStatus, AnalysisResult } from './types';
import RequirementCard from './components/RequirementCard';
import AnalysisView from './components/AnalysisView';
import { analyzeRequirement } from './geminiService';
import mammoth from 'mammoth';

const STORAGE_KEY = 'ai_requirement_history';

const App: React.FC = () => {
  // 从本地存储加载初始数据
  const [requirements, setRequirements] = useState<Requirement[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedRequirement, setSelectedRequirement] = useState<Requirement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 当 requirements 变化时同步到 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(requirements));
  }, [requirements]);

  // 搜索和过滤逻辑
  const filteredRequirements = useMemo(() => {
    return requirements.filter(req => {
      const matchesSearch = 
        req.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        req.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (req.description && req.description.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesStatus = statusFilter === 'ALL' || req.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [requirements, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = requirements.length;
    const approved = requirements.filter(r => r.status === RequirementStatus.APPROVED).length;
    const rate = total > 0 ? Math.round((approved / total) * 100) : 0;
    return { total, approved, rate };
  }, [requirements]);

  const handleFileRead = async (file: File) => {
    if (!file) return;
    const fileName = file.name.replace(/\.[^/.]+$/, "");
    setNewTitle(fileName);
    setError(null);

    const isDocx = file.name.endsWith('.docx') || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    if (isDocx) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const result = await mammoth.extractRawText({ arrayBuffer });
          if (result.value.trim().length === 0) {
            setError("Word 文档内容为空，请检查文件。");
          } else {
            setNewContent(result.value);
          }
        } catch (err) {
          console.error("Mammoth Error:", err);
          setError("解析 Word 文档失败，请尝试另存为文本再上传。");
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (file.type === "application/pdf") {
      setError("暂不支持 PDF 直读，请上传 Word (.docx)、文本或 Markdown。");
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result;
        if (typeof text === 'string') {
          setNewContent(text);
          setError(null);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      setError("请先上传文档或填写内容。");
      return;
    }

    const newReq: Requirement = {
      id: Date.now().toString(),
      title: newTitle,
      content: newContent,
      description: newDescription,
      author: '系统管理员',
      timestamp: new Date().toISOString(),
      status: RequirementStatus.ANALYZING
    };

    setRequirements(prev => [newReq, ...prev]);
    setIsSubmitting(true);
    setError(null);

    try {
      const result: AnalysisResult = await analyzeRequirement(newReq.content, newReq.description);
      setRequirements(prev => prev.map(r => 
        r.id === newReq.id 
          ? { ...r, status: result.status as RequirementStatus, analysis: result } 
          : r
      ));
      setNewTitle('');
      setNewContent('');
      setNewDescription('');
    } catch (err) {
      setError("AI 分析失败，请检查网络或重试。");
      setRequirements(prev => prev.map(r => 
        r.id === newReq.id ? { ...r, status: RequirementStatus.PENDING } : r
      ));
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearHistory = () => {
    if (window.confirm("确定要清空所有历史记录吗？此操作不可撤销。")) {
      setRequirements([]);
    }
  };

  return (
    <div className="min-h-screen pb-12">
      <header className="bg-slate-900 text-white py-10 px-6 shadow-2xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-5">
            <div className="bg-indigo-600 p-4 rounded-3xl shadow-lg shadow-indigo-500/20">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tight">需求 AI 准入系统 <span className="text-indigo-500 text-lg ml-2 font-bold">Pro</span></h1>
              <p className="text-slate-400 text-sm mt-1 font-medium italic">智能解析历史存档，保障项目质量基准线</p>
            </div>
          </div>
          <div className="flex gap-4">
             <div className="bg-slate-800/50 backdrop-blur px-5 py-3 rounded-2xl border border-slate-700 text-center">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">历史存档</div>
                <div className="text-2xl font-black text-indigo-400">{stats.total}</div>
             </div>
             <div className="bg-slate-800/50 backdrop-blur px-5 py-3 rounded-2xl border border-slate-700 text-center">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">通过率</div>
                <div className="text-2xl font-black text-green-400">{stats.rate}%</div>
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 mt-10 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* 左侧：提交面板 */}
        <section className="lg:col-span-1">
          <div className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-100 sticky top-8">
            <h2 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
              </div>
              新建分析
            </h2>
            
            <div 
              onDragOver={(e) => {e.preventDefault(); setIsDragging(true)}}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {e.preventDefault(); setIsDragging(false); if(e.dataTransfer.files[0]) handleFileRead(e.dataTransfer.files[0])}}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-3xl p-6 transition-all cursor-pointer group flex flex-col items-center justify-center text-center ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50'}`}
            >
              <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => e.target.files && handleFileRead(e.target.files[0])} accept=".txt,.md,.json,.docx" />
              <div className={`mb-3 p-3 rounded-2xl transition-all ${newContent ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600'}`}>
                {newContent ? (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                ) : (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                )}
              </div>
              <p className="text-sm font-bold text-slate-700">{newContent ? '文档已就绪' : '拖入文档'}</p>
              <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold">Word, TXT, MD, JSON</p>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">项目标题</label>
                <input 
                  type="text" 
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-bold placeholder-slate-300 shadow-inner"
                  placeholder="项目名称..."
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">补充背景</label>
                <textarea 
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  rows={4}
                  className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm resize-none leading-relaxed placeholder-slate-300 shadow-inner"
                  placeholder="额外约束或业务目标..."
                />
              </div>

              {error && <p className="text-red-500 text-[10px] font-bold px-2">{error}</p>}

              <button 
                type="submit"
                disabled={isSubmitting || !newContent}
                className={`w-full py-5 bg-slate-900 text-white rounded-3xl font-black shadow-xl shadow-slate-200 hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center gap-3 ${isSubmitting || !newContent ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
              >
                {isSubmitting ? 'AI 正在深度解析...' : '开始 AI 合理性分析'}
              </button>
            </form>
          </div>
        </section>

        {/* 右侧：搜索与历史看板 */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* 搜索与过滤栏 */}
          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 group w-full">
              <svg className="w-5 h-5 absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
              <input 
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="搜索历史记录（标题、内容、背景...）"
                className="w-full pl-14 pr-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-slate-700 placeholder-slate-400 shadow-inner transition-all"
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <select 
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="flex-1 md:flex-none px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-600 shadow-inner appearance-none cursor-pointer"
              >
                <option value="ALL">全部状态</option>
                <option value={RequirementStatus.APPROVED}>已通过</option>
                <option value={RequirementStatus.REJECTED}>已打回</option>
                <option value={RequirementStatus.ANALYZING}>分析中</option>
              </select>
              <button 
                onClick={clearHistory}
                className="p-4 bg-red-50 text-red-400 hover:bg-red-500 hover:text-white rounded-2xl transition-all shadow-inner"
                title="清空历史"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>
            </div>
          </div>

          {/* 结果列表 */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredRequirements.map(req => (
              <RequirementCard 
                key={req.id} 
                requirement={req} 
                onClick={setSelectedRequirement} 
              />
            ))}
          </div>

          {filteredRequirements.length === 0 && (
            <div className="text-center py-32 bg-white rounded-[3rem] border-4 border-dashed border-slate-50">
               <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                 <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
               </div>
               <p className="text-slate-400 font-black text-xl">未找到匹配记录</p>
               <p className="text-slate-300 text-sm mt-2">尝试更换搜索词或重置筛选条件</p>
            </div>
          )}
        </section>
      </main>

      {selectedRequirement && selectedRequirement.analysis && (
        <AnalysisView 
          requirement={selectedRequirement} 
          onClose={() => setSelectedRequirement(null)} 
        />
      )}
      
      <footer className="mt-20 text-center pb-10">
        <p className="text-slate-300 text-xs font-black uppercase tracking-[0.2em] mb-4">Secure Requirement Analysis Pipeline</p>
        <div className="inline-flex items-center gap-3 px-6 py-3 bg-slate-900 rounded-2xl text-slate-500 text-[10px] font-bold border border-slate-800 shadow-2xl">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
          LOCAL HISTORY STORAGE ACTIVE • V2.6.0
        </div>
      </footer>
    </div>
  );
};

export default App;
